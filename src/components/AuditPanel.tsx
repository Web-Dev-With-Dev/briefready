"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { AlertTriangle, Ban, CheckCircle2, CircleAlert, HelpCircle, Plus, X } from "lucide-react";
import type { ItemCategory, ItemStatus, RequirementItem, VerificationState } from "@/types/brief";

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

const STATUS_META: Record<ItemStatus, { label: string; icon: typeof CheckCircle2; pillClass: string; quoteBorderClass: string }> = {
  CONFIRMED: { label: "Confirmed", icon: CheckCircle2, pillClass: "bg-[#E6F4EA] text-[#146C2E]", quoteBorderClass: "border-[#146C2E]/60" },
  UNCLEAR: { label: "Unclear", icon: AlertTriangle, pillClass: "bg-[#FEF7E0] text-[#B06000]", quoteBorderClass: "border-[#B06000]/70" },
  MISSING: { label: "Missing", icon: CircleAlert, pillClass: "bg-[#FCE8E6] text-[#B3261E]", quoteBorderClass: "border-[#B3261E]/60" },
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
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "UNCLEAR", label: "Unclear" },
  { key: "MISSING", label: "Missing" },
];

export default function AuditPanel({ items, activeItemId, onSelectItem, onUpdateStatus, exclusions, onAddExclusion, onRemoveExclusion }: AuditPanelProps) {
  const [filter, setFilter] = useState<FilterKey>("ALL");
  const [newExclusion, setNewExclusion] = useState("");
  const [exclusionError, setExclusionError] = useState<string | null>(null);
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (!activeItemId) return;
    rowRefs.current[activeItemId]?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [activeItemId, filter]);

  const counts = useMemo(() => ({
    ALL: items.length,
    CONFIRMED: items.filter((i) => i.status === "CONFIRMED").length,
    UNCLEAR: items.filter((i) => i.status === "UNCLEAR").length,
    MISSING: items.filter((i) => i.status === "MISSING").length,
  }), [items]);

  const filteredItems = useMemo(() => (filter === "ALL" ? items : items.filter((item) => item.status === filter)), [items, filter]);

  const handleExclusionSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newExclusion.trim();
    if (!trimmed) { setExclusionError("Enter an exclusion before adding."); return; }
    if (exclusions.some((entry) => entry.trim().toLowerCase() === trimmed.toLowerCase())) {
      setExclusionError("That exclusion is already listed.");
      return;
    }
    onAddExclusion(trimmed);
    setNewExclusion("");
    setExclusionError(null);
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-[#E1E3E1] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E1E3E1] px-6 py-4">
        <div role="tablist" aria-label="Filter requirement items" className="flex flex-wrap items-center gap-1.5">
          {FILTER_TABS.map((tab) => {
            const isActive = filter === tab.key;
            return (
              <button key={tab.key} type="button" role="tab" aria-selected={isActive} onClick={() => setFilter(tab.key)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${isActive ? "bg-[#E8F0FE] text-[#0B57D0]" : "text-[#444746] hover:bg-[#F0F4F9] hover:text-[#1F1F1F]"}`}>
                <span>{tab.label}</span>
                <span className="tabular-nums opacity-75">{counts[tab.key]}</span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-[#5F6368]">Select a row to highlight in source</p>
      </div>

      <div role="tabpanel" aria-label={`${filter.toLowerCase()} requirement items`} className="divide-y divide-[#E1E3E1]">
        {filteredItems.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#1F1F1F]">No items in this filter</p>
            <p className="mt-1 text-xs text-[#5F6368]">Switch tabs above to inspect the rest of the audit.</p>
          </div>
        ) : filteredItems.map((item) => {
          const statusMeta = STATUS_META[item.status];
          const StatusIcon = statusMeta.icon;
          const isSelected = activeItemId === item.id;
          return (
            <div key={`${filter}-${item.id}`} ref={(el) => { rowRefs.current[item.id] = el; }} role="button" tabIndex={0} aria-pressed={isSelected}
              onClick={() => onSelectItem(item.id)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelectItem(item.id); } }}
              className={`cursor-pointer px-6 py-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0B57D0] ${isSelected ? "bg-[#E8F0FE]/45 shadow-[inset_3px_0_0_#0B57D0]" : "bg-white hover:bg-[#F8FAFD]"}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${statusMeta.pillClass}`}>
                    <StatusIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {statusMeta.label}
                  </span>
                  <span className="text-xs text-[#5F6368]">{CATEGORY_LABELS[item.category]} / {VERIFICATION_LABEL[item.verification]}{item.userEdited ? " (edited)" : ""}</span>
                </div>
                <div className="shrink-0" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                  <label className="sr-only" htmlFor={`status-${item.id}`}>Override status for {item.title}</label>
                  <select id={`status-${item.id}`} value={item.status} onChange={(e) => onUpdateStatus(item.id, e.target.value as ItemStatus)}
                    className="rounded-full border border-[#E1E3E1] bg-[#F8FAFD] px-3 py-1 text-xs font-medium text-[#444746] transition-colors hover:bg-[#F0F4F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B57D0]">
                    <option value="CONFIRMED">Confirmed</option>
                    <option value="UNCLEAR">Unclear</option>
                    <option value="MISSING">Missing</option>
                  </select>
                </div>
              </div>
              <h3 className="mt-3 text-[15px] font-semibold leading-snug text-[#1F1F1F]">{item.title}</h3>
              <p className="mt-1 text-sm leading-6 text-[#444746]">{item.detail}</p>
              {item.exactQuote ? (
                <blockquote className={`mt-3 border-l-2 bg-[#F0F4F9] px-3.5 py-2 text-xs leading-relaxed text-[#1F1F1F] break-words ${statusMeta.quoteBorderClass}`}>&ldquo;{item.exactQuote}&rdquo;</blockquote>
              ) : (
                <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-[#5F6368]"><HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />Not stated in request — shown as To be confirmed</p>
              )}
            </div>
          );
        })}
      </div>

      <section aria-label="Suggested out-of-scope exclusions" className="border-t border-[#E1E3E1] bg-[#F8FAFD] px-6 py-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-center gap-2">
            <Ban className="h-4 w-4 shrink-0 text-[#444746]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[#1F1F1F]">Suggested out-of-scope exclusions</h3>
          </div>
          <span className="text-xs tabular-nums text-[#5F6368]">{exclusions.length} {exclusions.length === 1 ? "item" : "items"}</span>
        </div>
        <p className="mt-1 text-xs leading-5 text-[#5F6368]">Confirm what is not included unless quoted separately.</p>
        {exclusions.length > 0 ? (
          <ul className="mt-4 divide-y divide-[#E1E3E1]">
            {exclusions.map((exclusion, index) => (
              <li key={`${index}-${exclusion.slice(0, 24)}`} className="flex items-start justify-between gap-3 py-2.5 text-sm text-[#1F1F1F]">
                <span className="min-w-0 break-words leading-6">{exclusion}</span>
                <button type="button" onClick={() => onRemoveExclusion(index)} aria-label={`Remove exclusion: ${exclusion}`} className="shrink-0 rounded-full p-1.5 text-[#5F6368] transition-colors hover:bg-[#FCE8E6] hover:text-[#B3261E]"><X className="h-3.5 w-3.5" aria-hidden="true" /></button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-xs text-[#5F6368]">No exclusions listed yet. Add common boundaries like copywriting, hosting, or extra revisions.</p>
        )}
        <form onSubmit={handleExclusionSubmit} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <div className="min-w-0 flex-1">
            <label htmlFor="add-exclusion-input" className="sr-only">Add an out-of-scope exclusion</label>
            <input id="add-exclusion-input" type="text" value={newExclusion} onChange={(e) => { setNewExclusion(e.target.value); if (exclusionError) setExclusionError(null); }}
              placeholder="Add an exclusion (e.g., Paid stock font licenses)" className="w-full rounded-full border border-[#E1E3E1] bg-white px-4 py-2 text-sm text-[#1F1F1F] placeholder:text-[#5F6368] transition-colors focus:border-[#0B57D0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B57D0]" />
            {exclusionError && <p role="alert" className="mt-1.5 px-2 text-xs text-[#B3261E]">{exclusionError}</p>}
          </div>
          <button type="submit" className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#0B57D0] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0842A0]"><Plus className="h-4 w-4" aria-hidden="true" />Add</button>
        </form>
      </section>
    </div>
  );
}
