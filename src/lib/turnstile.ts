/**
 * Optional zero-dependency Cloudflare Turnstile verification helper.
 *
 * When `TURNSTILE_SECRET_KEY` is unset, verification is bypassed so local
 * development and demos work with zero setup. When set in production,
 * `/api/analyze` requires a valid Turnstile token in either:
 *   - Header: `x-turnstile-token`
 *   - JSON body field: `turnstileToken`
 */

export type TurnstileCheckResult =
  | { ok: true; enforced: boolean }
  | { ok: false; error: string };

export async function verifyTurnstile(
  request: Request,
  bodyToken?: unknown,
  remoteIp?: string
): Promise<TurnstileCheckResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    return { ok: true, enforced: false };
  }

  const headerToken = request.headers.get("x-turnstile-token")?.trim();
  const token =
    headerToken || (typeof bodyToken === "string" ? bodyToken.trim() : "");

  if (!token) {
    return {
      ok: false,
      error: "Bot verification required. Please complete the Turnstile check.",
    };
  }

  const form = new URLSearchParams({ secret, response: token });
  if (remoteIp && remoteIp !== "unknown") {
    form.set("remoteip", remoteIp);
  }

  try {
    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
        signal: AbortSignal.timeout(4000),
      }
    );

    if (!res.ok) {
      return {
        ok: false,
        error: "Unable to verify bot challenge right now. Please retry.",
      };
    }

    const data = (await res.json()) as { success?: boolean };
    if (!data?.success) {
      return {
        ok: false,
        error: "Bot verification failed. Please refresh and try again.",
      };
    }

    return { ok: true, enforced: true };
  } catch {
    return {
      ok: false,
      error: "Bot verification timed out. Please try again.",
    };
  }
}
