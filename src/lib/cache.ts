import { createHash } from "crypto";
import type { BriefAnalysis } from "@/types/brief";

/**
 * SHA-256 request-hash cache (TTL = 15 minutes).
 * Stores verified `LLM_VERIFIED` analyses keyed strictly by SHA-256 hash
 * (never stores raw client text as the key).
 * Uses Upstash Redis REST API when configured, with automatic in-memory fallback.
 */

const DEFAULT_TTL_SECONDS = 900; // 15 minutes
const MAX_MEMORY_ENTRIES = 200;

interface MemoryEntry {
  value: BriefAnalysis;
  expiresAt: number;
}

const memoryCache = new Map<string, MemoryEntry>();

export function buildAnalyzeCacheKey(rawText: string, providerScope: string): string {
  const normalized = rawText.trim().replace(/\s+/g, " ");
  const hash = createHash("sha256")
    .update(`${providerScope}::${normalized}`)
    .digest("hex");
  return `brief:v1:${hash}`;
}

export async function getCachedAnalysis(
  key: string
): Promise<BriefAnalysis | null> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (redisUrl && redisToken) {
    try {
      const res = await fetch(`${redisUrl.replace(/\/$/, "")}/get/${encodeURIComponent(key)}`, {
        method: "GET",
        headers: { Authorization: `Bearer ${redisToken}` },
        signal: AbortSignal.timeout(2000),
      });
      if (res.ok) {
        const data = (await res.json()) as { result?: string | null };
        if (typeof data?.result === "string" && data.result.trim()) {
          return JSON.parse(data.result) as BriefAnalysis;
        }
        return null;
      }
    } catch {
      // Fall through to in-memory cache
    }
  }

  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return entry.value;
}

export async function setCachedAnalysis(
  key: string,
  value: BriefAnalysis,
  ttlSeconds = DEFAULT_TTL_SECONDS
): Promise<void> {
  // Never cache temporary fallback results
  if (value.mode !== "LLM_VERIFIED") return;

  const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (redisUrl && redisToken) {
    try {
      await fetch(`${redisUrl.replace(/\/$/, "")}/pipeline`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${redisToken}`,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(2000),
        body: JSON.stringify([
          ["SET", key, JSON.stringify(value), "EX", String(ttlSeconds)],
        ]),
      });
      return;
    } catch {
      // Fall through to in-memory cache
    }
  }

  if (memoryCache.size >= MAX_MEMORY_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) memoryCache.delete(oldestKey);
  }
  memoryCache.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}
