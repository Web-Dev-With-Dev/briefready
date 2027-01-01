"use client";

import { useEffect, useRef, useState } from "react";
import {
  ClipboardCheck, FilePenLine, Menu, MessagesSquare,
  Trash2, X,
} from "lucide-react";
import AuditPanel from "@/components/AuditPanel";
import BriefEditor from "@/components/BriefEditor";
import BriefReadyMark from "@/components/BriefReadyMark";
import LandingView from "@/components/LandingView";
import PrintableBrief from "@/components/PrintableBrief";
import QuestionComposer from "@/components/QuestionComposer";
import ReadinessCard from "@/components/ReadinessCard";
import SourcePane from "@/components/SourcePane";
import TurnstileWidget from "@/components/TurnstileWidget";
import { SAMPLE_REQUESTS } from "@/data/samples";
import { formatBriefMarkdown, formatChecklistText, formatClientQuestions } from "@/lib/exporter";
import { computeReadiness } from "@/lib/readiness";
import type {
  BriefAnalysis, BriefField, ClarifyRequestBody, ClarifyResponseBody,
  ClientQuestion, ItemCategory, ItemStatus, MessageTone,
} from "@/types/brief";

const draftKey = "briefready:draft:v1";
const tbc = "To be confirmed";
const tabs = [
  { name: "Audit Review", icon: ClipboardCheck },
  { name: "Editable Brief", icon: FilePenLine },
  { name: "Client Questions", icon: MessagesSquare },
];

type Draft = { analysis: BriefAnalysis; tone: MessageTone };

async function post<T>(
  url: string,
  body: { text: string; turnstileToken?: string | null } | ClarifyRequestBody
): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60000),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error || "The service is unavailable. Please try again.");
  }
  return response.json();
}

// The API trims outer whitespace before assigning offsets. Keep the exact input
// in the viewer and translate all offsets back into that coordinate system.
function prepareAnalysis(data: BriefAnalysis, text: string): BriefAnalysis {
  const offset = text.indexOf(data.originalText);
  if (offset < 0 || !data.originalText || text.trim() !== data.originalText.trim()) {
    throw new Error("The source text changed during analysis. Please try again.");
  }
  const items = data.items.map((item) => {
    if (item.status === "MISSING") return item;
    const { startIndex, endIndex, exactQuote } = item;
    if (startIndex === null || endIndex === null || !exactQuote ||
      startIndex < 0 || endIndex > data.originalText.length ||
      data.originalText.slice(startIndex, endIndex) !== exactQuote) {
      throw new Error("A quote could not be matched to your request. Please retry the analysis.");
    }
    return { ...item, startIndex: startIndex + offset, endIndex: endIndex + offset };
  });
  return {
    ...data, originalText: text, items, readiness: computeReadiness(items),
    notice: data.mode === "FALLBACK_RULES"
      ? "Live AI is unavailable. Built-in rules checked the wording of your request."
      : data.notice,
  };
}

const categoryFields: Record<ItemCategory, string> = {
  DELIVERABLE: "bf-deliverable", FEATURE: "bf-deliverable", DESIGN: "bf-design",
  TIMELINE: "bf-timeline", BUDGET: "bf-budget", RESPONSIBILITY: "bf-responsibility",
  CONSTRAINT: "bf-done", DONE_CRITERIA: "bf-done",
};

// The rules API supplies a topic but no item IDs for most questions.
const topicFields = new Map([
  ["scope size", "bf-deliverable"], ["timeline", "bf-timeline"],
  ["content owner", "bf-responsibility"], ["definition of done", "bf-done"],
  ["visual style", "bf-design"], ["budget", "bf-budget"],
]);

function fieldForQuestion(analysis: BriefAnalysis, question: ClientQuestion) {
  const linked = analysis.items.filter((item) =>
    question.linkedItemIds.includes(item.id) || item.linkedQuestionId === question.id
  );
  const targets = new Set(linked.map((item) => categoryFields[item.category]));
  if (targets.size > 1) return;
  return targets.size ? [...targets][0] : topicFields.get(question.topic.trim().toLowerCase());
}

