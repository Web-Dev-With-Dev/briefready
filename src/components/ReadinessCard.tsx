"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  GitCompareArrows,
  Info,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Sparkles,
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
    badgeClass: "bg-[#E6F4EA] text-[#146C2E]",
    barClass: "bg-[#146C2E]",
    scoreClass: "text-[#146C2E]",
  },
  MEDIUM: {
    label: "Medium readiness",
    icon: AlertTriangle,
    badgeClass: "bg-[#FEF7E0] text-[#B06000]",
    barClass: "bg-[#D97706]",
    scoreClass: "text-[#B06000]",
  },
  LOW: {
    label: "Low readiness",
    icon: ShieldAlert,
    badgeClass: "bg-[#FCE8E6] text-[#B3261E]",
    barClass: "bg-[#B3261E]",
    scoreClass: "text-[#B3261E]",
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
    { label: "Verified quotes", value: validationSummary.verifiedQuotes, icon: CheckCircle2, toneClass: "text-[#146C2E]" },
    { label: "Downgraded", value: validationSummary.downgradedQuotes, icon: XCircle, toneClass: validationSummary.downgradedQuotes > 0 ? "text-[#B3261E]" : "text-[#5F6368]" },
    { label: "Vague terms", value: validationSummary.vagueRulesFlagged, icon: ScanSearch, toneClass: validationSummary.vagueRulesFlagged > 0 ? "text-[#B06000]" : "text-[#5F6368]" },
    { label: "Hedged demoted", value: validationSummary.hedgedOrNegatedDemoted, icon: ShieldOff, toneClass: validationSummary.hedgedOrNegatedDemoted > 0 ? "text-[#B06000]" : "text-[#5F6368]" },
    { label: "Contradictions", value: validationSummary.contradictionsFound, icon: GitCompareArrows, toneClass: validationSummary.contradictionsFound > 0 ? "text-[#B3261E]" : "text-[#5F6368]" },
  ];

  const activeChecks = allChecks.filter((item) => item.value > 0);

  return (
    <section
      aria-label="Scope readiness and verification summary"
      className="overflow-hidden rounded-3xl border border-[#E1E3E1] bg-white transition-[opacity,transform] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
      style={{ opacity: 1, transform: mounted ? "translateY(0)" : "translateY(4px)" }}
    >
      {mode === "FALLBACK_RULES" ? (
        <div role="status" className="flex items-start gap-2.5 border-b border-[#FDE293] bg-[#FEF7E0] px-6 py-3 text-xs leading-relaxed text-[#7C4700]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#B06000]" aria-hidden="true" />
          <p><span className="font-semibold">Rule-only fallback mode.</span> {notice || "Running deterministic checks without a live AI response."}</p>
        </div>
      ) : notice && (
        <div role="status" className="flex items-center gap-2 border-b border-[#D3E3FD] bg-[#E8F0FE] px-6 py-2.5 text-xs text-[#0B57D0]">
          <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <div className="p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-semibold tracking-[-0.015em] text-[#1F1F1F]">Scope readiness</h2>
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${levelMeta.badgeClass}`}>
                <LevelIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {levelMeta.label}
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-6 text-[#444746]">{readiness.summary}</p>
          </div>
          <div className="flex shrink-0 items-baseline gap-0.5 tabular-nums" aria-label={`Scope readiness score ${clampedScore} percent`}>
            <span className={`text-4xl font-semibold leading-none tracking-[-0.03em] ${levelMeta.scoreClass}`}>{animatedScore}</span>
            <span className="text-sm font-medium text-[#5F6368]">%</span>
          </div>
        </div>

        <div role="progressbar" aria-valuenow={clampedScore} aria-valuemin={0} aria-valuemax={100} aria-label="Scope readiness progress" className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-[#F0F4F9]">
          <div className={`h-full w-full origin-left rounded-full ${levelMeta.barClass} transition-transform duration-[620ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none`} style={{ transform: `scaleX(${barScale})` }} />
        </div>

        <div className="mt-6 grid grid-cols-3 gap-4 border-t border-[#E1E3E1] pt-5">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-medium text-[#146C2E]"><CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />Confirmed</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[#1F1F1F]">{readiness.confirmedCount}</p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-xs font-medium text-[#B06000]"><AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />Unclear</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[#1F1F1F]">{readiness.unclearCount}</p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-xs font-medium text-[#B3261E]"><CircleAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />Missing</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[#1F1F1F]">{readiness.missingCount}</p>
          </div>
        </div>
      </div>

      <div aria-label="Live verification summary" className="border-t border-[#E1E3E1] bg-[#F8FAFD] px-6 py-3 sm:px-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#444746]">
            {mode === "LLM_VERIFIED" && (
              <span className="inline-flex items-center gap-1 font-medium text-[#0B57D0]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                AI verified
              </span>
            )}
            {activeChecks.map(({ label, value, toneClass }) => (
              <span key={label} className="inline-flex items-center gap-1">
                <span>{label}</span>
                <span className={`font-semibold tabular-nums ${toneClass}`}>{value}</span>
              </span>
            ))}
          </div>
          <button type="button" aria-expanded={showDetails} onClick={() => setShowDetails((prev) => !prev)} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-[#444746] transition-colors hover:bg-[#E9EEF3] hover:text-[#1F1F1F]">
            Details
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showDetails ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
        </div>

        {showDetails && (
          <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 border-t border-[#E1E3E1] pt-3 sm:grid-cols-3">
            {allChecks.map(({ label, value, icon: Icon, toneClass }) => (
              <div key={label} className="flex items-center justify-between gap-2 text-xs text-[#444746]">
                <dt className="inline-flex items-center gap-1.5"><Icon className={`h-3.5 w-3.5 shrink-0 ${toneClass}`} aria-hidden="true" />{label}</dt>
                <dd className={`font-semibold tabular-nums ${toneClass}`}>{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
