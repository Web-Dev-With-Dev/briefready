"use client";

import { useEffect, useRef, useState } from "react";
import {
  CircleHelp, ClipboardCheck, FilePenLine, MessagesSquare,
  Trash2, X,
} from "lucide-react";
import AuditPanel from "@/components/AuditPanel";
import BriefEditor from "@/components/BriefEditor";
import GoogleLandingView from "@/components/GoogleLandingView";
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

function Help() {
  const help = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-blue-700"
        onClick={() => help.current?.showModal()}>
        <CircleHelp size={17} aria-hidden="true" /> How it works
      </button>
      <dialog ref={help} aria-labelledby="help-title">
        <form method="dialog" className="flex items-center justify-between">
          <h2 id="help-title" className="text-xl font-bold tracking-tight">How BriefReady works</h2>
          <button aria-label="Close" className="rounded-lg p-2 hover:bg-slate-100"><X size={18} /></button>
        </form>
        <ol className="mt-4 list-decimal space-y-4 pl-5 text-sm leading-relaxed text-slate-600 marker:font-bold marker:text-blue-600">
          <li>Paste one client message or try a sample. Choose Analyze request.</li>
          <li>Select a highlighted phrase to check its meaning in the audit. Missing details stay marked “To be confirmed”.</li>
          <li>Edit the brief and checklist. Copy the questions you want to ask, then add client replies to check them against the brief.</li>
        </ol>
        <p className="mt-5 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
          Text is sent for analysis. Refreshing clears your work unless you turn on device storage.
        </p>
      </dialog>
    </>
  );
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
  const clearDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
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
      <header className="sticky top-0 z-40 px-4 pt-2 transition-all duration-300 sm:px-8">
        <div
          className={`mx-auto flex min-h-[52px] max-w-[1360px] flex-wrap items-center justify-between gap-3 rounded-full transition-all duration-300 ${
            scrolled
              ? "border border-black/10 bg-white/70 px-5 py-1.5 shadow-[0_8px_28px_rgba(15,23,42,0.08)] backdrop-blur-md"
              : "border border-transparent bg-transparent px-1 py-1.5"
          }`}
        >
          <a
            href="/"
            aria-label="BriefReady home"
            className="flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--br-primary)] focus-visible:ring-offset-2"
          >
            <img
              src="/logo.png"
              alt="BriefReady"
              className="h-9 w-auto object-contain sm:h-10"
            />
          </a>
          {draft ? (
            <div className="contents text-sm font-medium text-[var(--br-ink-secondary)] sm:flex sm:items-center sm:gap-4">
              <button role="switch" aria-checked={keep} onClick={() => keep ? forgetDraft() : setKeep(true)}
                className="order-last flex min-h-8 w-full items-center gap-2 rounded-full px-3 hover:bg-[var(--br-surface-tonal)] sm:order-none sm:w-auto">
                <span className={`flex h-5 w-9 rounded-full p-0.5 transition-colors ${keep ? "bg-[var(--br-primary)]" : "bg-[#9AA0A6]"}`}>
                  <span className={`size-4 rounded-full bg-white shadow transition-transform ${keep ? "translate-x-4" : ""}`} />
                </span>
                Keep draft on this device
              </button>
              <button onClick={() => clearDialog.current?.showModal()}
                className="flex min-h-8 items-center gap-2 rounded-full border border-[var(--br-border)] px-3.5 hover:border-[var(--br-err-border)] hover:bg-[var(--br-err-bg)] hover:text-[var(--br-err-ink)]" aria-label="Clear Workspace">
                <Trash2 aria-hidden="true" size={16} />
                <span>Clear<span className="max-[359px]:sr-only"> Workspace</span></span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 sm:gap-4">
              <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
                <a href="#features" className="rounded-full px-3 py-1.5 text-sm font-medium text-[var(--br-ink-secondary)] transition-colors hover:bg-[var(--br-surface-tonal)] hover:text-[var(--br-ink)]">
                  Features
                </a>
                <a href="#privacy" className="rounded-full px-3 py-1.5 text-sm font-medium text-[var(--br-ink-secondary)] transition-colors hover:bg-[var(--br-surface-tonal)] hover:text-[var(--br-ink)]">
                  Privacy
                </a>
              </nav>
              <Help />
            </div>
          )}
        </div>
      </header>

      {draft ? (
        <Workspace draft={draft} notify={setToast}
          update={(fn) => setDraft((current) => current && current.analysis.analyzedAt === draft.analysis.analyzedAt
            ? { ...current, analysis: fn(current.analysis) } : current)}
          setTone={(tone) => setDraft((current) => current && { ...current, tone })} />
      ) : (
        <GoogleLandingView
          initialText=""
          samples={SAMPLE_REQUESTS}
          isLoading={loading}
          error={error}
          onSubmit={analyze}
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
        {toast && <p className="rounded-full bg-[var(--br-ink)] px-5 py-2.5 text-center text-sm font-medium text-white shadow-lg">{toast}</p>}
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

  return (
    <main id="main" className="workspace mx-auto grid max-w-[1360px] items-start gap-6 px-4 py-6 sm:px-8 sm:py-8 lg:grid-cols-[minmax(360px,42%)_minmax(0,1fr)] lg:gap-8">
      <h1 className="sr-only">Project brief workspace</h1>
      <div ref={source} className="min-w-0 scroll-mt-4 lg:sticky lg:top-6">
        <SourcePane originalText={originalText} items={items} activeItemId={active}
          onSelectItem={(id) => {
            setTab(0);
            setActive(id);
            const all = audit.current?.querySelector<HTMLButtonElement>('[role="tablist"] button:first-child');
            if (all?.getAttribute("aria-selected") === "false") all.click();
          }} />
      </div>
      <div className="flex min-w-0 flex-col gap-6">
        <ReadinessCard readiness={analysis.readiness} validationSummary={analysis.validationSummary}
          mode={analysis.mode} notice={analysis.notice} />
        <div role="tablist" aria-label="Workspace" className="sticky top-2 z-10 grid grid-cols-3 gap-1 rounded-full bg-[#F0F4F9] p-1.5 shadow-sm">
          {tabs.map(({ name, icon: Icon }, index) => (
            <button key={name} id={`tab-${index}`} role="tab" aria-selected={tab === index}
              tabIndex={tab === index ? 0 : -1} aria-controls={`panel-${index}`}
              onClick={() => setTab(index)}
              onKeyDown={(event) => {
                const next = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length,
                  Home: 0, End: tabs.length - 1 }[event.key];
                if (next === undefined) return;
                event.preventDefault();
                setTab(next);
                document.getElementById(`tab-${next}`)?.focus();
              }}
              className="flex min-h-10 items-center justify-center gap-2 rounded-full px-3 py-2 text-xs font-medium text-[#444746] transition-colors hover:text-[#1F1F1F] aria-selected:bg-white aria-selected:text-[#0B57D0] aria-selected:shadow-sm sm:text-sm">
              <Icon aria-hidden="true" size={16} className="hidden shrink-0 sm:block" />
              {name}
            </button>
          ))}
        </div>
        <div ref={audit} role="tabpanel" id="panel-0" aria-labelledby="tab-0" hidden={tab !== 0} className={tab === 0 ? "br-panel-in" : undefined}>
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
        <div role="tabpanel" id="panel-1" aria-labelledby="tab-1" hidden={tab !== 1} className={tab === 1 ? "br-panel-in" : undefined}>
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
        <div role="tabpanel" id="panel-2" aria-labelledby="tab-2" hidden={tab !== 2} className={tab === 2 ? "br-panel-in" : undefined}>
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
          <button className="rounded-lg bg-blue-600 px-4 py-2 text-white">Done</button>
        </form>
      </dialog>
    </main>
  );
}
