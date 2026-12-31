"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  Ban,
  Check,
  CheckCircle2,
  CircleAlert,
  ClipboardCheck,
  Copy,
  MessageSquareQuote,
  Plus,
  Printer,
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
  {
    label: string;
    icon: typeof CheckCircle2;
    badgeClass: string;
  }
> = {
  CONFIRMED: {
    label: "Confirmed",
    icon: CheckCircle2,
    badgeClass: "bg-emerald-50 text-emerald-600 border-emerald-200",
  },
  TBC: {
    label: "To be confirmed",
    icon: CircleAlert,
    badgeClass: "bg-red-50 text-red-600 border-red-200",
  },
  USER_RESOLVED: {
    label: "User-Resolved",
    icon: UserCheck,
    badgeClass: "bg-blue-50 text-blue-600 border-blue-200",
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
  const briefTimerRef = useRef<number | null>(null);
  const checklistTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (briefTimerRef.current !== null) window.clearTimeout(briefTimerRef.current);
      if (checklistTimerRef.current !== null) {
        window.clearTimeout(checklistTimerRef.current);
      }
    };
  }, []);

  const handleAddDeliverable = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newDeliverable.trim();
    if (!trimmed) {
      setDeliverableError("Enter a deliverable name before adding.");
      return;
    }
    const isDuplicate = deliverables.some(
      (item) => item.text.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (isDuplicate) {
      setDeliverableError("That deliverable is already on the checklist.");
      return;
    }
    setDeliverableError(null);
    onAddDeliverable(trimmed);
    setNewDeliverable("");
  };

  const handleCopyBrief = () => {
    onCopyBrief();
    setCopiedBrief(true);
    if (briefTimerRef.current !== null) window.clearTimeout(briefTimerRef.current);
    briefTimerRef.current = window.setTimeout(() => setCopiedBrief(false), 1800);
  };

  const handleCopyChecklist = () => {
    onCopyChecklist();
    setCopiedChecklist(true);
    if (checklistTimerRef.current !== null) {
      window.clearTimeout(checklistTimerRef.current);
    }
    checklistTimerRef.current = window.setTimeout(
      () => setCopiedChecklist(false),
      1800
    );
  };

  const checkedCount = deliverables.filter((d) => d.checked).length;

  return (
    <div className="space-y-5">
      {/* Editable Brief Fields */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">
              Editable Brief
            </h2>
            <p className="text-sm text-slate-600">
              Unstated items stay marked as To be confirmed until resolved.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onPrintBrief && (
              <button
                type="button"
                onClick={onPrintBrief}
                className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <Printer className="h-4 w-4 text-slate-600" aria-hidden="true" />
                Print / Save PDF
              </button>
            )}
            <button
              type="button"
              onClick={handleCopyBrief}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              {copiedBrief ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Copied Markdown
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Copy Brief (Markdown)
                </>
              )}
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-200">
          {briefFields.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No brief fields available yet.
            </p>
          ) : (
            briefFields.map((field) => {
              const meta = SOURCE_META[field.source];
              const StatusIcon = meta.icon;
              const isTbc = field.source === "TBC";
              const resolvable = canMarkResolved(field.value);

              return (
                <div key={field.id} className="px-5 py-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor={`brief-field-${field.id}`}
                      className="min-w-0 break-words text-sm font-medium text-slate-900"
                    >
                      {field.label}
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${meta.badgeClass}`}
                      >
                        <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        {meta.label}
                      </span>
                      {isTbc && (
                        <button
                          type="button"
                          disabled={!resolvable}
                          title={
                            resolvable
                              ? "Mark this field as user-resolved"
                              : 'Replace "To be confirmed" with a real value first'
                          }
                          onClick={() => onMarkFieldResolved(field.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                          <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Mark Resolved
                        </button>
                      )}
                    </div>
                  </div>
                  <textarea
                    id={`brief-field-${field.id}`}
                    rows={2}
                    value={field.value}
                    onChange={(event) =>
                      onUpdateField(field.id, event.target.value)
                    }
                    placeholder="To be confirmed"
                    className="w-full resize-y rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-500 focus:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  />
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Deliverables Checklist */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">
              Deliverables Checklist
            </h2>
            <p className="text-sm text-slate-600">
              {checkedCount} of {deliverables.length} included in scope
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyChecklist}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            {copiedChecklist ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Copied Checklist
              </>
            ) : (
              <>
                <ClipboardCheck className="h-4 w-4 text-slate-600" aria-hidden="true" />
                Copy Checklist
              </>
            )}
          </button>
        </div>

        <ul className="divide-y divide-slate-200">
          {deliverables.length === 0 ? (
            <li className="px-5 py-4 text-sm text-slate-500">
              No deliverables yet. Add one below.
            </li>
          ) : (
            deliverables.map((item) => {
              const meta = SOURCE_META[item.source];
              const StatusIcon = meta.icon;

              return (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={() => onToggleDeliverable(item.id)}
                      className="h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    />
                    <span
                      className={`min-w-0 break-words text-sm ${
                        item.checked
                          ? "font-medium text-slate-900"
                          : "text-slate-600"
                      }`}
                    >
                      {item.text}
                    </span>
                  </label>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${meta.badgeClass}`}
                    >
                      <StatusIcon className="h-3 w-3" aria-hidden="true" />
                      {meta.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveDeliverable(item.id)}
                      aria-label={`Remove deliverable: ${item.text}`}
                      className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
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
          className="space-y-2 border-t border-slate-200 px-5 py-3"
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
              className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-500 focus:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            />
            <button
              type="submit"
              disabled={!newDeliverable.trim()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add
            </button>
          </div>
          {deliverableError && (
            <p className="text-xs text-red-600" role="alert">
              {deliverableError}
            </p>
          )}
        </form>
      </section>

      {/* Suggested Out-of-Scope Exclusions (read-only summary) */}
      <section className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <div className="mb-1 flex items-center gap-2">
          <Ban className="h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-slate-900">
            Suggested Out-of-Scope Exclusions (to confirm)
          </h3>
        </div>
        <p className="mb-3 text-xs text-slate-500">
          Suggestions to confirm with the client — not yet agreed scope.
        </p>
        {exclusions.length === 0 ? (
          <p className="text-sm text-slate-500">
            No exclusions listed. Add exclusions in the Audit Review tab.
          </p>
        ) : (
          <ul className="space-y-1.5 text-sm text-slate-700">
            {exclusions.map((item, index) => (
              <li key={`${item}-${index}`} className="flex items-start gap-2">
                <span className="mt-0.5 text-slate-400" aria-hidden="true">
                  -
                </span>
                <span className="min-w-0 break-words">{item}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Client Clarification Log (read-only summary) */}
      {clarifications.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3.5">
            <MessageSquareQuote
              className="h-4 w-4 shrink-0 text-teal-600"
              aria-hidden="true"
            />
            <h3 className="text-sm font-semibold text-slate-900">
              Client Clarification Log ({clarifications.length})
            </h3>
          </div>
          <ul className="divide-y divide-slate-200">
            {clarifications.map((entry) => (
              <li
                key={entry.id}
                className="space-y-1.5 px-5 py-3.5 text-sm break-words"
              >
                <p className="font-medium text-slate-900">
                  {entry.appliedSummary}
                </p>
                <p className="text-slate-600">Reply: {entry.replyText}</p>
                {entry.verifiedQuoteInReply ? (
                  <p className="border-l-2 border-teal-600 bg-slate-50 px-3 py-1 text-slate-700">
                    Verified quote: &ldquo;{entry.verifiedQuoteInReply}&rdquo;
                  </p>
                ) : (
                  <p className="text-xs text-amber-600">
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
