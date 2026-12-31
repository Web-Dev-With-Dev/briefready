import { NextResponse } from "next/server";

export async function GET() {
  const provider = (process.env.LLM_PROVIDER || "gemini").toLowerCase();
  const configured = Boolean(process.env.LLM_API_KEY?.trim());
  const defaultModel =
    provider === "adaption"
      ? "gemma-4-26b-a4b-it"
      : provider === "groq"
      ? "llama-3.3-70b-versatile"
      : provider === "openai"
      ? "gpt-4o-mini"
      : "gemini-2.0-flash";

  return NextResponse.json({
    ok: true,
    service: "briefready",
    configured,
    provider,
    model: process.env.LLM_MODEL || defaultModel,
    rateLimitBackend:
      process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
        ? "upstash"
        : "memory",
    fallbackModeAvailable: true,
    timestamp: new Date().toISOString(),
  });
}
