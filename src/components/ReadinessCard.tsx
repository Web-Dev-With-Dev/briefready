"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  CircleDashed,
  GitCompareArrows,
  HelpCircle,
  Info,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  XCircle,
} from "lucide-react";
import type {
  BriefAnalysis,
  ScopeReadiness,
  ValidationSummary,
} from "@/types/brief";

export interface ReadinessCardProps {
  readiness: ScopeReadiness;
  validationSummary: ValidationSummary;
  mode: BriefAnalysis["mode"];
  notice?: string;
}

const LEVEL_CONFIG: Record<
  ScopeReadiness["level"],
  {
    label: string;
    icon: typeof ShieldCheck;
    badgeClass: string;
    barClass: string;
    scoreClass: string;
  }
> = {
  HIGH: {
    label: "High readiness",
    icon: ShieldCheck,
    badgeClass: "bg-leaf text-ink",
    barClass: "bg-green",
    scoreClass: "text-green",
  },
  MEDIUM: {
    label: "Medium readiness",
    icon: HelpCircle,
    badgeClass: "bg-butter text-ink",
    barClass: "bg-green",
    scoreClass: "text-ink",
  },
  LOW: {
    label: "Low readiness",
    icon: ShieldAlert,
    badgeClass: "bg-coral text-ink",
    barClass: "bg-green",
    scoreClass: "text-green",
  },
};

function useAnimatedScore(target: number): number {
  const clamped = Math.max(0, Math.min(100, Math.round(target)));
  const [display, setDisplay] = useState(clamped);
  const previousRef = useRef(clamped);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || previousRef.current === clamped) {
      previousRef.current = clamped;
      setDisplay(clamped);
      return;
    }

    const from = previousRef.current;
    const durationMs = 520;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setDisplay(Math.round(from + (clamped - from) * eased));
      if (elapsed < 1) frameId = requestAnimationFrame(tick);
      else previousRef.current = clamped;
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [clamped]);

  return display;
}

export default function ReadinessCard({
  readiness,
  validationSummary,
  mode,
  notice,
}: ReadinessCardProps) {
  const [mounted, setMounted] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showScoring, setShowScoring] = useState(false);
  const clampedScore = Math.max(0, Math.min(100, Math.round(readiness.score)));
  const animatedScore = useAnimatedScore(clampedScore);
  const levelMeta = LEVEL_CONFIG[readiness.level];
  const LevelIcon = levelMeta.icon;

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const barScale = mounted ? clampedScore / 100 : 0;

  const allChecks = [
    { label: "Verified quotes", value: validationSummary.verifiedQuotes, icon: Check, toneClass: "text-green" },
    { label: "Downgraded", value: validationSummary.downgradedQuotes, icon: XCircle, toneClass: "text-ink" },
    { label: "Vague terms", value: validationSummary.vagueRulesFlagged, icon: ScanSearch, toneClass: "text-ink" },
    { label: "Hedged demoted", value: validationSummary.hedgedOrNegatedDemoted, icon: ShieldOff, toneClass: "text-ink" },
    { label: "Contradictions", value: validationSummary.contradictionsFound, icon: GitCompareArrows, toneClass: "text-ink" },
  ];

  const activeChecks = allChecks.filter((item) => item.value > 0);

  return (
    <section
      aria-label="Scope readiness and verification summary"
      className="overflow-hidden rounded-panel bg-white shadow-soft"
    >
      {mode === "FALLBACK_RULES" ? (
        <div role="status" className="flex items-start gap-2.5 bg-butter px-6 py-3 text-xs leading-relaxed text-ink">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
          <p><span className="font-semibold">Rule-only fallback mode.</span> {notice || "Checked with rules only. Review each item."}</p>
        </div>
      ) : notice && (
        <div role="status" className="flex items-center gap-2 bg-mint px-6 py-2.5 text-xs font-medium text-ink">
          <Info className="h-3.5 w-3.5 shrink-0 text-green" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <div className="p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-bold tracking-[-0.015em] text-ink">Scope readiness</h2>
              <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${levelMeta.badgeClass}`}>
                <LevelIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {levelMeta.label}
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-6 text-ink-soft">{readiness.summary}</p>
          </div>
          <div className="flex shrink-0 items-baseline gap-0.5 tabular-nums" aria-label={`Scope readiness score ${clampedScore} percent`}>
            <span className={`text-4xl font-bold leading-none tracking-[-0.03em] ${levelMeta.scoreClass}`}>{animatedScore}</span>
            <span className="text-sm font-semibold text-ink-soft">%</span>
          </div>
        </div>

        <div role="progressbar" aria-valuenow={clampedScore} aria-valuemin={0} aria-valuemax={100} aria-label="Scope readiness progress" className="mt-5 h-2 w-full overflow-hidden rounded-full bg-mint">
          <div className={`h-full w-full origin-left rounded-full ${levelMeta.barClass} transition-transform duration-[620ms] ease-out motion-reduce:transition-none`} style={{ transform: `scaleX(${barScale})` }} />
        </div>

        {/* Three solid sorting trays with counts */}
        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-leaf p-4 shadow-tray">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink"><Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />Confirmed</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-ink">{readiness.confirmedCount}</p>
          </div>
          <div className="rounded-2xl bg-butter p-4 shadow-tray">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink"><HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />Unclear</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-ink">{readiness.unclearCount}</p>
          </div>
          <div className="rounded-2xl bg-coral p-4 shadow-tray">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink"><CircleDashed className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />Missing</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-ink">{readiness.missingCount}</p>
          </div>
        </div>
      </div>

      <div aria-label="Live verification summary" className="border-t border-line bg-canvas px-6 py-3 sm:px-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-soft">
            {mode === "LLM_VERIFIED" && (
              <span className="inline-flex items-center gap-1 font-semibold text-green">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Verified
              </span>
            )}
            {activeChecks.map(({ label, value, toneClass }) => (
              <span key={label} className="inline-flex items-center gap-1">
                <span>{label}</span>
                <span className={`font-bold tabular-nums ${toneClass}`}>{value}</span>
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-expanded={showScoring}
              onClick={() => setShowScoring((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-green transition-colors hover:bg-mint"
            >
              How is this scored?
            </button>
            <button type="button" aria-expanded={showDetails} onClick={() => setShowDetails((prev) => !prev)} className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-ink transition-colors hover:bg-mint">
              Details
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showDetails ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
          </div>
        </div>

        {showScoring && (
          <div className="mt-3 rounded-control bg-mint px-4 py-3 text-xs leading-relaxed text-ink">
            <strong>Formula:</strong> (Confirmed × 1.00 + Unclear × 0.25 + Missing × 0.00) ÷ Total items × 100.
            Unresolved contradictions cap the level below High, and High readiness requires 70%+ with at most 1 missing item.
          </div>
        )}

        {showDetails && (
          <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 border-t border-line pt-3 sm:grid-cols-3">
            {allChecks.map(({ label, value, icon: Icon, toneClass }) => (
              <div key={label} className="flex items-center justify-between gap-2 text-xs text-ink-soft">
                <dt className="inline-flex items-center gap-1.5"><Icon className={`h-3.5 w-3.5 shrink-0 ${toneClass}`} aria-hidden="true" />{label}</dt>
                <dd className={`font-bold tabular-nums ${toneClass}`}>{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
