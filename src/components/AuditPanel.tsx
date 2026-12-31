"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  CircleAlert,
  GitCompareArrows,
  HelpCircle,
  Plus,
  Quote,
  ScanSearch,
  ShieldCheck,
  ShieldOff,
  UserCheck,
  X,
  XCircle,
} from "lucide-react";
import type {
  ItemCategory,
  ItemStatus,
  RequirementItem,
  VerificationState,
} from "@/types/brief";

export interface AuditPanelProps {
  items: RequirementItem[];
  activeItemId: string | null;
  onSelectItem: (itemId: string) => void;
  onUpdateStatus: (itemId: string, nextStatus: ItemStatus) => void;
  exclusions: string[];
  onAddExclusion: (text: string) => void;
  onRemoveExclusion: (index: number) => void;
}

type FilterKey = "ALL" | ItemStatus;

const STATUS_META: Record<
  ItemStatus,
  {
    label: string;
    icon: typeof CheckCircle2;
    badgeClass: string;
    accentBorderClass: string;
    quoteClass: string;
  }
> = {
  CONFIRMED: {
    label: "Confirmed",
    icon: CheckCircle2,
    badgeClass: "bg-emerald-50 text-emerald-600 border-emerald-200",
    accentBorderClass: "border-l-emerald-600",
    quoteClass: "bg-emerald-50/70 border-l-emerald-600 text-slate-800",
  },
  UNCLEAR: {
    label: "Unclear",
    icon: AlertTriangle,
    badgeClass: "bg-amber-50 text-amber-600 border-amber-200",
    accentBorderClass: "border-l-amber-600",
    quoteClass: "bg-amber-50/70 border-l-amber-600 text-slate-800",
  },
  MISSING: {
    label: "Missing",
    icon: CircleAlert,
    badgeClass: "bg-red-50 text-red-600 border-red-200",
    accentBorderClass: "border-l-red-600",
    quoteClass: "bg-red-50/60 border-l-red-600 text-slate-800",
  },
};

const VERIFICATION_META: Record<
  VerificationState,
  {
    label: string;
    icon: typeof ShieldCheck;
    badgeClass: string;
  }
> = {
  VERIFIED: {
    label: "Verified Span",
    icon: ShieldCheck,
    badgeClass: "bg-emerald-50 text-emerald-600 border-emerald-200",
  },
  LEXICON_RULE: {
    label: "Rule Flag",
    icon: ScanSearch,
    badgeClass: "bg-amber-50 text-amber-600 border-amber-200",
  },
  HEDGED_DEMOTED: {
    label: "Hedged Demoted",
    icon: ShieldOff,
    badgeClass: "bg-amber-50 text-amber-600 border-amber-200",
  },
  CONTRADICTION_FLAG: {
    label: "Contradiction",
    icon: GitCompareArrows,
    badgeClass: "bg-red-50 text-red-600 border-red-200",
  },
  DOWNGRADED_UNVERIFIED: {
    label: "Downgraded",
    icon: XCircle,
    badgeClass: "bg-red-50 text-red-600 border-red-200",
  },
  USER_RESOLVED: {
    label: "User-Resolved",
    icon: UserCheck,
    badgeClass: "bg-blue-50 text-blue-600 border-blue-200",
  },
  NOT_APPLICABLE: {
    label: "Unstated",
    icon: HelpCircle,
    badgeClass: "bg-slate-50 text-slate-600 border-slate-200",
  },
};

const CATEGORY_LABELS: Record<ItemCategory, string> = {
  DELIVERABLE: "Deliverable",
  FEATURE: "Feature",
  CONSTRAINT: "Constraint",
  TIMELINE: "Timeline",
  RESPONSIBILITY: "Responsibility",
  DESIGN: "Design",
  BUDGET: "Budget",
  DONE_CRITERIA: "Done criteria",
};

const FILTER_TABS: Array<{ key: FilterKey; label: string }> = [
  { key: "ALL", label: "All" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "UNCLEAR", label: "Unclear" },
  { key: "MISSING", label: "Missing" },
];

