"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  Ban,
  Check,
  ChevronDown,
  CircleDashed,
  HelpCircle,
  Plus,
  X,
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

const GROUP_ORDER: ItemStatus[] = ["UNCLEAR", "MISSING", "CONFIRMED"];

const STATUS_META: Record<
  ItemStatus,
  {
    label: string;
    icon: typeof Check;
    pillClass: string;
    quoteBorderClass: string;
  }
> = {
  CONFIRMED: {
    label: "Confirmed",
    icon: Check,
    pillClass: "bg-leaf text-ink",
    quoteBorderClass: "border-green",
  },
  UNCLEAR: {
    label: "Unclear",
    icon: HelpCircle,
    pillClass: "bg-butter text-ink",
    quoteBorderClass: "border-ink",
  },
  MISSING: {
    label: "Missing",
    icon: CircleDashed,
    pillClass: "bg-coral text-ink",
    quoteBorderClass: "border-ink",
  },
};

const VERIFICATION_LABEL: Record<VerificationState, string> = {
  VERIFIED: "Verified span",
  LEXICON_RULE: "Rule flag",
  HEDGED_DEMOTED: "Hedged demoted",
  CONTRADICTION_FLAG: "Contradiction",
  DOWNGRADED_UNVERIFIED: "Downgraded",
  USER_RESOLVED: "User-resolved",
  NOT_APPLICABLE: "Unstated",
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
  { key: "UNCLEAR", label: "Unclear" },
  { key: "MISSING", label: "Missing" },
  { key: "CONFIRMED", label: "Confirmed" },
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
  const [expandedId, setExpandedId] = useState<string | null>(activeItemId);
  const [showExclusions, setShowExclusions] = useState(false);
  const [newExclusion, setNewExclusion] = useState("");
  const [exclusionError, setExclusionError] = useState<string | null>(null);
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (!activeItemId) return;
    setExpandedId(activeItemId);
    rowRefs.current[activeItemId]?.scrollIntoView({
      behavior: "smooth",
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

  const grouped = useMemo(() => {
    const groups = filter === "ALL" ? GROUP_ORDER : [filter];
    return groups
      .map((status) => ({
        status,
        items: items.filter((item) => item.status === status),
      }))
      .filter((g) => g.items.length > 0);
  }, [items, filter]);

  const handleExclusionSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newExclusion.trim();
    if (!trimmed) {
      setExclusionError("Enter an exclusion before adding.");
      return;
    }
    if (
      exclusions.some(
        (entry) => entry.trim().toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setExclusionError("That exclusion is already listed.");
      return;
    }
    onAddExclusion(trimmed);
    setNewExclusion("");
    setExclusionError(null);
  };

  return (
    <div className="overflow-hidden rounded-panel bg-white shadow-soft">
      {/* Filter pill header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
        <div
          role="tablist"
          aria-label="Filter requirement items"
          className="flex flex-wrap items-center gap-1.5"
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
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-green text-white"
                    : "bg-canvas text-ink-soft hover:bg-mint hover:text-ink"
                }`}
              >
                <span>{tab.label}</span>
                <span className="tabular-nums opacity-85">
                  {counts[tab.key]}
                </span>
              </button>
            );
          })}
        </div>
        <p className="text-xs font-medium text-ink-soft">
          Click a row to expand details
        </p>
      </div>

      {/* Grouped compact expandable rows */}
      <div
        role="tabpanel"
        aria-label={`${filter.toLowerCase()} requirement items`}
      >
        {grouped.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-ink">
              No items in this filter
            </p>
            <p className="mt-1 text-xs text-ink-soft">
              Switch tabs above to inspect the rest of the audit.
            </p>
          </div>
        ) : (
          grouped.map((group) => {
            const meta = STATUS_META[group.status];
            const GroupIcon = meta.icon;
            return (
              <section key={group.status} aria-label={`${meta.label} items`}>
                {/* Group heading */}
                <div className="flex items-center justify-between border-y border-line bg-canvas px-5 py-2.5 sm:px-6">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-ink">
                    <span
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-full ${meta.pillClass}`}
                    >
                      <GroupIcon className="h-3 w-3" aria-hidden="true" />
                    </span>
                    {meta.label}
                  </span>
                  <span className="text-xs font-semibold tabular-nums text-ink-soft">
                    {group.items.length}
                  </span>
                </div>

                <div className="divide-y divide-line">
                  {group.items.map((item) => {
                    const statusMeta = STATUS_META[item.status];
                    const StatusIcon = statusMeta.icon;
                    const isExpanded = expandedId === item.id;
                    const isSelected = activeItemId === item.id;
                    return (
                      <div
                        key={`${filter}-${item.id}`}
                        ref={(el) => {
                          rowRefs.current[item.id] = el;
                        }}
                        className={`border-l-[3px] transition-colors ${
                          isSelected
                            ? "border-green bg-mint/45"
                            : "border-transparent bg-white hover:bg-canvas/70"
                        }`}
                      >
                        {/* Compact header row */}
                        <div className="flex flex-wrap items-center gap-3 px-5 py-3.5 sm:px-6">
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            onClick={() => {
                              setExpandedId(isExpanded ? null : item.id);
                              onSelectItem(item.id);
                            }}
                            className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green"
                          >
                            <span
                              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.pillClass}`}
                            >
                              <StatusIcon
                                className="h-3 w-3 shrink-0"
                                aria-hidden="true"
                              />
                              {statusMeta.label}
                            </span>

                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-bold text-ink">
                                {item.title}
                              </span>
                              {item.exactQuote && !isExpanded && (
                                <span className="block truncate font-quote text-xs text-ink-soft">
                                  &ldquo;{item.exactQuote}&rdquo;
                                </span>
                              )}
                            </span>

                            <ChevronDown
                              size={16}
                              className={`shrink-0 text-ink-soft transition-transform duration-200 ${
                                isExpanded ? "rotate-180 text-green" : ""
                              }`}
                              aria-hidden="true"
                            />
                          </button>

                          <div
                            className="shrink-0"
                            onClick={(e) => e.stopPropagation()}
                            onKeyDown={(e) => e.stopPropagation()}
                          >
                            <label
                              className="sr-only"
                              htmlFor={`status-${item.id}`}
                            >
                              Override status for {item.title}
                            </label>
                            <select
                              id={`status-${item.id}`}
                              value={item.status}
                              onChange={(e) =>
                                onUpdateStatus(
                                  item.id,
                                  e.target.value as ItemStatus
                                )
                              }
                              className="min-h-[34px] rounded-control border border-line bg-canvas px-2.5 py-1 text-xs font-semibold text-ink transition-colors hover:bg-mint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green"
                            >
                              <option value="CONFIRMED">Confirmed</option>
                              <option value="UNCLEAR">Unclear</option>
                              <option value="MISSING">Missing</option>
                            </select>
                          </div>
                        </div>

                        {/* Expanded detail drawer */}
                        {isExpanded && (
                          <div className="wma-view-in border-t border-line/60 bg-canvas/55 px-5 pb-4 pt-3.5 sm:px-6">
                            <p className="text-xs font-medium text-ink-soft">
                              {CATEGORY_LABELS[item.category]} ·{" "}
                              {VERIFICATION_LABEL[item.verification]}
                              {item.userEdited ? " (edited)" : ""}
                            </p>
                            <p className="mt-1.5 text-sm leading-6 text-ink">
                              {item.detail}
                            </p>
                            {item.exactQuote ? (
                              <blockquote
                                className={`mt-3 border-l-2 bg-white px-4 py-2.5 font-quote text-sm leading-relaxed text-ink break-words ${statusMeta.quoteBorderClass}`}
                              >
                                &ldquo;{item.exactQuote}&rdquo;
                              </blockquote>
                            ) : (
                              <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-ink-soft">
                                <HelpCircle
                                  className="h-3.5 w-3.5 shrink-0"
                                  aria-hidden="true"
                                />
                                Not stated in request — shown as To be confirmed
                              </p>
                            )}
                            {item.exactQuote && (
                              <div className="mt-3">
                                <button
                                  type="button"
                                  onClick={() => onSelectItem(item.id)}
                                  className="inline-flex min-h-[36px] items-center rounded-control bg-mint px-3.5 text-xs font-semibold text-ink transition-colors hover:bg-leaf"
                                >
                                  Show in message
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })
        )}
      </div>

      {/* Collapsible Out-of-Scope Exclusions */}
      <section
        aria-label="Suggested out-of-scope exclusions"
        className="border-t border-line bg-canvas"
      >
        <button
          type="button"
          aria-expanded={showExclusions}
          onClick={() => setShowExclusions((v) => !v)}
          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-mint/50 sm:px-6"
        >
          <span className="flex items-center gap-2 text-sm font-bold text-ink">
            <Ban className="h-4 w-4 shrink-0 text-ink-soft" aria-hidden="true" />
            Suggested out-of-scope exclusions
            <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold tabular-nums text-ink-soft">
              {exclusions.length}
            </span>
          </span>
          <ChevronDown
            size={16}
            className={`shrink-0 text-ink-soft transition-transform duration-200 ${
              showExclusions ? "rotate-180 text-green" : ""
            }`}
            aria-hidden="true"
          />
        </button>

        {showExclusions && (
          <div className="wma-view-in border-t border-line px-5 pb-6 pt-4 sm:px-6">
            <p className="text-xs leading-5 text-ink-soft">
              Confirm what is not included unless quoted separately.
            </p>
            {exclusions.length > 0 ? (
              <ul className="mt-3 divide-y divide-line">
                {exclusions.map((exclusion, index) => (
                  <li
                    key={`${index}-${exclusion.slice(0, 24)}`}
                    className="flex items-start justify-between gap-3 py-2.5 text-sm text-ink"
                  >
                    <span className="min-w-0 break-words leading-6">
                      {exclusion}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveExclusion(index)}
                      aria-label={`Remove exclusion: ${exclusion}`}
                      className="shrink-0 rounded-full p-1.5 text-ink-soft transition-colors hover:bg-coral hover:text-ink"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-ink-soft">
                No exclusions listed yet. Add common boundaries like
                copywriting, hosting, or extra revisions.
              </p>
            )}
            <form
              onSubmit={handleExclusionSubmit}
              className="mt-4 flex flex-col gap-2 sm:flex-row"
            >
              <div className="min-w-0 flex-1">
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
                  className="w-full rounded-control border border-line bg-white px-4 py-2.5 text-sm text-ink placeholder:text-ink-soft transition-colors focus:border-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green"
                />
                {exclusionError && (
                  <p role="alert" className="mt-1.5 px-2 text-xs font-medium text-ink">
                    {exclusionError}
                  </p>
                )}
              </div>
              <button
                type="submit"
                className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-control bg-green px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-green-hover"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add
              </button>
            </form>
          </div>
        )}
      </section>
    </div>
  );
}
