import { NextResponse } from "next/server";
import { ClarifyRequestSchema } from "@/lib/schema";
import { clarifyWithLLM, getProviderChain } from "@/lib/llm";
import { findExactOrNormalizedSpan, isHedgedOrNegated } from "@/lib/verifier";
import { buildFallbackClarify } from "@/lib/fallback";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import type { ClarifyResponseBody } from "@/types/brief";

const CLARIFY_LIMIT = 15; // requests per minute per IP
const WINDOW_MS = 60_000;

export async function POST(request: Request) {
  const startedAt = Date.now();
  const baseHeaders = (extra: Record<string, string> = {}) => ({
    "Cache-Control": "no-store",
    "X-Response-Time-Ms": String(Date.now() - startedAt),
    ...extra,
  });

  const ip = getClientIp(request);
  const limit = await checkRateLimit(`clarify:${ip}`, CLARIFY_LIMIT, WINDOW_MS);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many clarification checks. Please wait ${limit.retryAfterSeconds}s and try again.`,
      },
      {
        status: 429,
        headers: baseHeaders({ "Retry-After": String(limit.retryAfterSeconds) }),
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400, headers: baseHeaders() }
    );
  }

  const parsed = ClarifyRequestSchema.safeParse(body);
  if (!parsed.success) {
    const message =
      parsed.error.issues[0]?.message || "Invalid clarification input.";
    return NextResponse.json(
      { error: message },
      { status: 400, headers: baseHeaders() }
    );
  }

  const { questionText, replyText, originalText } = parsed.data;

  if (getProviderChain().length === 0) {
    return NextResponse.json(buildFallbackClarify(replyText), {
      headers: baseHeaders(),
    });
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
      return NextResponse.json(response, { headers: baseHeaders() });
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
    return NextResponse.json(response, { headers: baseHeaders() });
  } catch {
    return NextResponse.json(buildFallbackClarify(replyText), {
      headers: baseHeaders(),
    });
  }
}