export default function AuditPanel({
  items,
  activeItemId,
  onSelectItem,
  onUpdateStatus,
  exclusions,
  onAddExclusion,
  onRemoveExclusion,
}: AuditPanelProps) {
  const [filter, setFilter] = useState<FilterKey>("ALL");
  const [newExclusion, setNewExclusion] = useState("");
  const [exclusionError, setExclusionError] = useState<string | null>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Smoothly scroll the selected requirement card into view when highlighted externally
  useEffect(() => {
    if (!activeItemId) return;
    const node = cardRefs.current[activeItemId];
    if (!node) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    node.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
      block: "nearest",
    });
  }, [activeItemId, filter]);

  const counts = useMemo(
    () => ({
      ALL: items.length,
      CONFIRMED: items.filter((i) => i.status === "CONFIRMED").length,
      UNCLEAR: items.filter((i) => i.status === "UNCLEAR").length,
      MISSING: items.filter((i) => i.status === "MISSING").length,
    }),
    [items]
  );

  const filteredItems = useMemo(() => {
    if (filter === "ALL") return items;
    return items.filter((item) => item.status === filter);
  }, [items, filter]);

  const handleExclusionSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newExclusion.trim();
    if (!trimmed) {
      setExclusionError("Enter an exclusion before adding.");
      return;
    }
    const isDuplicate = exclusions.some(
      (entry) => entry.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (isDuplicate) {
      setExclusionError("That exclusion is already listed.");
      return;
    }

    onAddExclusion(trimmed);
    setNewExclusion("");
    setExclusionError(null);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      <style>{`
        @keyframes br-audit-card-in {
          from { opacity: 0.01; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .br-audit-card-anim {
          animation: br-audit-card-in 320ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .br-audit-card-anim {
            animation: none !important;
          }
        }
      `}</style>
      {/* Filter tabs header */}
      <div className="px-4 pt-3 pb-3 border-b border-slate-200 bg-slate-50/70">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filter requirement items"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200"
          >
            {FILTER_TABS.map((tab) => {
              const isActive = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setFilter(tab.key)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-[background-color,color,box-shadow] duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none ${
                    isActive
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`tabular-nums px-1.5 py-0.5 rounded-full text-[11px] leading-none ${
                      isActive
                        ? "bg-slate-100 text-slate-700"
                        : "text-slate-500"
                    }`}
                  >
                    {counts[tab.key]}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="text-xs text-slate-500">
            Click a card to highlight its source phrase
          </p>
        </div>
      </div>

      {/* Requirement cards list */}
      <div
        role="tabpanel"
        aria-label={`${filter.toLowerCase()} requirement items`}
        className="divide-y divide-slate-200 max-h-[540px] overflow-y-auto scroll-smooth"
      >
        {filteredItems.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              No items in this view
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Switch to another filter tab to inspect the rest of the audit.
            </p>
          </div>
        ) : (
          filteredItems.map((item, idx) => {
            const statusMeta = STATUS_META[item.status];
            const verificationMeta = VERIFICATION_META[item.verification];
            const StatusIcon = statusMeta.icon;
            const VerificationIcon = verificationMeta.icon;
            const isSelected = activeItemId === item.id;
            const hasSpan =
              item.exactQuote !== null &&
              item.startIndex !== null &&
              item.endIndex !== null;
            const staggerDelayMs = Math.min(idx * 35, 245);

            return (
              <div
                key={`${filter}-${item.id}`}
                ref={(el) => {
                  cardRefs.current[item.id] = el;
                }}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                onClick={() => onSelectItem(item.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectItem(item.id);
                  }
                }}
                className={`br-audit-card-anim relative px-5 py-4 border-l-4 ${
                  statusMeta.accentBorderClass
                } cursor-pointer transition-[background-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 motion-reduce:transition-none ${
                  isSelected
                    ? "bg-blue-50/40 ring-2 ring-inset ring-blue-500"
                    : "bg-white hover:bg-slate-50/80"
                }`}
                style={{
                  animationDelay: `${staggerDelayMs}ms`,
                }}
              >
                {/* Top row: semantic badges + inline status override */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${statusMeta.badgeClass}`}
                    >
                      <StatusIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      {statusMeta.label}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${verificationMeta.badgeClass}`}
                    >
                      <VerificationIcon
                        className="w-3.5 h-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      {verificationMeta.label}
                    </span>

                    <span className="px-2 py-0.5 rounded-full text-xs font-normal text-slate-600 bg-slate-100">
                      {CATEGORY_LABELS[item.category]}
                    </span>

                    {item.userEdited && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium text-blue-600 bg-blue-50 border border-blue-200">
                        Edited
                      </span>
                    )}
                  </div>

                  {/* Inline status override dropdown */}
                  <div
                    className="shrink-0"
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                  >
                    <label className="sr-only" htmlFor={`status-${item.id}`}>
                      Override status for {item.title}
                    </label>
                    <select
                      id={`status-${item.id}`}
                      value={item.status}
                      onChange={(e) =>
                        onUpdateStatus(item.id, e.target.value as ItemStatus)
                      }
                      className="text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 cursor-pointer transition-colors duration-150 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none"
                    >
                      <option value="CONFIRMED">Confirmed</option>
                      <option value="UNCLEAR">Unclear</option>
                      <option value="MISSING">Missing</option>
                    </select>
                  </div>
                </div>

                {/* Title & scope-risk explanation */}
                <h3 className="mt-2.5 text-sm font-semibold text-slate-900 leading-snug">
                  {item.title}
                </h3>
                <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                  {item.detail}
                </p>

                {/* Verbatim source quote or unstated cue */}
                {item.exactQuote ? (
                  <blockquote
                    className={`mt-3 px-3 py-2 rounded-r-md border-l-2 text-xs leading-relaxed flex items-start gap-2 ${statusMeta.quoteClass}`}
                  >
                    <Quote
                      className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-500"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 break-words">
                      &ldquo;{item.exactQuote}&rdquo;
                      {hasSpan && (
                        <span className="ml-2 text-slate-500 tabular-nums">
                          (chars {item.startIndex}–{item.endIndex})
                        </span>
                      )}
                    </span>
                  </blockquote>
                ) : (
                  <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    No verbatim phrase in source — shown as &ldquo;To be confirmed&rdquo;
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Editable Suggested Out-of-Scope Exclusions */}
      <section
        aria-label="Suggested out-of-scope exclusions"
        className="px-5 py-4 bg-slate-50/70 border-t border-slate-200"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-center gap-2">
            <Ban className="w-4 h-4 text-slate-700 shrink-0" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-slate-900">
              Suggested Out-of-Scope Exclusions
            </h3>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            {exclusions.length} {exclusions.length === 1 ? "item" : "items"}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-600">
          Protect your timeline and quote by stating what is not included unless quoted separately.
        </p>

        {exclusions.length > 0 ? (
          <ul className="mt-3 divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white overflow-hidden">
            {exclusions.map((exclusion, index) => (
              <li
                key={`${index}-${exclusion.slice(0, 24)}`}
                className="flex items-start justify-between gap-3 px-3.5 py-2.5 text-xs text-slate-700 transition-colors duration-150 hover:bg-slate-50 motion-reduce:transition-none"
              >
                <span className="leading-relaxed pt-0.5">{exclusion}</span>
                <button
                  type="button"
                  onClick={() => onRemoveExclusion(index)}
                  aria-label={`Remove exclusion: ${exclusion}`}
                  className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors duration-150 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-xs text-slate-500 py-2">
            No exclusions added yet. Add common boundaries like copywriting, hosting, or extra revisions below.
          </p>
        )}

        <form onSubmit={handleExclusionSubmit} className="mt-3 flex flex-col sm:flex-row gap-2">
          <div className="flex-1 min-w-0">
            <label htmlFor="add-exclusion-input" className="sr-only">
              Add an out-of-scope exclusion
            </label>
            <input
              id="add-exclusion-input"
              type="text"
              value={newExclusion}
              onChange={(e) => {
                setNewExclusion(e.target.value);
                if (exclusionError) setExclusionError(null);
              }}
              placeholder="Add an exclusion (e.g., Paid stock font licenses)"
              className="w-full px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 bg-white border border-slate-200 rounded-lg transition-colors duration-150 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none"
            />
            {exclusionError && (
              <p role="alert" className="mt-1 text-xs text-red-600">
                {exclusionError}
              </p>
            )}
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 active:scale-[0.98] transition-[background-color,transform] duration-150 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 motion-reduce:transition-none motion-reduce:active:scale-100"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add exclusion
          </button>
        </form>
      </section>
    </div>
  );
}