function changeStatus(data: BriefAnalysis, id: string, status: ItemStatus): BriefAnalysis {
  const target = data.items.find((item) => item.id === id);
  if (!target) return data;
  const items = data.items.map((item) => item.id === id ? { ...item, status, userEdited: true } : item);
  const briefFields = data.briefFields.map((field): BriefField => {
    if (field.id !== categoryFields[target.category] || field.source === "USER_RESOLVED" ||
      (field.source === "TBC" && field.value !== tbc)) return field;
    const included = items.filter((item) =>
      item.status === "CONFIRMED" && categoryFields[item.category] === field.id
    );
    return {
      ...field,
      sourceItemIds: included.map((item) => item.id),
      source: included.length ? "CONFIRMED" : "TBC",
      value: included.map((item) => item.title).join("; ") || tbc,
    };
  });
  const deliverables = data.deliverables.map((entry) => {
    if (entry.text !== target.title || entry.source === "USER_RESOLVED") return entry;
    const confirmed = status === "CONFIRMED";
    return { ...entry, checked: confirmed, source: confirmed ? "CONFIRMED" as const : "TBC" as const };
  });
  return { ...data, items, briefFields, deliverables, readiness: computeReadiness(items) };
}

export default function Home() {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [keep, setKeep] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [trySampleSignal, setTrySampleSignal] = useState(0);
  const clearDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let lastY = window.scrollY;
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const y = window.scrollY;
      const nextScrolled = y > 32;
      setScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
      if (y > 140 && y > lastY + 4) {
        setHeaderHidden((prev) => (prev ? prev : true));
      } else if (y < lastY - 4 || y <= 140) {
        setHeaderHidden((prev) => (prev ? false : prev));
      }
      lastY = y;
    };
    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) return;
      const { analysis, tone }: Draft = JSON.parse(raw);
      if (!analysis?.validationSummary || !Array.isArray(analysis.questions) ||
        !Array.isArray(analysis.briefFields) || !Array.isArray(analysis.deliverables) ||
        !Array.isArray(analysis.exclusions) || !Array.isArray(analysis.clarifications)) {
        throw new Error("Invalid draft");
      }
      setDraft({ analysis: prepareAnalysis(analysis, analysis.originalText), tone });
      setKeep(true);
    } catch {
      setToast("Saved draft unavailable. You can still work in this tab.");
    }
  }, []);

  useEffect(() => {
    if (!keep) return;
    function onStorage(event: StorageEvent) {
      if ((event.key === draftKey || event.key === null) && event.newValue === null) {
        setKeep(false);
        setToast("Draft storage was turned off in another tab.");
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [keep]);

  useEffect(() => {
    if (!draft || !keep) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify(draft));
    } catch {
      setToast("Device storage failed. Your latest edits are only in this tab.");
      forgetDraft();
    }
  }, [draft, keep]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function forgetDraft() {
    setKeep(false);
    try {
      localStorage.removeItem(draftKey);
    } catch {
      setToast("Could not remove the device copy. Check your browser’s storage settings.");
    }
  }

  async function analyze(text: string) {
    setError(null);
    setLoading(true);
    try {
      const data = await post<BriefAnalysis>("/api/analyze", {
        text,
        ...(turnstileToken ? { turnstileToken } : {}),
      });
      setDraft({ analysis: prepareAnalysis(data, text), tone: "FRIENDLY" });
      window.scrollTo(0, 0);
    } catch (err) {
      setError(err instanceof Error && err.name === "Error"
        ? err.message : "Couldn’t analyze the request. Check your connection and try again.");
      setTurnstileReset((n) => n + 1);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {draft ? (
        <header className="sticky top-0 z-40 bg-white px-4 shadow-soft sm:px-8">
          <div className="mx-auto flex min-h-[64px] max-w-[1360px] flex-wrap items-center justify-between gap-3 py-2">
            <a
              href="/"
              aria-label="BriefReady home"
              className="inline-flex items-center gap-2.5 rounded-control transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green focus-visible:ring-offset-2"
            >
              <BriefReadyMark size={34} />
              <span className="text-base font-bold tracking-[-0.02em] text-ink">
                BriefReady
              </span>
            </a>
            <div className="contents text-sm font-medium text-ink-soft sm:flex sm:items-center sm:gap-3">
              <button
                role="switch"
                aria-checked={keep}
                onClick={() => (keep ? forgetDraft() : setKeep(true))}
                className="order-last flex min-h-9 w-full items-center gap-2 rounded-control px-3 transition-colors hover:bg-mint sm:order-none sm:w-auto"
              >
                <span className={`flex h-5 w-9 rounded-full p-0.5 transition-colors ${keep ? "bg-green" : "bg-ink-soft/40"}`}>
                  <span className={`size-4 rounded-full bg-white shadow transition-transform ${keep ? "translate-x-4" : ""}`} />
                </span>
                <span className="font-semibold text-ink">Keep draft</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setToast("");
                  setDraft(null);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-control bg-mint px-3.5 text-sm font-semibold text-ink transition-colors hover:bg-leaf"
              >
                New request
              </button>
              <button
                onClick={() => clearDialog.current?.showModal()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-control px-2.5 text-xs font-semibold text-ink-soft transition-colors hover:bg-coral hover:text-ink sm:px-3 sm:text-sm"
                aria-label="Clear Workspace"
              >
                <Trash2 aria-hidden="true" size={16} />
                <span>Clear<span className="hidden sm:inline"> Workspace</span></span>
              </button>
            </div>
          </div>
        </header>
      ) : (
        <header
          className={`fixed inset-x-0 top-0 z-40 transition-transform duration-300 ease-out ${headerHidden && !mobileMenuOpen ? "-translate-y-full" : "translate-y-0"
            } ${scrolled ? "px-3 pt-3 sm:px-6" : "px-4 pt-3 sm:px-6 sm:pt-4"}`}
        >
          <div
            className={`mx-auto flex max-w-[1280px] items-center justify-between gap-4 rounded-full transition-[height,padding,background-color,box-shadow] duration-300 ease-out ${scrolled
              ? "h-[60px] bg-white/95 px-4 shadow-composer sm:px-5"
              : "h-[68px] bg-transparent px-1 shadow-none sm:px-2"
              }`}
          >
            {/* Icon mark with smooth hover wordmark slide-out / slide-in (zero layout shift) */}
            <a
              href="/"
              aria-label="BriefReady home"
              className="group relative inline-flex shrink-0 items-center rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green focus-visible:ring-offset-2"
            >
              <BriefReadyMark
                size={scrolled ? 34 : 40}
                className="relative z-10 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 overflow-hidden pl-2.5"
              >
                <span className="inline-block -translate-x-full whitespace-nowrap text-lg font-bold tracking-[-0.025em] text-ink opacity-0 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
                  BriefReady
                </span>
              </span>
            </a>

            {/* Centered modern segmented navigation pill */}
            <nav
              aria-label="Primary"
              className={`hidden items-center gap-1 rounded-full p-1 transition-[background-color,box-shadow] duration-300 md:flex ${scrolled
                ? "bg-canvas"
                : "bg-white/90 shadow-soft"
                }`}
            >
              <a
                href="#how-it-works"
                className="rounded-full px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-white hover:text-green hover:shadow-soft"
              >
                How it works
              </a>
              <a
                href="#features"
                className="rounded-full px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-white hover:text-green hover:shadow-soft"
              >
                Guardrails
              </a>
              <a
                href="#privacy"
                className="rounded-full px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-white hover:text-green hover:shadow-soft"
              >
                Privacy
              </a>
            </nav>

            {/* Right action */}
            <div className="hidden md:flex">
              <button
                type="button"
                onClick={() => setTrySampleSignal((n) => n + 1)}
                className="inline-flex min-h-[42px] items-center justify-center rounded-full bg-green px-5 text-sm font-semibold text-white shadow-soft transition-[background-color,transform] duration-150 hover:bg-green-hover active:scale-[0.98]"
              >
                Try a sample
              </button>
            </div>

            {/* Mobile menu toggle */}
            <button
              type="button"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-ink shadow-soft md:hidden"
            >
              {mobileMenuOpen ? (
                <X size={20} strokeWidth={2} aria-hidden="true" />
              ) : (
                <Menu size={20} strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          </div>

          {mobileMenuOpen && (
            <div className="mx-auto mt-2 max-w-[1280px] rounded-2xl bg-white p-3 shadow-composer md:hidden">
              <nav aria-label="Mobile primary" className="flex flex-col gap-1">
                <a
                  href="#how-it-works"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-11 items-center rounded-xl px-3 text-base font-semibold text-ink hover:bg-mint"
                >
                  How it works
                </a>
                <a
                  href="#features"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-11 items-center rounded-xl px-3 text-base font-semibold text-ink hover:bg-mint"
                >
                  Guardrails
                </a>
                <a
                  href="#privacy"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-11 items-center rounded-xl px-3 text-base font-semibold text-ink hover:bg-mint"
                >
                  Privacy
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setTrySampleSignal((n) => n + 1);
                  }}
                  className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-green px-4 text-sm font-semibold text-white hover:bg-green-hover"
                >
                  Try a sample
                </button>
              </nav>
            </div>
          )}
        </header>
      )}

      {draft ? (
        <Workspace draft={draft} notify={setToast}
          update={(fn) => setDraft((current) => current && current.analysis.analyzedAt === draft.analysis.analyzedAt
            ? { ...current, analysis: fn(current.analysis) } : current)}
          setTone={(tone) => setDraft((current) => current && { ...current, tone })} />
      ) : (
        <LandingView
          initialText=""
          samples={SAMPLE_REQUESTS}
          isLoading={loading}
          error={error}
          onSubmit={analyze}
          trySampleSignal={trySampleSignal}
          turnstileSlot={
            <TurnstileWidget onToken={setTurnstileToken} resetSignal={turnstileReset} />
          }
        />
      )}

      <dialog ref={clearDialog} aria-labelledby="clear-title">
        <h2 id="clear-title" className="text-lg font-semibold">Clear this workspace?</h2>
        <p className="my-4 text-sm leading-relaxed text-slate-600">
          This removes the request, edits, replies and any saved copy on this device.
        </p>
        <form method="dialog" className="flex justify-end gap-3 text-sm font-semibold">
          <button className="rounded-lg border px-4 py-2 hover:bg-slate-50">Cancel</button>
          <button className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
            onClick={() => {
              setToast("");
              if (keep) forgetDraft();
              setDraft(null);
              window.scrollTo(0, 0);
            }}>Clear Workspace</button>
        </form>
      </dialog>
      <div role="status" className="pointer-events-none fixed inset-x-3 bottom-6 z-50 mx-auto w-fit">
        {toast && <p className="wma-chip-in rounded-full bg-ink px-5 py-2.5 text-center text-sm font-medium text-white shadow-composer">{toast}</p>}
      </div>
      {draft && <PrintableBrief analysis={draft.analysis} />}
    </>
  );
}

interface WorkspaceProps {
  draft: Draft;
  update: (fn: (data: BriefAnalysis) => BriefAnalysis) => void;
  setTone: (tone: MessageTone) => void;
  notify: (message: string) => void;
}

function Workspace({ draft: { analysis, tone }, update, setTone, notify }: WorkspaceProps) {
  const [tab, setTab] = useState(0);
  const [active, setActive] = useState<string | null>(null);
  const [manualCopy, setManualCopy] = useState("");
  const copyDialog = useRef<HTMLDialogElement>(null);
  const source = useRef<HTMLDivElement>(null);
  const audit = useRef<HTMLDivElement>(null);
  const { items, originalText, questions, exclusions, briefFields, deliverables, clarifications } = analysis;

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      notify(`${label} copied to clipboard`);
    } catch {
      setManualCopy(text);
      copyDialog.current?.showModal();
    }
  }

  function updateStatus(id: string, status: ItemStatus) {
    const item = items.find((entry) => entry.id === id);
    if (!item) return;
    if (status !== "MISSING" && !item.exactQuote) {
      notify("There’s no source quote. Resolve this in the editable brief instead.");
      return;
    }
    if (status === "CONFIRMED" && item.verification !== "VERIFIED") {
      notify("This phrase needs clarification. Add a client reply or resolve the brief field.");
      return;
    }
    update((data) => changeStatus(data, id, status));
  }

  async function submitReply(questionId: string, replyText: string) {
    const question = questions.find((entry) => entry.id === questionId);
    if (!question?.question.trim() || question.question.length > 1000) {
      notify("Enter a question between 1 and 1,000 characters before checking a reply.");
      throw new Error("Invalid question length");
    }
    const result = await post<ClarifyResponseBody>("/api/clarify", {
      questionId, questionText: question.question, replyText, originalText,
    });
    if (typeof result.resolvedValue !== "string") throw new Error("Invalid clarification");
    const quote = result.verifiedQuoteInReply;
    const verifiedQuoteInReply = quote?.trim() && replyText.includes(quote) ? quote : null;
    const resolved = verifiedQuoteInReply && result.confidence === "CONFIRMED";
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    update((current) => {
      const fieldId = fieldForQuestion(current, question);
      const unchanged = current.questions.some((q) => q.id === questionId && q.question === question.question);
      // Only fill an untouched gap. Keep manual edits and confirmed scope intact.
      const target = resolved && unchanged && current.briefFields.find((field) =>
        field.id === fieldId && field.source === "TBC" && field.value === tbc
      );
      const value = result.resolvedValue.trim() || verifiedQuoteInReply || "";
      const appliedSummary = target
        ? `${target.label} — ${value}`
        : resolved ? `${question.topic} — ${value} (review in brief)`
          : `${question.topic} — Needs clarification. ${result.note}`;
      return {
        ...current,
        clarifications: [...current.clarifications, {
          id, questionId, replyText, verifiedQuoteInReply, appliedSummary, createdAt,
        }],
        briefFields: current.briefFields.map((field) => field === target
          ? { ...field, source: "USER_RESOLVED", value } : field),
      };
    });
    notify(resolved ? "Reply verified and added to the brief log." : "Reply logged. This point still needs clarification.");
  }

  function updateField(id: string, patch: Partial<BriefField>) {
    update((data) => ({
      ...data,
      briefFields: data.briefFields.map((field) => field.id === id ? { ...field, ...patch } : field),
    }));
  }

  const missingItems = items.filter((item) => item.status === "MISSING");

  return (
    <main id="main" className="workspace mx-auto grid max-w-[1360px] items-start gap-5 px-3 py-4 sm:gap-6 sm:px-8 sm:py-8 lg:h-[calc(100vh-65px)] lg:grid-cols-12 lg:gap-8 lg:overflow-hidden lg:py-6">
      <h1 className="sr-only">Project brief workspace</h1>
      <div ref={source} className="no-scrollbar min-w-0 scroll-mt-20 space-y-4 lg:col-span-5 lg:h-full lg:overflow-y-auto lg:pr-1">
        <SourcePane originalText={originalText} items={items} activeItemId={active}
          onSelectItem={(id) => {
            setTab(0);
            setActive(id);
            const all = audit.current?.querySelector<HTMLButtonElement>('[role="tablist"] button:first-child');
            if (all?.getAttribute("aria-selected") === "false") all.click();
          }} />

        {/* Missing items list */}
        <div className="rounded-card border border-black/10 bg-transparent px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-ink-soft">Missing items</p>
            <span className="rounded-full bg-[#FCE8E6] px-2.5 py-0.5 text-[11px] font-semibold text-[#B3261E]">
              {missingItems.length} missing
            </span>
          </div>
          {missingItems.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {missingItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(0);
                    setActive(item.id);
                    const all = audit.current?.querySelector<HTMLButtonElement>('[role="tablist"] button:first-child');
                    if (all?.getAttribute("aria-selected") === "false") all.click();
                  }}
                  className="rounded-full border border-[#F9DEDC] bg-[#FCE8E6] px-2.5 py-1 text-xs font-semibold text-[#B3261E] transition-colors hover:bg-[#F9DEDC]"
                >
                  {item.title}
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-1.5 text-sm font-medium text-ink-soft">
              No missing items.
            </p>
          )}
        </div>
      </div>
      <div className="no-scrollbar min-w-0 space-y-6 lg:col-span-7 lg:h-full lg:overflow-y-auto lg:pb-8 lg:pr-1">
        <ReadinessCard readiness={analysis.readiness} validationSummary={analysis.validationSummary}
          mode={analysis.mode} notice={analysis.notice} />
        <div role="tablist" aria-label="Workspace" className="sticky top-0 z-10 grid grid-cols-3 gap-1 rounded-control bg-mint p-1.5 shadow-soft">
          {tabs.map(({ name, icon: Icon }, index) => (
            <button key={name} id={`tab-${index}`} role="tab" aria-selected={tab === index}
              tabIndex={tab === index ? 0 : -1} aria-controls={`panel-${index}`}
              onClick={() => setTab(index)}
              onKeyDown={(event) => {
                const next = {
                  ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length,
                  Home: 0, End: tabs.length - 1
                }[event.key];
                if (next === undefined) return;
                event.preventDefault();
                setTab(next);
                document.getElementById(`tab-${next}`)?.focus();
              }}
              className="flex min-h-10 items-center justify-center gap-1.5 rounded-[8px] px-1.5 py-2 text-center text-[11px] font-semibold leading-tight text-ink-soft transition-colors hover:text-ink aria-selected:bg-green aria-selected:text-white aria-selected:shadow-soft sm:gap-2 sm:px-3 sm:text-sm">
              <Icon aria-hidden="true" size={16} className="hidden shrink-0 sm:block" />
              {name}
            </button>
          ))}
        </div>
        <div ref={audit} role="tabpanel" id="panel-0" aria-labelledby="tab-0" hidden={tab !== 0} className={tab === 0 ? "wma-view-in" : undefined}>
          <AuditPanel items={items} activeItemId={active}
            onSelectItem={(id) => {
              setActive(id);
              if (window.innerWidth < 1024 && items.some((item) => item.id === id && item.status !== "MISSING")) {
                requestAnimationFrame(() => source.current?.scrollIntoView({ block: "start" }));
              }
            }}
            onUpdateStatus={updateStatus} exclusions={exclusions}
            onAddExclusion={(text) => update((data) => ({ ...data, exclusions: [...data.exclusions, text] }))}
            onRemoveExclusion={(index) => update((data) => ({
              ...data, exclusions: data.exclusions.filter((_, i) => i !== index),
            }))} />
        </div>
        <div role="tabpanel" id="panel-1" aria-labelledby="tab-1" hidden={tab !== 1} className={tab === 1 ? "wma-view-in" : undefined}>
          <BriefEditor briefFields={briefFields} deliverables={deliverables}
            exclusions={exclusions} clarifications={clarifications}
            onUpdateField={(id, value) => updateField(id, { value, source: "TBC" })}
            onMarkFieldResolved={(id) => updateField(id, { source: "USER_RESOLVED" })}
            onToggleDeliverable={(id) => update((data) => ({
              ...data, deliverables: data.deliverables.map((item) =>
                item.id === id ? { ...item, checked: !item.checked } : item),
            }))}
            onAddDeliverable={(text) => {
              const id = crypto.randomUUID();
              update((data) => ({
                ...data, deliverables: [...data.deliverables, { id, text, checked: false, source: "USER_RESOLVED" }],
              }));
            }}
            onRemoveDeliverable={(id) => update((data) => ({
              ...data, deliverables: data.deliverables.filter((item) => item.id !== id),
            }))}
            onCopyBrief={() => void copy(formatBriefMarkdown(analysis), "Brief")}
            onCopyChecklist={() => void copy(formatChecklistText(deliverables), "Checklist")}
            onPrintBrief={() => window.print()} />
        </div>
        <div role="tabpanel" id="panel-2" aria-labelledby="tab-2" hidden={tab !== 2} className={tab === 2 ? "wma-view-in" : undefined}>
          <QuestionComposer questions={questions} clarifications={clarifications} tone={tone}
            onToneChange={setTone}
            onToggleQuestion={(id) => update((data) => ({
              ...data, questions: data.questions.map((q) => q.id === id ? { ...q, selected: !q.selected } : q),
            }))}
            onEditQuestion={(id, text) => update((data) => ({
              ...data, questions: data.questions.map((q) => q.id === id ? { ...q, question: text } : q),
            }))}
            onSubmitReply={submitReply}
            onCopyQuestions={() => void copy(formatClientQuestions(questions, tone), "Client message")} />
        </div>
      </div>
      <dialog ref={copyDialog} aria-labelledby="manual-heading">
        <h2 id="manual-heading" className="text-lg font-semibold">Copy manually</h2>
        <p className="my-3 text-sm text-slate-600">Clipboard access is unavailable. Select and copy the text below.</p>
        <textarea readOnly rows={8} aria-label="Text to copy" value={manualCopy} onFocus={(e) => e.currentTarget.select()}
          className="w-full rounded-lg border p-3 text-sm" />
        <form method="dialog" className="mt-3 text-right">
          <button className="rounded-control bg-green px-4 py-2 text-sm font-semibold text-white hover:bg-green-hover">Done</button>
        </form>
      </dialog>
    </main>
  );
}
