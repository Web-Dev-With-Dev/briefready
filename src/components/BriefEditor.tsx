"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  Ban,
  Check,
  CircleDashed,
  ClipboardCheck,
  Copy,
  MessageSquareQuote,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
  UserCheck,
} from "lucide-react";
import type {
  BriefField,
  ClarificationEntry,
  DeliverableItem,
} from "@/types/brief";

export interface BriefEditorProps {
  briefFields: BriefField[];
  deliverables: DeliverableItem[];
  exclusions: string[];
  clarifications: ClarificationEntry[];
  onUpdateField: (fieldId: string, value: string) => void;
  onMarkFieldResolved: (fieldId: string) => void;
  onToggleDeliverable: (id: string) => void;
  onAddDeliverable: (text: string) => void;
  onRemoveDeliverable: (id: string) => void;
  onCopyBrief: () => void;
  onCopyChecklist: () => void;
  onPrintBrief?: () => void;
}

const SOURCE_META: Record<
  BriefField["source"],
  { label: string; icon: typeof Check; pillClass: string }
> = {
  CONFIRMED: {
    label: "Confirmed",
    icon: Check,
    pillClass: "bg-leaf text-ink",
  },
  TBC: {
    label: "To be confirmed",
    icon: CircleDashed,
    pillClass: "bg-coral text-ink",
  },
  USER_RESOLVED: {
    label: "User-Resolved",
    icon: UserCheck,
    pillClass: "bg-mint text-ink",
  },
};

function canMarkResolved(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.toLowerCase() !== "to be confirmed";
}

