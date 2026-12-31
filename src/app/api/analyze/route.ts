import { NextResponse } from "next/server";
import { AnalyzeRequestSchema } from "@/lib/schema";
import { analyzeWithLLM, getProviderChain } from "@/lib/llm";
import { verifyAndAssembleAnalysis } from "@/lib/verifier";
import { buildFallbackAnalysis } from "@/lib/fallback";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import {
  buildAnalyzeCacheKey,
  getCachedAnalysis,
  setCachedAnalysis,
} from "@/lib/cache";
import { emitTelemetry } from "@/lib/observability";
import { verifyTurnstile } from "@/lib/turnstile";

const ANALYZE_LIMIT = 10; // requests per minute per IP
const WINDOW_MS = 60_000;

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = await checkRateLimit(`analyze:${ip}`, ANALYZE_LIMIT, WINDOW_MS);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many requests. Please wait ${limit.retryAfterSeconds}s and try again.`,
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

  // Optional Cloudflare Turnstile verification (active when TURNSTILE_SECRET_KEY is set)
  const turnstileToken =
    typeof body === "object" && body !== null && "turnstileToken" in body
      ? (body as { turnstileToken?: unknown }).turnstileToken
      : undefined;
  const botCheck = await verifyTurnstile(request, turnstileToken, ip);
  if (!botCheck.ok) {
    emitTelemetry({
      event: "turnstile_rejected",
      level: "warn",
      route: "/api/analyze",
      statusCode: 403,
      reason: botCheck.error,
    });
    return NextResponse.json({ error: botCheck.error }, { status: 403 });
  }

  const parsed = AnalyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    const message =
      parsed.error.issues[0]?.message || "Invalid project request input.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const rawText = parsed.data.text;
  const providerScope = `${(process.env.LLM_PROVIDER || "gemini").toLowerCase()}:${
    process.env.LLM_MODEL || "default"
  }`;
  const cacheKey = buildAnalyzeCacheKey(rawText, providerScope);

  // Instant $0 response on repeated demo / sample requests (15-min TTL)
  const cached = await getCachedAnalysis(cacheKey);
  if (cached) {
    emitTelemetry({
      event: "analyze_cache_hit",
      level: "info",
      route: "/api/analyze",
      outcome: "hit",
      inputLength: rawText.length,
    });
    return NextResponse.json(cached, { headers: { "X-Cache": "HIT" } });
  }

  // If no provider key is configured, return deterministic rule-only analysis immediately
  if (getProviderChain().length === 0) {
    return NextResponse.json(
      buildFallbackAnalysis(
        rawText,
        "No LLM_API_KEY configured — showing deterministic Rule-Only Fallback analysis."
      ),
      { headers: { "X-Cache": "BYPASS" } }
    );
  }

  try {
    const rawLLM = await analyzeWithLLM(rawText);
    const verified = verifyAndAssembleAnalysis(rawText, rawLLM, "LLM_VERIFIED");
    await setCachedAnalysis(cacheKey, verified);
    return NextResponse.json(verified, { headers: { "X-Cache": "MISS" } });
  } catch (err) {
    const reason =
      err instanceof Error
        ? `Live LLM unavailable (${err.message}). Switched safely to Rule-Only Fallback Mode.`
        : "Live LLM unavailable. Switched safely to Rule-Only Fallback Mode.";
    return NextResponse.json(buildFallbackAnalysis(rawText, reason), {
      headers: { "X-Cache": "BYPASS" },
    });
  }
}
