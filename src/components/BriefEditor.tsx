"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Ban, Check, CheckCircle2, CircleAlert, ClipboardCheck, Copy, MessageSquareQuote, Plus, Printer, Trash2, UserCheck } from "lucide-react";
import type { BriefField, ClarificationEntry, DeliverableItem } from "@/types/brief";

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

const SOURCE_META: Record<BriefField["source"], { label: string; icon: typeof CheckCircle2; pillClass: string }> = {
  CONFIRMED: { label: "Confirmed", icon: CheckCircle2, pillClass: "bg-[#E6F4EA] text-[#146C2E]" },
  TBC: { label: "To be confirmed", icon: CircleAlert, pillClass: "bg-[#FCE8E6] text-[#B3261E]" },
  USER_RESOLVED: { label: "User-resolved", icon: UserCheck, pillClass: "bg-[#E8F0FE] text-[#0B57D0]" },
};

function canMarkResolved(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.toLowerCase() !== "to be confirmed";
}

export default function BriefEditor({ briefFields, deliverables, exclusions, clarifications, onUpdateField, onMarkFieldResolved, onToggleDeliverable, onAddDeliverable, onRemoveDeliverable, onCopyBrief, onCopyChecklist, onPrintBrief }: BriefEditorProps) {
  const [newDeliverable, setNewDeliverable] = useState("");
  const [deliverableError, setDeliverableError] = useState<string | null>(null);
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [copiedChecklist, setCopiedChecklist] = useState(false);
  const briefTimerRef = useRef<number | null>(null);
  const checklistTimerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (briefTimerRef.current !== null) window.clearTimeout(briefTimerRef.current);
    if (checklistTimerRef.current !== null) window.clearTimeout(checklistTimerRef.current);
  }, []);

  const handleAddDeliverable = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newDeliverable.trim();
    if (!trimmed) { setDeliverableError("Enter a deliverable name before adding."); return; }
    if (deliverables.some((item) => item.text.trim().toLowerCase() === trimmed.toLowerCase())) {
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
    if (checklistTimerRef.current !== null) window.clearTimeout(checklistTimerRef.current);
    checklistTimerRef.current = window.setTimeout(() => setCopiedChecklist(false), 1800);
  };

  const checkedCount = deliverables.filter((d) => d.checked).length;

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-3xl border border-[#E1E3E1] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E1E3E1] px-6 py-5">
          <div className="min-w-0">
            <h2 className="text-base font-semibold tracking-[-0.01em] text-[#1F1F1F]">Editable brief</h2>
            <p className="mt-0.5 text-sm text-[#5F6368]">Unstated fields stay To be confirmed until resolved.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onPrintBrief && (
              <button type="button" onClick={onPrintBrief} className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#E1E3E1] bg-white px-4 py-2 text-xs font-medium text-[#444746] transition-colors hover:bg-[#F0F4F9] hover:text-[#1F1F1F]">
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />Print / Save PDF
              </button>
            )}
            <button type="button" onClick={handleCopyBrief} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#0B57D0] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0842A0]">
              {copiedBrief ? <><Check className="h-3.5 w-3.5" aria-hidden="true" />Copied Markdown</> : <><Copy className="h-3.5 w-3.5" aria-hidden="true" />Copy brief</>}
            </button>
          </div>
        </div>
        <div className="divide-y divide-[#E1E3E1]">
          {briefFields.length === 0 ? <p className="px-6 py-8 text-sm text-[#5F6368]">No brief fields available yet.</p> : briefFields.map((field) => {
            const meta = SOURCE_META[field.source];
            const StatusIcon = meta.icon;
            const isTbc = field.source === "TBC";
            const resolvable = canMarkResolved(field.value);
            return (
              <div key={field.id} className="px-6 py-5">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor={`brief-field-${field.id}`} className="min-w-0 break-words text-sm font-medium text-[#1F1F1F]">{field.label}</label>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.pillClass}`}><StatusIcon className="h-3 w-3" aria-hidden="true" />{meta.label}</span>
                    {isTbc && (
                      <button type="button" disabled={!resolvable} title={resolvable ? "Mark this field as user-resolved" : 'Replace "To be confirmed" with a real value first'} onClick={() => onMarkFieldResolved(field.id)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#E8F0FE] px-3 py-0.5 text-xs font-medium text-[#0B57D0] transition-colors hover:bg-[#D3E3FD] disabled:cursor-not-allowed disabled:opacity-45">
                        <UserCheck className="h-3 w-3" aria-hidden="true" />Mark resolved
                      </button>
                    )}
                  </div>
                </div>
                <textarea id={`brief-field-${field.id}`} rows={2} value={field.value} onChange={(event) => onUpdateField(field.id, event.target.value)} placeholder="To be confirmed"
                  className="w-full resize-y rounded-xl border border-transparent bg-[#F0F4F9] px-4 py-2.5 text-sm leading-6 text-[#1F1F1F] placeholder:text-[#5F6368] transition-colors focus:border-[#0B57D0] focus:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B57D0]" />
              </div>
            );
          })}
        </div>
      </section>

      <section className="overflow-hidden rounded-3xl border border-[#E1E3E1] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E1E3E1] px-6 py-5">
          <div className="min-w-0">
            <h2 className="text-base font-semibold tracking-[-0.01em] text-[#1F1F1F]">Deliverables checklist</h2>
            <p className="mt-0.5 text-sm tabular-nums text-[#5F6368]">{checkedCount} of {deliverables.length} included in scope</p>
          </div>
          <button type="button" onClick={handleCopyChecklist} className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#E1E3E1] bg-white px-4 py-2 text-xs font-medium text-[#444746] transition-colors hover:bg-[#F0F4F9] hover:text-[#1F1F1F]">
            {copiedChecklist ? <><Check className="h-3.5 w-3.5 text-[#146C2E]" aria-hidden="true" />Copied</> : <><ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />Copy checklist</>}
          </button>
        </div>
        <ul className="divide-y divide-[#E1E3E1]">
          {deliverables.length === 0 ? <li className="px-6 py-6 text-sm text-[#5F6368]">No deliverables yet. Add one below.</li> : deliverables.map((item) => {
            const meta = SOURCE_META[item.source];
            return (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 transition-colors hover:bg-[#F8FAFD]">
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                  <input type="checkbox" checked={item.checked} onChange={() => onToggleDeliverable(item.id)} className="h-4 w-4 shrink-0 rounded border-[#C4C7C5] text-[#0B57D0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B57D0]" />
                  <span className={`min-w-0 break-words text-sm ${item.checked ? "font-medium text-[#1F1F1F]" : "text-[#444746]"}`}>{item.text}</span>
                </label>
                <div className="flex shrink-0 items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${meta.pillClass}`}>{meta.label}</span>
                  <button type="button" onClick={() => onRemoveDeliverable(item.id)} aria-label={`Remove deliverable: ${item.text}`} className="rounded-full p-1.5 text-[#5F6368] transition-colors hover:bg-[#FCE8E6] hover:text-[#B3261E]"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                </div>
              </li>
            );
          })}
        </ul>
        <form onSubmit={handleAddDeliverable} className="space-y-2 border-t border-[#E1E3E1] bg-[#F8FAFD] px-6 py-4">
          <div className="flex flex-wrap gap-2">
            <input type="text" value={newDeliverable} onChange={(event) => { setNewDeliverable(event.target.value); if (deliverableError) setDeliverableError(null); }}
              placeholder="Add a deliverable item..." aria-label="New deliverable item" aria-invalid={Boolean(deliverableError)}
              className="min-w-0 flex-1 rounded-full border border-[#E1E3E1] bg-white px-4 py-2 text-sm text-[#1F1F1F] placeholder:text-[#5F6368] transition-colors focus:border-[#0B57D0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B57D0]" />
            <button type="submit" disabled={!newDeliverable.trim()} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#1F1F1F] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#333333] disabled:cursor-not-allowed disabled:opacity-45"><Plus className="h-4 w-4" aria-hidden="true" />Add</button>
          </div>
          {deliverableError && <p className="px-2 text-xs text-[#B3261E]" role="alert">{deliverableError}</p>}
        </form>
      </section>

      <section className="rounded-3xl bg-[#F0F4F9] px-6 py-5">
        <div className="mb-1 flex items-center gap-2"><Ban className="h-4 w-4 shrink-0 text-[#444746]" aria-hidden="true" /><h3 className="text-sm font-semibold text-[#1F1F1F]">Suggested out-of-scope exclusions</h3></div>
        <p className="mb-3 text-xs text-[#5F6368]">Suggestions to confirm with the client — not yet agreed scope.</p>
        {exclusions.length === 0 ? <p className="text-sm text-[#5F6368]">No exclusions listed. Add them in the Audit Review tab.</p> : (
          <ul className="space-y-1.5 text-sm text-[#1F1F1F]">
            {exclusions.map((item, index) => (
              <li key={`${item}-${index}`} className="flex items-start gap-2.5"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#5F6368]" /><span className="min-w-0 break-words leading-6">{item}</span></li>
            ))}
          </ul>
        )}
      </section>

      {clarifications.length > 0 && (
        <section className="overflow-hidden rounded-3xl border border-[#E1E3E1] bg-white">
          <div className="flex items-center gap-2 border-b border-[#E1E3E1] px-6 py-4"><MessageSquareQuote className="h-4 w-4 shrink-0 text-[#0B57D0]" aria-hidden="true" /><h3 className="text-sm font-semibold text-[#1F1F1F]">Client clarification log ({clarifications.length})</h3></div>
          <ul className="divide-y divide-[#E1E3E1]">
            {clarifications.map((entry) => (
              <li key={entry.id} className="space-y-1.5 px-6 py-4 text-sm break-words">
                <p className="font-medium text-[#1F1F1F]">{entry.appliedSummary}</p>
                <p className="text-[#444746]">Reply: {entry.replyText}</p>
                {entry.verifiedQuoteInReply ? (
                  <p className="border-l-2 border-[#146C2E] bg-[#F0F4F9] px-3 py-1.5 text-xs text-[#1F1F1F]">Verified quote: &ldquo;{entry.verifiedQuoteInReply}&rdquo;</p>
                ) : (
                  <p className="text-xs text-[#B06000]">No verbatim quote verified in reply — review manually.</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
