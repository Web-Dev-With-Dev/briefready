/**
 * Lightweight, zero-dependency per-provider circuit breaker & structured metrics.
 *
 * States:
 *   CLOSED    - Normal traffic flows to provider.
 *   OPEN      - After `failureThreshold` consecutive failures, skip provider
 *               until `cooldownMs` elapses (prevents cascading timeouts).
 *   HALF_OPEN - After cooldown, allow one probe request to test recovery.
 */

import { emitTelemetry } from "@/lib/observability";

export type CircuitState = "CLOSED" | "OPEN" | "HALF_OPEN";

export interface ProviderMetrics {
  state: CircuitState;
  requests: number;
  successes: number;
  failures: number;
  timeouts: number;
  consecutiveFailures: number;
  totalLatencyMs: number;
  avgLatencyMs: number;
  lastLatencyMs: number | null;
  lastFailureAt: string | null;
  openUntil: number | null;
}

const FAILURE_THRESHOLD = 3;
const COOLDOWN_MS = 30_000;

const registry = new Map<string, ProviderMetrics>();

function getOrCreate(providerId: string): ProviderMetrics {
  let entry = registry.get(providerId);
  if (!entry) {
    entry = {
      state: "CLOSED",
      requests: 0,
      successes: 0,
      failures: 0,
      timeouts: 0,
      consecutiveFailures: 0,
      totalLatencyMs: 0,
      avgLatencyMs: 0,
      lastLatencyMs: null,
      lastFailureAt: null,
      openUntil: null,
    };
    registry.set(providerId, entry);
  }
  return entry;
}

export function canAttemptProvider(providerId: string): boolean {
  const m = getOrCreate(providerId);
  if (m.state === "CLOSED") return true;

  if (m.state === "OPEN") {
    if (m.openUntil !== null && Date.now() >= m.openUntil) {
      m.state = "HALF_OPEN";
      return true;
    }
    return false;
  }

  // HALF_OPEN: allow probe
  return true;
}

export function recordProviderSuccess(providerId: string, latencyMs: number): void {
  const m = getOrCreate(providerId);
  m.requests++;
  m.successes++;
  m.consecutiveFailures = 0;
  m.state = "CLOSED";
  m.openUntil = null;
  m.lastLatencyMs = latencyMs;
  m.totalLatencyMs += latencyMs;
  m.avgLatencyMs = Math.round(m.totalLatencyMs / m.requests);

  emitTelemetry({
    event: "llm_call",
    level: "info",
    provider: providerId,
    outcome: "ok",
    latencyMs,
    circuitState: m.state,
  });
}

export function recordProviderFailure(
  providerId: string,
  latencyMs: number,
  isTimeout: boolean,
  errorReason: string
): void {
  const m = getOrCreate(providerId);
  m.requests++;
  m.failures++;
  if (isTimeout) m.timeouts++;
  m.consecutiveFailures++;
  m.lastLatencyMs = latencyMs;
  m.lastFailureAt = new Date().toISOString();
  m.totalLatencyMs += latencyMs;
  m.avgLatencyMs = Math.round(m.totalLatencyMs / m.requests);

  if (m.state === "HALF_OPEN" || m.consecutiveFailures >= FAILURE_THRESHOLD) {
    m.state = "OPEN";
    m.openUntil = Date.now() + COOLDOWN_MS;
  }

  emitTelemetry({
    event: "llm_call",
    level: m.state === "OPEN" ? "error" : "warn",
    provider: providerId,
    outcome: isTimeout ? "timeout" : "error",
    latencyMs,
    circuitState: m.state,
    consecutiveFailures: m.consecutiveFailures,
    reason: errorReason,
  });
}

export function getCircuitSnapshot(): Record<
  string,
  Omit<ProviderMetrics, "totalLatencyMs" | "openUntil"> & { openSecondsLeft: number }
> {
  const out: Record<
    string,
    Omit<ProviderMetrics, "totalLatencyMs" | "openUntil"> & { openSecondsLeft: number }
  > = {};
  const now = Date.now();

  for (const [id, m] of registry.entries()) {
    const openSecondsLeft =
      m.state === "OPEN" && m.openUntil ? Math.max(0, Math.ceil((m.openUntil - now) / 1000)) : 0;
    out[id] = {
      state: openSecondsLeft === 0 && m.state === "OPEN" ? "HALF_OPEN" : m.state,
      requests: m.requests,
      successes: m.successes,
      failures: m.failures,
      timeouts: m.timeouts,
      consecutiveFailures: m.consecutiveFailures,
      avgLatencyMs: m.avgLatencyMs,
      lastLatencyMs: m.lastLatencyMs,
      lastFailureAt: m.lastFailureAt,
      openSecondsLeft,
    };
  }

  return out;
}
