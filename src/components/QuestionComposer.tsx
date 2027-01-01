"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CircleAlert,
  Copy,
  HelpCircle,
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
  { label: string; icon: typeof CircleAlert; pillClass: string }
> = {
  BLOCKER: {
    label: "Blocker",
    icon: CircleAlert,
    pillClass: "bg-coral text-ink",
  },
  HIGH: { label: "High", icon: HelpCircle, pillClass: "bg-butter text-ink" },
  MEDIUM: { label: "Medium", icon: Info, pillClass: "bg-mint text-ink" },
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

  useEffect(
    () => () => {
      if (copyTimerRef.current !== null)
        window.clearTimeout(copyTimerRef.current);
    },
    []
  );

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

  // Split email subject line cleanly for Formal preview
  const formalParts = useMemo(() => {
    if (tone !== "FORMAL" || !previewText) return null;
    const lines = previewText.split("\n");
    if (lines[0]?.startsWith("Subject:")) {
      return {
        subject: lines[0].replace(/^Subject:\s*/, ""),
        body: lines.slice(2).join("\n"),
      };
    }
    return { subject: "Quick clarification questions", body: previewText };
  }, [tone, previewText]);

  const mailtoHref = useMemo(() => {
    if (tone !== "FORMAL" || !previewText || !formalParts) return undefined;
    return `mailto:?subject=${encodeURIComponent(formalParts.subject)}&body=${encodeURIComponent(formalParts.body)}`;
  }, [tone, previewText, formalParts]);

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
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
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
    if (copyTimerRef.current !== null)
      window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="grid items-start gap-6 2xl:grid-cols-12">
      {/* Left column: editable question cards */}
      <section className="overflow-hidden rounded-panel bg-white shadow-soft 2xl:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="text-base font-bold tracking-[-0.01em] text-ink">
              Client questions
            </h2>
            <p className="mt-0.5 text-xs tabular-nums text-ink-soft">
              {selectedCount} of {questions.length} selected for the message
            </p>
          </div>
        </div>

        {sortedQuestions.length === 0 ? (
          <p className="px-6 py-8 text-sm text-ink-soft">
            No clarifying questions generated for this request.
          </p>
        ) : (
          <ul className="divide-y divide-line">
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
                <li key={q.id} className="px-5 py-5 sm:px-6">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={q.selected}
                      onChange={() => onToggleQuestion(q.id)}
                      aria-label={`Include question: ${q.topic}`}
                      className="mt-1 h-4 w-4 shrink-0 rounded border-line text-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green"
                    />
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.pillClass}`}
                          >
                            <PriorityIcon
                              className="h-3 w-3 shrink-0"
                              aria-hidden="true"
                            />
                            {meta.label}
                          </span>
                          <span className="break-words text-sm font-bold text-ink">
                            {q.topic}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleToggleReply(q.id)}
                          aria-expanded={isReplyOpen}
                          className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-control bg-mint px-3 py-1 text-xs font-semibold text-ink transition-colors hover:bg-leaf disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isReplyOpen ? (
                            <>
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              Cancel
                            </>
                          ) : (
                            <>
                              <MessageSquarePlus
                                className="h-3.5 w-3.5 text-green"
                                aria-hidden="true"
                              />
                              Add Client Reply
                            </>
                          )}
                        </button>
                      </div>

                      <textarea
                        rows={Math.min(5, Math.max(2, Math.ceil(q.question.length / 48)))}
                        value={q.question}
                        onChange={(event) =>
                          onEditQuestion(q.id, event.target.value)
                        }
                        aria-label={`Edit question for ${q.topic}`}
                        className="no-scrollbar w-full resize-none rounded-xl border border-line/80 bg-canvas/70 px-3.5 py-2.5 text-sm leading-6 text-ink transition-colors focus:border-green focus:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green"
                      />
                      <p className="break-words text-xs leading-5 text-ink-soft">
                        Why ask: {q.reason}
                      </p>

                      {existingReplies.length > 0 && (
                        <div className="space-y-1.5 border-l-2 border-green bg-canvas px-3.5 py-2.5 text-xs text-ink break-words">
                          {existingReplies.map((entry) => (
                            <div key={entry.id}>
                              <p className="font-semibold">
                                {entry.appliedSummary}
                              </p>
                              {entry.verifiedQuoteInReply ? (
                                <p className="mt-0.5 font-quote text-ink-soft">
                                  Verified quote: &ldquo;
                                  {entry.verifiedQuoteInReply}&rdquo;
                                </p>
                              ) : (
                                <p className="mt-0.5 font-medium text-ink">
                                  No verbatim quote verified — review manually.
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {isReplyOpen && (
                        <div className="wma-view-in space-y-2.5 rounded-card bg-mint p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label
                              htmlFor={`reply-${q.id}`}
                              className="text-xs font-semibold text-ink"
                            >
                              Paste client reply (original request stays
                              immutable)
                            </label>
                            <span
                              className={`text-xs font-semibold tabular-nums ${
                                draftLength > MAX_REPLY_LENGTH
                                  ? "text-ink"
                                  : "text-ink-soft"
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
                              if (replyErrors[q.id])
                                setReplyErrors((prev) => {
                                  const next = { ...prev };
                                  delete next[q.id];
                                  return next;
                                });
                            }}
                            placeholder='e.g. "Launch by January 20, max 2 revision rounds."'
                            className="no-scrollbar w-full resize-none rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft focus:border-green disabled:bg-canvas disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green"
                          />
                          {errorMessage && (
                            <p
                              className="text-xs font-medium text-ink"
                              role="alert"
                            >
                              {errorMessage}
                            </p>
                          )}
                          <div className="flex justify-end">
                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={() => void handleReplySubmit(q.id)}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-control bg-green px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-green-hover disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              <Send
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              {isSubmitting
                                ? "Verifying reply..."
                                : "Verify & save reply"}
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

      {/* Right column: live styled message preview */}
      <section className="overflow-hidden rounded-panel bg-white shadow-soft 2xl:sticky 2xl:top-[84px] 2xl:col-span-5">
        <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
          <div className="inline-flex items-center gap-1 rounded-control bg-mint p-1">
            <button
              type="button"
              onClick={() => onToneChange("FRIENDLY")}
              aria-pressed={tone === "FRIENDLY"}
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-[7px] px-2.5 py-1 text-xs font-semibold transition-colors ${
                tone === "FRIENDLY"
                  ? "bg-green text-white shadow-soft"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              <MessageCircle
                className="h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              Friendly
            </button>
            <button
              type="button"
              onClick={() => onToneChange("FORMAL")}
              aria-pressed={tone === "FORMAL"}
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-[7px] px-2.5 py-1 text-xs font-semibold transition-colors ${
                tone === "FORMAL"
                  ? "bg-green text-white shadow-soft"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Formal
            </button>
          </div>
          <button
            type="button"
            disabled={!previewText}
            onClick={handleCopy}
            className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-control bg-green px-3 text-xs font-semibold text-white transition-colors hover:bg-green-hover disabled:cursor-not-allowed disabled:opacity-45"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy
              </>
            )}
          </button>
        </div>

        <div className="p-4">
          {!previewText ? (
            <p className="text-sm text-ink-soft">
              Select at least one question to preview your message.
            </p>
          ) : tone === "FRIENDLY" ? (
            <div key="friendly" className="wma-chip-in space-y-2">
              <p className="text-[11px] font-semibold text-ink-soft">
                Chat bubble preview
              </p>
              <pre className="whitespace-pre-wrap break-words rounded-2xl rounded-tl-sm border border-green/15 bg-mint/70 p-4 font-sans text-[13px] leading-6 text-ink">
                {previewText}
              </pre>
            </div>
          ) : (
            <div
              key="formal"
              className="wma-chip-in overflow-hidden rounded-card border border-line bg-canvas"
            >
              <div className="border-b border-line bg-white px-4 py-3">
                <p className="text-[11px] font-semibold text-ink-soft">
                  Subject
                </p>
                <p className="text-sm font-semibold text-ink">
                  {formalParts?.subject}
                </p>
              </div>
              <pre className="whitespace-pre-wrap break-words p-4 font-sans text-sm leading-6 text-ink">
                {formalParts?.body}
              </pre>
            </div>
          )}
          {mailtoHref && (
            <div className="mt-4 border-t border-line pt-3">
              <a
                href={mailtoHref}
                className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-control border border-line bg-canvas px-4 text-xs font-semibold text-ink transition-colors hover:border-green/40 hover:bg-mint"
              >
                <Mail className="h-3.5 w-3.5 text-green" aria-hidden="true" />
                Send via Email App
              </a>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