export default function BriefEditor({
  briefFields,
  deliverables,
  exclusions,
  clarifications,
  onUpdateField,
  onMarkFieldResolved,
  onToggleDeliverable,
  onAddDeliverable,
  onRemoveDeliverable,
  onCopyBrief,
  onCopyChecklist,
  onPrintBrief,
}: BriefEditorProps) {
  const [newDeliverable, setNewDeliverable] = useState("");
  const [deliverableError, setDeliverableError] = useState<string | null>(null);
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [copiedChecklist, setCopiedChecklist] = useState(false);
  const [lastRemoved, setLastRemoved] = useState<string | null>(null);
  const briefTimerRef = useRef<number | null>(null);
  const checklistTimerRef = useRef<number | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (briefTimerRef.current !== null) window.clearTimeout(briefTimerRef.current);
      if (checklistTimerRef.current !== null)
        window.clearTimeout(checklistTimerRef.current);
      if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
    },
    []
  );

  const handleAddDeliverable = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newDeliverable.trim();
    if (!trimmed) {
      setDeliverableError("Enter a deliverable name before adding.");
      return;
    }
    if (
      deliverables.some(
        (item) => item.text.trim().toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setDeliverableError("That deliverable is already on the checklist.");
      return;
    }
    setDeliverableError(null);
    onAddDeliverable(trimmed);
    setNewDeliverable("");
  };

  const handleRemoveWithUndo = (item: DeliverableItem) => {
    onRemoveDeliverable(item.id);
    setLastRemoved(item.text);
    if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
    undoTimerRef.current = window.setTimeout(() => setLastRemoved(null), 5000);
  };

  const handleUndo = () => {
    if (!lastRemoved) return;
    onAddDeliverable(lastRemoved);
    setLastRemoved(null);
    if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
  };

  const handleCopyBrief = () => {
    onCopyBrief();
    setCopiedBrief(true);
    if (briefTimerRef.current !== null) window.clearTimeout(briefTimerRef.current);
    briefTimerRef.current = window.setTimeout(() => setCopiedBrief(false), 2000);
  };

  const handleCopyChecklist = () => {
    onCopyChecklist();
    setCopiedChecklist(true);
    if (checklistTimerRef.current !== null)
      window.clearTimeout(checklistTimerRef.current);
    checklistTimerRef.current = window.setTimeout(
      () => setCopiedChecklist(false),
      2000
    );
  };

  const checkedCount = deliverables.filter((d) => d.checked).length;

  return (
    <div className="space-y-6">
      {/* Unified White Document Sheet */}
      <section className="overflow-hidden rounded-panel bg-white shadow-soft">
        {/* Sticky Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-white px-5 py-4 sm:px-7">
          <div className="min-w-0">
            <h2 className="text-base font-bold tracking-[-0.01em] text-ink">
              Editable brief
            </h2>
            <p className="mt-0.5 text-xs text-ink-soft">
              Click any line to edit. Unstated items stay dashed until resolved.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onPrintBrief && (
              <button
                type="button"
                onClick={onPrintBrief}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-2 rounded-control bg-mint px-4 text-xs font-semibold text-ink transition-colors hover:bg-leaf"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                Print / Save PDF
              </button>
            )}
            <button
              type="button"
              onClick={handleCopyBrief}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-2 rounded-control bg-green px-4 text-xs font-semibold text-white transition-colors hover:bg-green-hover"
            >
              {copiedBrief ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy brief
                </>
              )}
            </button>
          </div>
        </div>

        {/* Compact Document Sections */}
        <div className="divide-y divide-line">
          {briefFields.length === 0 ? (
            <p className="px-6 py-8 text-sm text-ink-soft">
              No brief fields available yet.
            </p>
          ) : (
            briefFields.map((field) => {
              const meta = SOURCE_META[field.source];
              const StatusIcon = meta.icon;
              const isTbc = field.source === "TBC";
              const resolvable = canMarkResolved(field.value);
              const isBlankTbc = isTbc && !resolvable;

              return (
                <div
                  key={field.id}
                  className="grid gap-2 px-5 py-4 sm:grid-cols-[190px_minmax(0,1fr)] sm:items-start sm:gap-5 sm:px-7"
                >
                  <div className="flex flex-col gap-1.5 pt-1">
                    <label
                      htmlFor={`brief-field-${field.id}`}
                      className="text-sm font-semibold text-ink"
                    >
                      {field.label}
                    </label>
                    <span
                      className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.pillClass}`}
                    >
                      <StatusIcon className="h-3 w-3" aria-hidden="true" />
                      {meta.label}
                    </span>
                  </div>

                  <div className="min-w-0 space-y-2">
                    <textarea
                      id={`brief-field-${field.id}`}
                      rows={
                        isBlankTbc
                          ? 1
                          : Math.min(
                              6,
                              Math.max(
                                1,
                                field.value
                                  .split("\n")
                                  .reduce(
                                    (sum, line) =>
                                      sum +
                                      Math.max(1, Math.ceil(line.length / 56)),
                                    0
                                  )
                              )
                            )
                      }
                      value={field.value}
                      onChange={(event) =>
                        onUpdateField(field.id, event.target.value)
                      }
                      placeholder="To be confirmed. Add answer."
                      className={`no-scrollbar w-full resize-none rounded-control px-3.5 py-2 text-sm leading-6 text-ink transition-colors focus:border-green focus:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green ${
                        isBlankTbc
                          ? "border border-dashed border-ink/40 bg-coral/25 placeholder:text-ink-soft hover:bg-coral/40"
                          : "border border-transparent bg-canvas/60 hover:border-line hover:bg-canvas"
                      }`}
                    />
                    {isTbc && (
                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          disabled={!resolvable}
                          onClick={() => onMarkFieldResolved(field.id)}
                          className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-control px-3 text-xs font-semibold transition-colors ${
                            resolvable
                              ? "bg-green text-white hover:bg-green-hover"
                              : "bg-mint text-ink-soft opacity-80"
                          }`}
                        >
                          <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Mark Resolved
                        </button>
                        {!resolvable && (
                          <span className="text-xs text-ink-soft">
                            Replace &ldquo;To be confirmed&rdquo; with an answer
                            first.
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Deliverables Checklist with Undo */}
      <section className="overflow-hidden rounded-panel bg-white shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-7">
          <div className="min-w-0">
            <h2 className="text-base font-bold tracking-[-0.01em] text-ink">
              Deliverables checklist
            </h2>
            <p className="mt-0.5 text-xs tabular-nums text-ink-soft">
              {checkedCount} of {deliverables.length} included in scope
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyChecklist}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-2 rounded-control bg-mint px-4 text-xs font-semibold text-ink transition-colors hover:bg-leaf"
          >
            {copiedChecklist ? (
              <>
                <Check className="h-3.5 w-3.5 text-green" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Copy checklist
              </>
            )}
          </button>
        </div>

        {lastRemoved && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 bg-mint px-5 py-2.5 text-xs font-medium text-ink sm:px-7"
          >
            <span>Removed &ldquo;{lastRemoved}&rdquo;.</span>
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex items-center gap-1 rounded-control bg-white px-3 py-1 font-semibold text-green shadow-soft hover:bg-leaf hover:text-ink"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Undo
            </button>
          </div>
        )}

        <ul className="divide-y divide-line">
          {deliverables.length === 0 ? (
            <li className="px-6 py-6 text-sm text-ink-soft">
              No deliverables yet. Add one below.
            </li>
          ) : (
            deliverables.map((item) => {
              const meta = SOURCE_META[item.source];
              return (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-canvas sm:px-7"
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={() => onToggleDeliverable(item.id)}
                      className="h-4 w-4 shrink-0 rounded border-line text-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green"
                    />
                    <span
                      className={`min-w-0 break-words text-sm ${
                        item.checked
                          ? "font-semibold text-ink"
                          : "text-ink-soft"
                      }`}
                    >
                      {item.text}
                    </span>
                  </label>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.pillClass}`}
                    >
                      {meta.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveWithUndo(item)}
                      aria-label={`Remove deliverable: ${item.text}`}
                      className="rounded-full p-1.5 text-ink-soft transition-colors hover:bg-coral hover:text-ink"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })
          )}
        </ul>

        <form
          onSubmit={handleAddDeliverable}
          className="space-y-2 border-t border-line bg-canvas px-5 py-4 sm:px-7"
        >
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={newDeliverable}
              onChange={(event) => {
                setNewDeliverable(event.target.value);
                if (deliverableError) setDeliverableError(null);
              }}
              placeholder="Add a deliverable item..."
              aria-label="New deliverable item"
              aria-invalid={Boolean(deliverableError)}
              className="min-w-0 flex-1 rounded-control border border-line bg-white px-4 py-2.5 text-sm text-ink placeholder:text-ink-soft transition-colors focus:border-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green"
            />
            <button
              type="submit"
              disabled={!newDeliverable.trim()}
              className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-control bg-green px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-green-hover disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add
            </button>
          </div>
          {deliverableError && (
            <p className="px-2 text-xs font-medium text-ink" role="alert">
              {deliverableError}
            </p>
          )}
        </form>
      </section>

      {/* Exclusions summary */}
      <section className="rounded-panel bg-mint px-5 py-5 sm:px-7">
        <div className="mb-1 flex items-center gap-2">
          <Ban className="h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
          <h3 className="text-sm font-bold text-ink">
            Suggested out-of-scope exclusions
          </h3>
        </div>
        <p className="mb-3 text-xs text-ink-soft">
          Suggestions to confirm with the client — not yet agreed scope.
        </p>
        {exclusions.length === 0 ? (
          <p className="text-sm text-ink-soft">
            No exclusions listed. Add them in the Audit Review tab.
          </p>
        ) : (
          <ul className="space-y-1.5 text-sm text-ink">
            {exclusions.map((item, index) => (
              <li key={`${item}-${index}`} className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-green" />
                <span className="min-w-0 break-words leading-6">{item}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Clarification Log */}
      {clarifications.length > 0 && (
        <section className="overflow-hidden rounded-panel bg-white shadow-soft">
          <div className="flex items-center gap-2 border-b border-line px-5 py-4 sm:px-7">
            <MessageSquareQuote
              className="h-4 w-4 shrink-0 text-green"
              aria-hidden="true"
            />
            <h3 className="text-sm font-bold text-ink">
              Client clarification log ({clarifications.length})
            </h3>
          </div>
          <ul className="divide-y divide-line">
            {clarifications.map((entry) => (
              <li
                key={entry.id}
                className="space-y-1.5 px-5 py-4 text-sm break-words sm:px-7"
              >
                <p className="font-semibold text-ink">{entry.appliedSummary}</p>
                <p className="text-ink-soft">Reply: {entry.replyText}</p>
                {entry.verifiedQuoteInReply ? (
                  <p className="border-l-2 border-green bg-canvas px-3 py-1.5 font-quote text-xs text-ink">
                    Verified quote: &ldquo;{entry.verifiedQuoteInReply}&rdquo;
                  </p>
                ) : (
                  <p className="text-xs font-medium text-ink">
                    No verbatim quote verified in reply — review manually.
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
