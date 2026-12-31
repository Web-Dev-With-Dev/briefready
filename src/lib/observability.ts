/**
 * Zero-dependency structured observability & error tracking with strict PII redaction.
 *
 * Always emits single-line JSON logs to stdout (captured by Vercel Logs).
 * Optionally forwards events to:
 *   - Axiom  (when AXIOM_TOKEN + AXIOM_DATASET are set)
 *   - Sentry (when SENTRY_DSN is set, via lightweight HTTP envelope API)
 *
 * Privacy guarantee: never logs or ships raw client request/reply text or secrets.
 */

const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE_RE = /(?:\+?\d[\d\s().-]{7,}\d)/g;
const KEY_RE = /\b(?:pt_live_|sk-|AIza|gsk_|xoxb-)[A-Za-z0-9_-]{8,}\b/g;

export function redactPII(input: string, maxLen = 160): string {
  return input
    .replace(EMAIL_RE, "[EMAIL]")
    .replace(PHONE_RE, "[PHONE]")
    .replace(KEY_RE, "[SECRET]")
    .slice(0, maxLen);
}

export interface TelemetryEvent {
  event: string;
  level?: "info" | "warn" | "error";
  route?: string;
  provider?: string;
  outcome?: string;
  statusCode?: number;
  latencyMs?: number;
  inputLength?: number;
  circuitState?: string;
  consecutiveFailures?: number;
  rateLimitBackend?: string;
  reason?: string;
}

function parseSentryDsn(
  dsn: string
): { endpoint: string; publicKey: string } | null {
  try {
    const url = new URL(dsn);
    const projectId = url.pathname.replace(/^\/+/, "");
    if (!url.username || !projectId) return null;
    const endpoint = `${url.protocol}//${url.host}/api/${projectId}/envelope/`;
    return { endpoint, publicKey: url.username };
  } catch {
    return null;
  }
}

async function sendToAxiom(record: Record<string, unknown>): Promise<void> {
  const token = process.env.AXIOM_TOKEN?.trim();
  const dataset = process.env.AXIOM_DATASET?.trim();
  if (!token || !dataset) return;

  await fetch(
    `https://api.axiom.co/v1/datasets/${encodeURIComponent(dataset)}/ingest`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([record]),
      signal: AbortSignal.timeout(2000),
    }
  ).catch(() => undefined);
}

async function sendToSentry(
  message: string,
  level: "info" | "warn" | "error",
  extra: Record<string, unknown>
): Promise<void> {
  const dsn = process.env.SENTRY_DSN?.trim();
  if (!dsn || level === "info") return;

  const parsed = parseSentryDsn(dsn);
  if (!parsed) return;

  const eventId = crypto.randomUUID().replace(/-/g, "");
  const header = JSON.stringify({ event_id: eventId, dsn });
  const itemHeader = JSON.stringify({ type: "event" });
  const payload = JSON.stringify({
    event_id: eventId,
    timestamp: Math.floor(Date.now() / 1000),
    level,
    platform: "node",
    message: { formatted: redactPII(message, 240) },
    extra,
  });

  await fetch(parsed.endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-sentry-envelope",
      "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${parsed.publicKey}`,
    },
    body: `${header}\n${itemHeader}\n${payload}\n`,
    signal: AbortSignal.timeout(2000),
  }).catch(() => undefined);
}

export function emitTelemetry(payload: TelemetryEvent): void {
  const level = payload.level ?? "info";
  const record: Record<string, unknown> = {
    ...payload,
    level,
    service: "briefready",
    ts: new Date().toISOString(),
  };

  if (typeof payload.reason === "string") {
    record.reason = redactPII(payload.reason);
  }

  const line = JSON.stringify(record);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);

  // Fire-and-forget external forwarding (never delays API response)
  void sendToAxiom(record);
  if (level === "error" || level === "warn") {
    void sendToSentry(
      `${payload.event}${payload.reason ? `: ${payload.reason}` : ""}`,
      level,
      record
    );
  }
}
