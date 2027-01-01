"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, CircleAlert, Copy, Info, Mail, MessageCircle, MessageSquarePlus, Send, X } from "lucide-react";
import { formatClientQuestions } from "@/lib/exporter";
import type { ClarificationEntry, ClientQuestion, MessageTone, QuestionPriority } from "@/types/brief";

export interface QuestionComposerProps {
  questions: ClientQuestion[];
  clarifications: ClarificationEntry[];
  tone: MessageTone;
  onToneChange: (tone: MessageTone) => void;
  onToggleQuestion: (id: string) => void;
  onEditQuestion: (id: string, text: string) => void;
  onSubmitReply: (questionId: string, replyText: string) => Promise<void>;
  onCopyQuestions: () => void;
}

const MIN_REPLY_LENGTH = 3;
const MAX_REPLY_LENGTH = 2000;
const PRIORITY_ORDER: Record<QuestionPriority, number> = { BLOCKER: 0, HIGH: 1, MEDIUM: 2 };
const PRIORITY_META: Record<QuestionPriority, { label: string; icon: typeof CircleAlert; pillClass: string }> = {
  BLOCKER: { label: "Blocker", icon: CircleAlert, pillClass: "bg-[#FCE8E6] text-[#B3261E]" },
  HIGH: { label: "High", icon: AlertTriangle, pillClass: "bg-[#FEF7E0] text-[#B06000]" },
  MEDIUM: { label: "Medium", icon: Info, pillClass: "bg-[#E8F0FE] text-[#0B57D0]" },
};

