import { NextResponse } from "next/server";
import { getCircuitSnapshot } from "@/lib/circuitBreaker";
import { getProviderChain } from "@/lib/llm";

export async function GET() {
  const chain = getProviderChain();
  const primary = chain[0];

  return NextResponse.json({
    ok: true,
    service: "briefready",
    configured: chain.length > 0,
    provider: primary?.provider ?? "none",
    model: primary?.model ?? "none",
    failoverChain: chain.map((target) => target.id),
    rateLimitBackend:
      process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
        ? "upstash"
        : "memory",
    turnstileEnabled: Boolean(process.env.TURNSTILE_SECRET_KEY?.trim()),
    fallbackModeAvailable: true,
    circuits: getCircuitSnapshot(),
    timestamp: new Date().toISOString(),
  });
}
