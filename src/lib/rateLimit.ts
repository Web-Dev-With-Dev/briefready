/**
 * Distributed sliding-window per-IP rate limiter.
 *
 * Uses Upstash Redis REST API (zero extra npm dependencies) when
 * UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are configured.
 * Automatically falls back to an in-memory sliding-window Map for local dev
 * or if Redis is temporarily unreachable — so routes never crash.
 */
interface Bucket {
  timestamps: number[];
}

export type RateLimitResult =
  | { allowed: true; backend: "upstash" | "memory" }
  | { allowed: false; retryAfterSeconds: number; backend: "upstash" | "memory" };

const buckets = new Map<string, Bucket>();
const MAX_TRACKED_IPS = 2000;

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

function checkInMemoryRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const cutoff = now - windowMs;

  if (buckets.size > MAX_TRACKED_IPS) {
    for (const [k, b] of buckets.entries()) {
      const fresh = b.timestamps.filter((t) => t > cutoff);
      if (fresh.length === 0) buckets.delete(k);
      else b.timestamps = fresh;
    }
  }

  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

  if (bucket.timestamps.length >= maxRequests) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    buckets.set(key, bucket);
    return { allowed: false, retryAfterSeconds, backend: "memory" };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);
  return { allowed: true, backend: "memory" };
}

async function checkUpstashSlidingWindow(
  redisUrl: string,
  redisToken: string,
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<RateLimitResult> {
  const now = Date.now();
  const windowStart = now - windowMs;
  const redisKey = `rl:${key}`;
  const member = `${now}-${Math.random().toString(36).slice(2, 8)}`;
  const ttlSeconds = Math.ceil(windowMs / 1000) + 5;

  const pipelineUrl = `${redisUrl.replace(/\/$/, "")}/pipeline`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);

  try {
    // Atomic sliding window via sorted set:
    // 1. Prune expired timestamps  2. Count active  3. Add current  4. Set TTL
    const res = await fetch(pipelineUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${redisToken}`,
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify([
        ["ZREMRANGEBYSCORE", redisKey, "-inf", String(windowStart)],
        ["ZCARD", redisKey],
        ["ZADD", redisKey, String(now), member],
        ["EXPIRE", redisKey, String(ttlSeconds)],
      ]),
    });

    if (!res.ok) {
      throw new Error(`Upstash REST failed with status ${res.status}`);
    }

    const results = (await res.json()) as Array<{ result?: unknown }>;
    const countBefore = Number(results?.[1]?.result ?? 0);

    if (countBefore >= maxRequests) {
      // Remove the speculatively added member so blocked requests don't extend the window
      await fetch(`${redisUrl.replace(/\/$/, "")}/zrem/${encodeURIComponent(redisKey)}/${encodeURIComponent(member)}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${redisToken}` },
      }).catch(() => undefined);

      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil(windowMs / 1000 / 2)),
        backend: "upstash",
      };
    }

    return { allowed: true, backend: "upstash" };
  } finally {
    clearTimeout(timer);
  }
}

export async function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<RateLimitResult> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (redisUrl && redisToken) {
    try {
      return await checkUpstashSlidingWindow(
        redisUrl,
        redisToken,
        key,
        maxRequests,
        windowMs
      );
    } catch {
      // Graceful fallback if Upstash is unreachable or misconfigured
      return checkInMemoryRateLimit(key, maxRequests, windowMs);
    }
  }

  return checkInMemoryRateLimit(key, maxRequests, windowMs);
}
