import { NextResponse } from "next/server";
import { ClarifyRequestSchema } from "@/lib/schema";
import { clarifyWithLLM } from "@/lib/llm";
import { findExactOrNormalizedSpan, isHedgedOrNegated } from "@/lib/verifier";
import { buildFallbackClarify } from "@/lib/fallback";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import type { ClarifyResponseBody } from "@/types/brief";

const CLARIFY_LIMIT = 15; // requests per minute per IP
const WINDOW_MS = 60_000;

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = await checkRateLimit(`clarify:${ip}`, CLARIFY_LIMIT, WINDOW_MS);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many clarification checks. Please wait ${limit.retryAfterSeconds}s and try again.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = ClarifyRequestSchema.safeParse(body);
  if (!parsed.success) {
    const message =
      parsed.error.issues[0]?.message || "Invalid clarification input.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const { questionText, replyText, originalText } = parsed.data;

  if (!process.env.LLM_API_KEY?.trim()) {
    return NextResponse.json(buildFallbackClarify(replyText));
  }

  try {
    const raw = await clarifyWithLLM(questionText, replyText, originalText);
    const span = findExactOrNormalizedSpan(replyText, raw.exactQuoteInReply);

    if (!span) {
      const response: ClarifyResponseBody = {
        verifiedQuoteInReply: null,
        resolvedValue: raw.resolvedValue,
        confidence: "UNCLEAR",
        note: "Cited phrase could not be verified verbatim inside client reply — please review manually.",
        mode: "LLM_VERIFIED",
      };
      return NextResponse.json(response);
    }

    const hedged = isHedgedOrNegated(span.matched);
    const response: ClarifyResponseBody = {
      verifiedQuoteInReply: span.matched,
      resolvedValue: raw.resolvedValue,
      confidence: hedged ? "UNCLEAR" : raw.confidence,
      note: hedged
        ? "Client reply contains tentative/conditional wording — confirm before locking."
        : raw.note,
      mode: "LLM_VERIFIED",
    };
    return NextResponse.json(response);
  } catch {
    return NextResponse.json(buildFallbackClarify(replyText));
  }
}
