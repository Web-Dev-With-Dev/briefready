"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  CircleAlert,
  Copy,
  Info,
  Mail,
  MessageCircle,
  MessageSquarePlus,
  Send,
  X,
} from "lucide-react";
import { formatClientQuestions } from "@/lib/exporter";
import type {
  ClarificationEntry,
  ClientQuestion,
  MessageTone,
  QuestionPriority,
} from "@/types/brief";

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

const PRIORITY_ORDER: Record<QuestionPriority, number> = {
  BLOCKER: 0,
  HIGH: 1,
  MEDIUM: 2,
};

const PRIORITY_META: Record<
  QuestionPriority,
  {
    label: string;
    icon: typeof CircleAlert;
    badgeClass: string;
  }
> = {
  BLOCKER: {
    label: "Blocker",
    icon: CircleAlert,
    badgeClass: "bg-red-50 text-red-600 border-red-200",
  },
  HIGH: {
    label: "High",
    icon: AlertTriangle,
    badgeClass: "bg-amber-50 text-amber-600 border-amber-200",
  },
  MEDIUM: {
    label: "Medium",
    icon: Info,
    badgeClass: "bg-blue-50 text-blue-600 border-blue-200",
  },
};

export default function QuestionComposer({
  questions,
  clarifications,
  tone,
  onToneChange,
  onToggleQuestion,
  onEditQuestion,
  onSubmitReply,
  onCopyQuestions,
}: QuestionComposerProps) {
  const [openReplyIds, setOpenReplyIds] = useState<Set<string>>(
    () => new Set()
  );
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyErrors, setReplyErrors] = useState<Record<string, string>>({});
  const [submittingIds, setSubmittingIds] = useState<Set<string>>(
    () => new Set()
  );
  const [copied, setCopied] = useState(false);

  const submittingRef = useRef<Set<string>>(new Set());
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const sortedQuestions = useMemo(
    () =>
      [...questions].sort(
        (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
      ),
    [questions]
  );

  const previewText = useMemo(
    () => formatClientQuestions(questions, tone),
    [questions, tone]
  );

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
    setReplyErrors((prev) => {
      if (!(questionId in prev)) return prev;
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
    setOpenReplyIds((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) {
        next.delete(questionId);
      } else {
        next.add(questionId);
      }
      return next;
    });
  };

  const handleReplySubmit = async (questionId: string) => {
    if (submittingRef.current.has(questionId)) return;

    const text = (replyDrafts[questionId] ?? "").trim();
    if (text.length < MIN_REPLY_LENGTH) {
      setReplyErrors((prev) => ({
        ...prev,
        [questionId]: `Enter at least ${MIN_REPLY_LENGTH} characters from the client reply.`,
      }));
      return;
    }
    if (text.length > MAX_REPLY_LENGTH) {
      setReplyErrors((prev) => ({
        ...prev,
        [questionId]: `Client reply must be ${MAX_REPLY_LENGTH} characters or fewer.`,
      }));
      return;
    }

    setReplyErrors((prev) => {
      if (!(questionId in prev)) return prev;
      const next = { ...prev };
      delete next[questionId];
      return next;
    });

    submittingRef.current.add(questionId);
    setSubmittingIds((prev) => new Set(prev).add(questionId));

    try {
      await onSubmitReply(questionId, text);
      setReplyDrafts((prev) => ({ ...prev, [questionId]: "" }));
      setOpenReplyIds((prev) => {
        const next = new Set(prev);
        next.delete(questionId);
        return next;
      });
    } catch {
      setReplyErrors((prev) => ({
        ...prev,
        [questionId]:
          "Could not verify client reply right now. Your text is saved — please try again.",
      }));
    } finally {
      submittingRef.current.delete(questionId);
      setSubmittingIds((prev) => {
        const next = new Set(prev);
        next.delete(questionId);
        return next;
      });
    }
  };

  const handleCopy = () => {
    onCopyQuestions();
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-5">
      {/* Prioritized Questions List */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">
              Client Questions
            </h2>
            <p className="text-sm text-slate-600">
              {selectedCount} of {questions.length} selected for the message
            </p>
          </div>
        </div>

        {sortedQuestions.length === 0 ? (
          <p className="px-5 py-6 text-sm text-slate-500">
            No clarifying questions generated for this request.
          </p>
        ) : (
          <ul className="divide-y divide-slate-200">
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
                <li key={q.id} className="space-y-3 px-5 py-4">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={q.selected}
                      onChange={() => onToggleQuestion(q.id)}
                      aria-label={`Include question: ${q.topic}`}
                      className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${meta.badgeClass}`}
                          >
                            <PriorityIcon
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            {meta.label}
                          </span>
                          <span className="break-words text-sm font-semibold text-slate-900">
                            {q.topic}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleToggleReply(q.id)}
                          aria-expanded={isReplyOpen}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                          {isReplyOpen ? (
                            <>
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              Cancel
                            </>
                          ) : (
                            <>
                              <MessageSquarePlus
                                className="h-3.5 w-3.5 text-teal-600"
                                aria-hidden="true"
                              />
                              Add Client Reply
                            </>
                          )}
                        </button>
                      </div>

                      <textarea
                        rows={2}
                        value={q.question}
                        onChange={(event) =>
                          onEditQuestion(q.id, event.target.value)
                        }
                        aria-label={`Edit question for ${q.topic}`}
                        className="w-full resize-y rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 transition-colors focus:border-blue-500 focus:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      />

                      <p className="break-words text-xs text-slate-600">
                        Internal note: {q.reason}
                      </p>

                      {/* Existing replies for this question */}
                      {existingReplies.length > 0 && (
                        <div className="space-y-1.5 border-l-2 border-teal-600 bg-slate-50 px-3 py-2 text-xs text-slate-700 break-words">
                          {existingReplies.map((entry) => (
                            <div key={entry.id}>
                              <p className="font-medium text-slate-900">
                                {entry.appliedSummary}
                              </p>
                              {entry.verifiedQuoteInReply ? (
                                <p className="text-slate-600">
                                  Verified quote: &ldquo;
                                  {entry.verifiedQuoteInReply}&rdquo;
                                </p>
                              ) : (
                                <p className="text-amber-600">
                                  No verbatim quote verified — review manually.
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Inline Client Reply Drawer */}
                      {isReplyOpen && (
                        <div className="space-y-2 border-t border-slate-200 pt-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label
                              htmlFor={`reply-${q.id}`}
                              className="text-xs font-medium text-slate-700"
                            >
                              Paste client reply (original request stays
                              immutable)
                            </label>
                            <span
                              className={`text-xs ${
                                draftLength > MAX_REPLY_LENGTH
                                  ? "font-medium text-red-600"
                                  : "text-slate-500"
                              }`}
                            >
                              {draftLength} / {MAX_REPLY_LENGTH}
                            </span>
                          </div>
                          <textarea
                            id={`reply-${q.id}`}
                            rows={2}
                            value={draft}
                            disabled={isSubmitting}
                            aria-invalid={Boolean(errorMessage)}
                            onChange={(event) => {
                              const nextVal = event.target.value;
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [q.id]: nextVal,
                              }));
                              if (replyErrors[q.id]) {
                                setReplyErrors((prev) => {
                                  const next = { ...prev };
                                  delete next[q.id];
                                  return next;
                                });
                              }
                            }}
                            placeholder='e.g. "Launch by January 20, max 2 revision rounds."'
                            className="w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 disabled:bg-slate-50 disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                          />
                          {errorMessage && (
                            <p className="text-xs text-red-600" role="alert">
                              {errorMessage}
                            </p>
                          )}
                          <div className="flex justify-end">
                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={() => void handleReplySubmit(q.id)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2"
                            >
                              <Send className="h-3.5 w-3.5" aria-hidden="true" />
                              {isSubmitting
                                ? "Verifying reply..."
                                : "Verify & Save Reply"}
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

      {/* Tone Toggle & Live Preview */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => onToneChange("FRIENDLY")}
              aria-pressed={tone === "FRIENDLY"}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                tone === "FRIENDLY"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              Friendly (WhatsApp/DM)
            </button>
            <button
              type="button"
              onClick={() => onToneChange("FORMAL")}
              aria-pressed={tone === "FORMAL"}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                tone === "FORMAL"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
              Formal (Email)
            </button>
          </div>

          <button
            type="button"
            disabled={!previewText}
            onClick={handleCopy}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                Copied Message
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                Copy Client Message
              </>
            )}
          </button>
        </div>

        <div className="px-5 py-4">
          {previewText ? (
            <pre className="whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-slate-50 p-4 font-sans text-sm leading-relaxed text-slate-800">
              {previewText}
            </pre>
          ) : (
            <p className="text-sm text-slate-500">
              Select at least one question above to preview your message.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
