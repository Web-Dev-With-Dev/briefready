"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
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
    badgeClass: "bg-emerald-50 text-emerald-600 border-emerald-200",
    barClass: "bg-emerald-600",
    scoreClass: "text-emerald-600",
  },
  MEDIUM: {
    label: "Medium readiness",
    icon: AlertTriangle,
    badgeClass: "bg-amber-50 text-amber-600 border-amber-200",
    barClass: "bg-amber-600",
    scoreClass: "text-amber-600",
  },
  LOW: {
    label: "Low readiness",
    icon: ShieldAlert,
    badgeClass: "bg-red-50 text-red-600 border-red-200",
    barClass: "bg-red-600",
    scoreClass: "text-red-600",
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
    const durationMs = 560;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = Math.min(1, (now - startTime) / durationMs);
      // Cubic expo-out curve for crisp, natural deceleration
      const eased = 1 - Math.pow(1 - elapsed, 3);
      const nextValue = Math.round(from + (clamped - from) * eased);
      setDisplay(nextValue);

      if (elapsed < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        previousRef.current = clamped;
      }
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
  const clampedScore = Math.max(0, Math.min(100, Math.round(readiness.score)));
  const animatedScore = useAnimatedScore(clampedScore);
  const levelMeta = LEVEL_CONFIG[readiness.level];
  const LevelIcon = levelMeta.icon;

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const barScale = mounted ? clampedScore / 100 : 0;

  const summaryItems = [
    {
      label: "Verified",
      value: validationSummary.verifiedQuotes,
      icon: CheckCircle2,
      toneClass: "text-emerald-600",
    },
    {
      label: "Downgraded",
      value: validationSummary.downgradedQuotes,
      icon: XCircle,
      toneClass:
        validationSummary.downgradedQuotes > 0
          ? "text-red-600"
          : "text-slate-500",
    },
    {
      label: "Rule Flags",
      value: validationSummary.vagueRulesFlagged,
      icon: ScanSearch,
      toneClass:
        validationSummary.vagueRulesFlagged > 0
          ? "text-amber-600"
          : "text-slate-500",
    },
    {
      label: "Hedged Demoted",
      value: validationSummary.hedgedOrNegatedDemoted,
      icon: ShieldOff,
      toneClass:
        validationSummary.hedgedOrNegatedDemoted > 0
          ? "text-amber-600"
          : "text-slate-500",
    },
    {
      label: "Contradictions",
      value: validationSummary.contradictionsFound,
      icon: GitCompareArrows,
      toneClass:
        validationSummary.contradictionsFound > 0
          ? "text-red-600"
          : "text-slate-500",
    },
  ];

  return (
    <section
      aria-label="Scope readiness and verification summary"
      className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden transition-[opacity,transform] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
      style={{
        opacity: 1,
        transform: mounted ? "translateY(0)" : "translateY(6px)",
      }}
    >
      {/* Fallback / verification mode notice banner */}
      {mode === "FALLBACK_RULES" ? (
        <div
          role="status"
          className="flex items-start gap-2.5 px-5 py-3 bg-amber-50 border-b border-amber-200 text-amber-700 text-xs leading-relaxed"
        >
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" aria-hidden="true" />
          <div>
            <span className="font-semibold text-amber-800">
              Fallback rules mode
            </span>
            <p className="mt-0.5 text-amber-700">
              {notice ||
                "Running deterministic rule-based checks without an active LLM key. Every quote still passes strict span verification."}
            </p>
          </div>
        </div>
      ) : (
        notice && (
          <div
            role="status"
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-50 border-b border-blue-200 text-blue-700 text-xs"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0 text-blue-600" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )
      )}

      {/* Primary readiness header & progress */}
      <div className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-base font-semibold text-slate-900 leading-tight">
                Scope Readiness
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${levelMeta.badgeClass}`}
              >
                <LevelIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {levelMeta.label}
              </span>
              {mode === "LLM_VERIFIED" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-slate-50 text-teal-600 border border-slate-200">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  AI verified
                </span>
              )}
            </div>
            <p className="mt-1.5 text-sm text-slate-600 leading-snug">
              {readiness.summary}
            </p>
          </div>

          <div
            className="flex items-baseline gap-0.5 shrink-0 tabular-nums"
            aria-label={`Scope readiness score ${clampedScore} percent`}
          >
            <span className={`text-3xl font-bold tracking-tight ${levelMeta.scoreClass}`}>
              {animatedScore}
            </span>
            <span className="text-sm font-medium text-slate-500">%</span>
          </div>
        </div>

        {/* GPU-composited scaleX progress bar (no width layout animation) */}
        <div
          role="progressbar"
          aria-valuenow={clampedScore}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Scope readiness progress"
          className="mt-4 h-2 w-full rounded-full bg-slate-100 overflow-hidden"
        >
          <div
            className={`h-full w-full rounded-full origin-left ${levelMeta.barClass} transition-transform duration-[680ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none`}
            style={{ transform: `scaleX(${barScale})` }}
          />
        </div>

        {/* Requirement counts — hairline dividers instead of nested cards */}
        <div className="mt-4 grid grid-cols-3 divide-x divide-slate-200 border border-slate-200 rounded-lg bg-slate-50/70">
          <div className="px-3 py-2.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Confirmed
            </span>
            <span className="text-sm font-semibold text-slate-900 tabular-nums">
              {readiness.confirmedCount}
            </span>
          </div>
          <div className="px-3 py-2.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Unclear
            </span>
            <span className="text-sm font-semibold text-slate-900 tabular-nums">
              {readiness.unclearCount}
            </span>
          </div>
          <div className="px-3 py-2.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600">
              <CircleAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Missing
            </span>
            <span className="text-sm font-semibold text-slate-900 tabular-nums">
              {readiness.missingCount}
            </span>
          </div>
        </div>
      </div>

      {/* Live deterministic validation summary bar */}
      <div
        aria-label="Live verification summary"
        className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center gap-x-5 gap-y-2"
      >
        {summaryItems.map(({ label, value, icon: Icon, toneClass }) => (
          <div
            key={label}
            className="inline-flex items-center gap-1.5 text-xs text-slate-600"
          >
            <Icon className={`w-3.5 h-3.5 shrink-0 ${toneClass}`} aria-hidden="true" />
            <span>{label}</span>
            <span className={`font-semibold tabular-nums ${toneClass}`}>
              {value}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