export default function QuestionComposer({ questions, clarifications, tone, onToneChange, onToggleQuestion, onEditQuestion, onSubmitReply, onCopyQuestions }: QuestionComposerProps) {
  const [openReplyIds, setOpenReplyIds] = useState<Set<string>>(() => new Set());
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyErrors, setReplyErrors] = useState<Record<string, string>>({});
  const [submittingIds, setSubmittingIds] = useState<Set<string>>(() => new Set());
  const [copied, setCopied] = useState(false);
  const submittingRef = useRef<Set<string>>(new Set());
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => () => { if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current); }, []);

  const sortedQuestions = useMemo(() => [...questions].sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]), [questions]);
  const previewText = useMemo(() => formatClientQuestions(questions, tone), [questions, tone]);
  const selectedCount = questions.filter((q) => q.selected).length;
  const repliesByQuestion = useMemo(() => {
    const map = new Map<string, ClarificationEntry[]>();
    for (const entry of clarifications) {
      const list = map.get(entry.questionId) ?? [];
      list.push(entry);
      map.set(entry.questionId, list);
    }
    return map;
  }, [clarifications]);

  const handleToggleReply = (questionId: string) => {
    if (submittingRef.current.has(questionId)) return;
    setReplyErrors((prev) => { if (!(questionId in prev)) return prev; const next = { ...prev }; delete next[questionId]; return next; });
    setOpenReplyIds((prev) => { const next = new Set(prev); if (next.has(questionId)) next.delete(questionId); else next.add(questionId); return next; });
  };

  const handleReplySubmit = async (questionId: string) => {
    if (submittingRef.current.has(questionId)) return;
    const text = (replyDrafts[questionId] ?? "").trim();
    if (text.length < MIN_REPLY_LENGTH) { setReplyErrors((prev) => ({ ...prev, [questionId]: `Enter at least ${MIN_REPLY_LENGTH} characters from the client reply.` })); return; }
    if (text.length > MAX_REPLY_LENGTH) { setReplyErrors((prev) => ({ ...prev, [questionId]: `Client reply must be ${MAX_REPLY_LENGTH} characters or fewer.` })); return; }
    setReplyErrors((prev) => { if (!(questionId in prev)) return prev; const next = { ...prev }; delete next[questionId]; return next; });
    submittingRef.current.add(questionId);
    setSubmittingIds((prev) => new Set(prev).add(questionId));
    try {
      await onSubmitReply(questionId, text);
      setReplyDrafts((prev) => ({ ...prev, [questionId]: "" }));
      setOpenReplyIds((prev) => { const next = new Set(prev); next.delete(questionId); return next; });
    } catch {
      setReplyErrors((prev) => ({ ...prev, [questionId]: "Could not verify client reply right now. Your text is saved — please try again." }));
    } finally {
      submittingRef.current.delete(questionId);
      setSubmittingIds((prev) => { const next = new Set(prev); next.delete(questionId); return next; });
    }
  };

  const handleCopy = () => {
    onCopyQuestions();
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-3xl border border-[#E1E3E1] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E1E3E1] px-6 py-5">
          <div className="min-w-0">
            <h2 className="text-base font-semibold tracking-[-0.01em] text-[#1F1F1F]">Client questions</h2>
            <p className="mt-0.5 text-sm tabular-nums text-[#5F6368]">{selectedCount} of {questions.length} selected for the message</p>
          </div>
        </div>
        {sortedQuestions.length === 0 ? <p className="px-6 py-8 text-sm text-[#5F6368]">No clarifying questions generated for this request.</p> : (
          <ul className="divide-y divide-[#E1E3E1]">
            {sortedQuestions.map((q) => {
              const meta = PRIORITY_META[q.priority];
              const PriorityIcon = meta.icon;
              const isReplyOpen = openReplyIds.has(q.id);
              const isSubmitting = submittingIds.has(q.id);
              const draft = replyDrafts[q.id] ?? "";
              const draftLength = draft.trim().length;
              const errorMessage = replyErrors[q.id];
              const existingReplies = repliesByQuestion.get(q.id) ?? [];
              return (
                <li key={q.id} className="px-6 py-5">
                  <div className="flex items-start gap-3.5">
                    <input type="checkbox" checked={q.selected} onChange={() => onToggleQuestion(q.id)} aria-label={`Include question: ${q.topic}`} className="mt-1 h-4 w-4 shrink-0 rounded border-[#C4C7C5] text-[#0B57D0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B57D0]" />
                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.pillClass}`}><PriorityIcon className="h-3 w-3 shrink-0" aria-hidden="true" />{meta.label}</span>
                          <span className="break-words text-sm font-semibold text-[#1F1F1F]">{q.topic}</span>
                        </div>
                        <button type="button" disabled={isSubmitting} onClick={() => handleToggleReply(q.id)} aria-expanded={isReplyOpen}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#F0F4F9] px-3 py-1 text-xs font-medium text-[#444746] transition-colors hover:bg-[#E8F0FE] hover:text-[#0B57D0] disabled:cursor-not-allowed disabled:opacity-50">
                          {isReplyOpen ? <><X className="h-3.5 w-3.5" aria-hidden="true" />Cancel</> : <><MessageSquarePlus className="h-3.5 w-3.5 text-[#0B57D0]" aria-hidden="true" />Add client reply</>}
                        </button>
                      </div>
                      <textarea rows={2} value={q.question} onChange={(event) => onEditQuestion(q.id, event.target.value)} aria-label={`Edit question for ${q.topic}`}
                        className="w-full resize-y rounded-xl border border-transparent bg-[#F0F4F9] px-4 py-2.5 text-sm leading-6 text-[#1F1F1F] transition-colors focus:border-[#0B57D0] focus:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B57D0]" />
                      <p className="break-words text-xs leading-5 text-[#5F6368]">Why ask: {q.reason}</p>
                      {existingReplies.length > 0 && (
                        <div className="space-y-1.5 border-l-2 border-[#146C2E] bg-[#F0F4F9] px-3.5 py-2.5 text-xs text-[#1F1F1F] break-words">
                          {existingReplies.map((entry) => (
                            <div key={entry.id}>
                              <p className="font-medium">{entry.appliedSummary}</p>
                              {entry.verifiedQuoteInReply ? <p className="mt-0.5 text-[#444746]">Verified quote: &ldquo;{entry.verifiedQuoteInReply}&rdquo;</p> : <p className="mt-0.5 text-[#B06000]">No verbatim quote verified — review manually.</p>}
                            </div>
                          ))}
                        </div>
                      )}
                      {isReplyOpen && (
                        <div className="space-y-2.5 rounded-2xl bg-[#F0F4F9] p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label htmlFor={`reply-${q.id}`} className="text-xs font-medium text-[#444746]">Paste client reply (original request stays immutable)</label>
                            <span className={`text-xs tabular-nums ${draftLength > MAX_REPLY_LENGTH ? "font-medium text-[#B3261E]" : "text-[#5F6368]"}`}>{draftLength} / {MAX_REPLY_LENGTH}</span>
                          </div>
                          <textarea id={`reply-${q.id}`} rows={2} value={draft} disabled={isSubmitting} aria-invalid={Boolean(errorMessage)}
                            onChange={(event) => { const nextVal = event.target.value; setReplyDrafts((prev) => ({ ...prev, [q.id]: nextVal })); if (replyErrors[q.id]) setReplyErrors((prev) => { const next = { ...prev }; delete next[q.id]; return next; }); }}
                            placeholder='e.g. "Launch by January 20, max 2 revision rounds."'
                            className="w-full resize-y rounded-xl border border-[#E1E3E1] bg-white px-3.5 py-2.5 text-sm text-[#1F1F1F] placeholder:text-[#5F6368] focus:border-[#0B57D0] disabled:bg-[#F8FAFD] disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B57D0]" />
                          {errorMessage && <p className="text-xs text-[#B3261E]" role="alert">{errorMessage}</p>}
                          <div className="flex justify-end">
                            <button type="button" disabled={isSubmitting} onClick={() => void handleReplySubmit(q.id)} className="inline-flex items-center gap-1.5 rounded-full bg-[#0B57D0] px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#0842A0] disabled:cursor-not-allowed disabled:opacity-60">
                              <Send className="h-3.5 w-3.5" aria-hidden="true" />{isSubmitting ? "Verifying reply..." : "Verify & save reply"}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="overflow-hidden rounded-3xl border border-[#E1E3E1] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E1E3E1] px-6 py-4">
          <div className="flex flex-wrap items-center gap-1 rounded-full bg-[#F0F4F9] p-1">
            <button type="button" onClick={() => onToneChange("FRIENDLY")} aria-pressed={tone === "FRIENDLY"}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${tone === "FRIENDLY" ? "bg-white text-[#0B57D0] shadow-sm" : "text-[#444746] hover:text-[#1F1F1F]"}`}>
              <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />Friendly (WhatsApp/DM)
            </button>
            <button type="button" onClick={() => onToneChange("FORMAL")} aria-pressed={tone === "FORMAL"}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${tone === "FORMAL" ? "bg-white text-[#0B57D0] shadow-sm" : "text-[#444746] hover:text-[#1F1F1F]"}`}>
              <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />Formal (Email)
            </button>
          </div>
          <button type="button" disabled={!previewText} onClick={handleCopy} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#0B57D0] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0842A0] disabled:cursor-not-allowed disabled:opacity-45">
            {copied ? <><Check className="h-3.5 w-3.5" aria-hidden="true" />Copied message</> : <><Copy className="h-3.5 w-3.5" aria-hidden="true" />Copy client message</>}
          </button>
        </div>
        <div className="p-6">
          {previewText ? <pre className="whitespace-pre-wrap break-words rounded-2xl bg-[#F0F4F9] p-5 font-sans text-sm leading-7 text-[#1F1F1F]">{previewText}</pre> : <p className="text-sm text-[#5F6368]">Select at least one question above to preview your message.</p>}
        </div>
      </section>
    </div>
  );
}
