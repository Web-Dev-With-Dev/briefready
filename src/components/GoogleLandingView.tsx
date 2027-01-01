"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUp,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  ClipboardCheck,
  ClipboardPaste,
  Croissant,
  FileCheck2,
  FileText,
  GraduationCap,
  LoaderCircle,
  LockKeyhole,
  Mail,
  MessageCircle,
  MessageSquareQuote,
  MessageSquareText,
  ScanSearch,
  ShieldCheck,
  X,
} from "lucide-react";
import type { SampleRequest } from "@/types/brief";

export interface GoogleLandingViewProps {
  initialText: string;
  samples: SampleRequest[];
  isLoading: boolean;
  error: string | null;
  onSubmit: (text: string) => void;
  turnstileSlot?: ReactNode;
}

const SAMPLE_ICONS = [Croissant, GraduationCap, BriefcaseBusiness];

type WorkflowTabKey = "verify" | "radar" | "compose";

const WORKFLOW_PANELS: Array<{
  key: WorkflowTabKey;
  title: string;
  subtitle: string;
  expandedBg: string;
  expandedText: string;
  collapsedBg: string;
  collapsedText: string;
  icon: typeof ShieldCheck;
}> = [
  { key: "verify", title: "Exact-quote verification", subtitle: "Every confirmed claim links to a verbatim span inside the client's original message. Paraphrased or invented quotes are automatically downgraded.", expandedBg: "bg-[#E8F0FE]", expandedText: "text-[#1F1F1F]", collapsedBg: "bg-[#0B57D0]", collapsedText: "text-white", icon: ShieldCheck },
  { key: "radar", title: "Hybrid ambiguity radar", subtitle: "Catches subjective adjectives, hedged phrases, and conflicting dates or budgets before you commit to a quote.", expandedBg: "bg-[#FEF7E0]", expandedText: "text-[#1F1F1F]", collapsedBg: "bg-[#041E49]", collapsedText: "text-white", icon: ScanSearch },
  { key: "compose", title: "Ready-to-send questions", subtitle: "Drafts prioritized follow-ups sorted Blocker to Medium in Friendly WhatsApp or Formal Email tone with one click.", expandedBg: "bg-[#E6F4EA]", expandedText: "text-[#1F1F1F]", collapsedBg: "bg-[#146C2E]", collapsedText: "text-white", icon: MessageSquareQuote },
];

const PIPELINE_STEPS = [
  { icon: ScanSearch, title: "Scan vague wording", detail: 'Flags "modern", "simple", "ASAP", "affordable"', tone: "bg-[#FEF7E0] text-[#B06000]" },
  { icon: ShieldCheck, title: "Verify verbatim spans", detail: "Character-level match; fake quotes auto-downgraded", tone: "bg-[#E6F4EA] text-[#146C2E]" },
  { icon: AlertTriangle, title: "Detect hedges & conflicts", detail: "Demotes tentative wishes & conflicting numbers", tone: "bg-[#E8F0FE] text-[#0B57D0]" },
  { icon: CircleAlert, title: "Lock unstated gaps", detail: 'Missing scope stays strictly "To be confirmed"', tone: "bg-[#FCE8E6] text-[#B3261E]" },
];

const USE_CASES = [
  { label: "Bakery website", channel: "WhatsApp DM", summary: "Separates menu page & contact form from vague adjectives like modern, simple, and ASAP.", sampleIndex: 0 },
  { label: "Tutor booking MVP", channel: "Client email", summary: "Spots conflicting screen counts (5 vs 10) and unconfirmed SMS reminders before quoting.", sampleIndex: 1 },
  { label: "Portfolio redesign", channel: "Slack / DM", summary: "Flags conflicting budgets ($500 vs $1,200), negations, and urgent launch assumptions.", sampleIndex: 2 },
];

function useScrollReveals() {
  const rootRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nodes = Array.from(root.querySelectorAll<HTMLElement>(".reveal"));
    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      nodes.forEach((node) => node.setAttribute("data-inview", "true"));
      return;
    }
    const vh = window.innerHeight;
    nodes.forEach((node) => node.setAttribute("data-inview", node.getBoundingClientRect().top < vh * 0.96 ? "true" : "false"));
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) { entry.target.setAttribute("data-inview", "true"); observer.unobserve(entry.target); }
      }
    }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });
    nodes.forEach((node) => { if (node.getAttribute("data-inview") === "false") observer.observe(node); });
    return () => observer.disconnect();
  }, []);
  return rootRef;
}

function useScrollProgress() {
  const barRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bar = barRef.current;
    if (!bar || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0).toFixed(4)})`;
    };
    const onScroll = () => { if (!rafId) rafId = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => { if (rafId) cancelAnimationFrame(rafId); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, []);
  return barRef;
}

export default function GoogleLandingView({ initialText, samples, isLoading, error, onSubmit, turnstileSlot }: GoogleLandingViewProps) {
  const [text, setText] = useState(initialText);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [activeWorkflow, setActiveWorkflow] = useState<WorkflowTabKey>("verify");
  const [previewTone, setPreviewTone] = useState<"FRIENDLY" | "FORMAL">("FRIENDLY");
  const [activeUseCase, setActiveUseCase] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const rootRef = useScrollReveals();
  const progressRef = useScrollProgress();

  const words = text.match(/\S+/g)?.length ?? 0;
  const tooLong = text.length > 5000;
  const message = tooLong ? "Shorten your request to 5,000 characters or fewer." : (feedback ?? error);

  function replaceText(value: string) { setText(value); setFeedback(null); inputRef.current?.focus(); }
  function focusComposer(sampleIndex?: number) {
    if (sampleIndex !== undefined && samples[sampleIndex]) { setText(samples[sampleIndex].text); setFeedback(null); }
    inputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => inputRef.current?.focus(), 260);
  }
  async function pasteFromClipboard() {
    try {
      const value = await navigator.clipboard.readText();
      if (value && inputRef.current && !inputRef.current.disabled) replaceText(value);
      else setFeedback("Copy a client message first, then paste it here.");
    } catch {
      setFeedback("Clipboard access is unavailable. Paste directly into the text box.");
      inputRef.current?.focus();
    }
  }

  return (
    <main ref={rootRef} id="main" className="landing relative z-10 isolate">
      <div ref={progressRef} aria-hidden="true" className="scroll-progress-bar" />

      <section className="px-4 pb-16 pt-7 sm:px-6 sm:pt-10 lg:pb-24">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="br-hero-in min-w-0 break-words text-balance text-[clamp(2.35rem,4.8vw,4.1rem)] font-bold leading-[1.05] tracking-[-0.035em] text-[#1F1F1F]">
            From client request to{" "}
            <span
              style={{ fontFamily: "var(--font-serif-accent-stack)" }}
              className="text-[1.15em] font-normal italic tracking-[-0.02em] text-[#0B57D0]"
            >
              clear brief.
            </span>
          </h1>
          <p className="br-hero-in br-hero-delay-1 mx-auto mt-4 max-w-xl text-balance text-[15.5px] leading-7 text-[#444746] sm:text-lg">
            Paste one raw message to verify confirmed scope, spot missing details, and draft follow-up questions before you quote.
          </p>
        </div>

        <form className="br-hero-in br-hero-delay-2 relative mx-auto mt-8 max-w-[840px] sm:mt-9" aria-busy={isLoading}
          onSubmit={(event) => {
            event.preventDefault();
            if (isLoading || tooLong) return;
            if (text.trim().length < 10) { setFeedback("Enter at least 10 characters to analyze a request."); inputRef.current?.focus(); return; }
            setFeedback(null);
            onSubmit(text);
          }}>
          <div aria-hidden="true" className="pointer-events-none absolute -top-5 left-8 hidden items-center -space-x-2 sm:flex">
            <span className="inline-flex h-10 w-10 -rotate-6 items-center justify-center rounded-xl border border-[#D3E3FD] bg-[#E8F0FE] text-[#0B57D0] shadow-sm"><Mail size={16} /></span>
            <span className="inline-flex h-10 w-10 rotate-0 items-center justify-center rounded-xl border border-[#CEEAD6] bg-[#E6F4EA] text-[#146C2E] shadow-sm"><MessageCircle size={16} /></span>
            <span className="inline-flex h-10 w-10 rotate-6 items-center justify-center rounded-xl border border-[#FDE293] bg-[#FEF7E0] text-[#B06000] shadow-sm"><MessageSquareText size={16} /></span>
          </div>

          <div className="hero-stage-frame relative">
            <div className="request-card transition-colors focus-within:border-[#0B57D0]">
              <div className="flex items-center justify-between gap-2 px-5 pt-4 sm:px-7 sm:pt-5">
                <label htmlFor="request" className="flex items-center gap-2 text-sm font-medium text-[#444746]">
                  <MessageSquareText aria-hidden="true" size={17} className="text-[#0B57D0]" />Client request
                </label>
                <button type="button" disabled={isLoading} onClick={() => (text ? replaceText("") : void pasteFromClipboard())}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[#E1E3E1] bg-[#F0F4F9] px-3.5 text-xs font-medium text-[#444746] transition-colors hover:bg-[#E9EEF3] hover:text-[#1F1F1F]">
                  {text ? <X aria-hidden="true" size={14} /> : <ClipboardPaste aria-hidden="true" size={14} />}
                  {text ? "Clear" : "Paste"}
                </button>
              </div>
              <textarea ref={inputRef} id="request" value={text} disabled={isLoading} aria-invalid={Boolean(message)} aria-describedby={message ? "counter request-error" : "counter"}
                onChange={(event) => { setText(event.target.value); setFeedback(null); }}
                onKeyDown={(event) => { if ((event.ctrlKey || event.metaKey) && event.key === "Enter") event.currentTarget.form?.requestSubmit(); }}
                placeholder="Paste a project request from an email, WhatsApp, or DM here…"
                className="no-scrollbar block h-32 w-full resize-none overflow-y-auto bg-transparent px-5 py-3.5 text-base leading-7 text-[#1F1F1F] outline-none placeholder:text-[#5F6368] focus-visible:outline-none sm:h-[148px] sm:px-7 sm:py-4" />
              {message && (
                <p id="request-error" role="alert" className="mx-5 mb-3 flex items-start gap-2 rounded-xl border border-[#F9DEDC] bg-[#FCE8E6] p-3 text-sm text-[#B3261E] sm:mx-7">
                  <CircleAlert aria-hidden="true" size={17} className="mt-0.5 shrink-0" />{message}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E1E3E1] px-5 py-3.5 sm:px-7">
                <p id="counter" className="flex flex-wrap items-center gap-x-2 text-xs tabular-nums text-[#5F6368] sm:text-sm">
                  <span>{words} {words === 1 ? "word" : "words"}</span>
                  <span aria-hidden="true" className="text-[#C4C7C5]">/</span>
                  <span className={tooLong ? "font-medium text-[#B3261E]" : ""}>{text.length.toLocaleString("en-US")} of 5,000 characters</span>
                </p>
                <div className="flex w-full flex-wrap items-center justify-end gap-3 sm:w-auto">
                  {turnstileSlot}
                  <button type="submit" disabled={isLoading || tooLong} className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-full bg-[#0B57D0] px-6 text-sm font-medium text-white transition-colors hover:bg-[#0842A0] disabled:opacity-65 sm:w-auto">
                    {isLoading ? <>Analyzing…<LoaderCircle aria-hidden="true" size={16} className="animate-spin" /></> : <>Analyze request<ArrowRight aria-hidden="true" size={16} /></>}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {isLoading ? (
            <div role="status" className="mt-5 rounded-2xl border border-[#E1E3E1] bg-white p-5 text-sm font-medium text-[#444746]">
              Checking source quotes and preparing your brief…
              <div aria-hidden="true" className="mt-3 h-2 animate-pulse rounded-full bg-[#F0F4F9]" />
              <div aria-hidden="true" className="mt-2.5 h-2 w-2/3 animate-pulse rounded-full bg-[#F0F4F9]" />
            </div>
          ) : (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-sm">
              <span className="w-full text-center text-[#5F6368] sm:w-auto">Try a sample</span>
              {samples.map((sample, index) => {
                const Icon = SAMPLE_ICONS[index] ?? MessageSquareText;
                const isSelected = text === sample.text;
                return (
                  <button key={sample.id} type="button" title={sample.channel} aria-pressed={isSelected} onClick={() => replaceText(sample.text)}
                    className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-colors sm:text-sm ${isSelected ? "border-[#0B57D0] bg-[#E8F0FE] text-[#0B57D0]" : "border-[#E1E3E1] bg-white text-[#444746] hover:border-[#D3E3FD] hover:bg-[#F0F4F9] hover:text-[#1F1F1F]"}`}>
                    <Icon aria-hidden="true" size={15} className={isSelected ? "text-[#0B57D0]" : "text-[#5F6368]"} />{sample.label}
                  </button>
                );
              })}
            </div>
          )}
          <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs text-[#5F6368]"><LockKeyhole aria-hidden="true" size={13} />Text is never stored on a server</p>
        </form>
      </section>

      <section id="how-it-works" className="px-4 py-20 sm:px-6 lg:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="reveal mb-12 max-w-2xl">
            <h2 className="text-[clamp(1.85rem,3.5vw,2.75rem)] font-semibold leading-[1.1] tracking-[-0.03em] text-[#1F1F1F]">BriefReady powers every step of scope clarity</h2>
            <p className="mt-3 text-base leading-7 text-[#444746]">Explore how one messy client chat turns into a verified, editable project brief.</p>
          </div>
          <div className="grid items-stretch gap-6 lg:grid-cols-12">
            <div className="reveal reveal-delay-1 flex flex-col justify-between overflow-hidden rounded-3xl bg-[#F0F4F9] p-6 sm:p-8 lg:col-span-7">
              {activeWorkflow === "verify" && (
                <div key="verify" className="br-panel-in my-auto rounded-2xl bg-white p-6 shadow-sm">
                  <div className="mb-4 flex items-center justify-between border-b border-[#E1E3E1] pb-3">
                    <span className="inline-flex items-center gap-2 text-sm font-medium text-[#1F1F1F]"><FileText size={16} className="text-[#0B57D0]" />Original request</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F0F4F9] px-2.5 py-0.5 text-xs text-[#5F6368]"><LockKeyhole size={11} />Read only</span>
                  </div>
                  <p className="text-[15.5px] leading-[1.85] text-[#1F1F1F]">
                    &ldquo;Hi! Can you build a <span className="rounded-[3px] border-b-[1.5px] border-[#B06000] bg-[#FEF7E0] px-[2px]">modern</span>, <span className="rounded-[3px] border-b-[1.5px] border-[#B06000] bg-[#FEF7E0] px-[2px]">simple</span> <span className="rounded-[3px] border-b-[1.5px] border-[#146C2E] bg-[#E6F4EA] px-[2px]">website for our bakery</span> <span className="rounded-[3px] border-b-[1.5px] border-[#B06000] bg-[#FEF7E0] px-[2px]">ASAP</span>? We definitely need a <span className="rounded-[3px] border-b-[1.5px] border-[#146C2E] bg-[#E6F4EA] px-[2px]">contact form and menu page</span>.&rdquo;
                  </p>
                  <div className="mt-5 flex flex-wrap gap-4 border-t border-[#E1E3E1] pt-3.5 text-xs font-medium">
                    <span className="inline-flex items-center gap-1.5 text-[#146C2E]"><CheckCircle2 size={14} />Verified span</span>
                    <span className="inline-flex items-center gap-1.5 text-[#B06000]"><AlertTriangle size={14} />Unclear wording</span>
                  </div>
                </div>
              )}
              {activeWorkflow === "radar" && (
                <div key="radar" className="br-panel-in my-auto space-y-3 rounded-2xl bg-white p-6 shadow-sm">
                  <p className="text-sm font-semibold text-[#1F1F1F]">Ambiguity & contradiction checks</p>
                  {[
                    { term: "ASAP", note: "No target launch date attached", badge: "Rule flag", cls: "bg-[#FEF7E0] text-[#B06000]" },
                    { term: "5 screens / 10 screens", note: "Conflicting scope sizes in one request", badge: "Contradiction", cls: "bg-[#FCE8E6] text-[#B3261E]" },
                    { term: "maybe online ordering", note: "Conditional wording demoted from confirmed", badge: "Hedged demoted", cls: "bg-[#E8F0FE] text-[#0B57D0]" },
                  ].map((row) => (
                    <div key={row.term} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F8FAFD] px-4 py-3">
                      <div><p className="text-sm font-medium text-[#1F1F1F]">&ldquo;{row.term}&rdquo;</p><p className="text-xs text-[#5F6368]">{row.note}</p></div>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${row.cls}`}>{row.badge}</span>
                    </div>
                  ))}
                </div>
              )}
              {activeWorkflow === "compose" && (
                <div key="compose" className="br-panel-in my-auto rounded-2xl bg-white p-6 shadow-sm">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <div className="inline-flex rounded-full bg-[#F0F4F9] p-1">
                      <button type="button" onClick={() => setPreviewTone("FRIENDLY")} className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${previewTone === "FRIENDLY" ? "bg-white text-[#0B57D0] shadow-sm" : "text-[#444746]"}`}>Friendly</button>
                      <button type="button" onClick={() => setPreviewTone("FORMAL")} className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${previewTone === "FORMAL" ? "bg-white text-[#0B57D0] shadow-sm" : "text-[#444746]"}`}>Formal</button>
                    </div>
                    <span className="rounded-full bg-[#E6F4EA] px-2.5 py-0.5 text-xs font-medium text-[#146C2E]">Copy ready</span>
                  </div>
                  <p className="rounded-xl bg-[#F0F4F9] p-4 text-sm leading-6 text-[#1F1F1F]">
                    {previewTone === "FRIENDLY"
                      ? 'Hey! Quick check before I lock the scope: 1. [BLOCKER] What exact launch date do you mean by "ASAP"? 2. [HIGH] Can you share 1-2 sites that feel "modern" to you?'
                      : 'Subject: Quick clarification questions — Hello, to finalize your brief and estimate accurately: 1. [BLOCKER] Timeline: What target launch date do you mean by "ASAP"? 2. [HIGH] Design Scope: Please share 1-2 reference sites.'}
                  </p>
                </div>
              )}
            </div>
            <div className="reveal reveal-delay-2 flex flex-col justify-between gap-3 lg:col-span-5">
              {WORKFLOW_PANELS.map((panel) => {
                const Icon = panel.icon;
                const isActive = activeWorkflow === panel.key;
                return (
                  <button key={panel.key} type="button" aria-expanded={isActive} onClick={() => setActiveWorkflow(panel.key)}
                    className={`flex w-full flex-col justify-between rounded-2xl p-5 text-left transition-colors ${isActive ? `min-h-[196px] ${panel.expandedBg} ${panel.expandedText}` : `min-h-[60px] ${panel.collapsedBg} ${panel.collapsedText} hover:opacity-95`}`}>
                    <div className="flex w-full items-center justify-between gap-3">
                      <span className="flex items-center gap-3 text-base font-semibold"><Icon size={19} className={isActive ? "text-[#0B57D0]" : "text-white"} aria-hidden="true" />{panel.title}</span>
                      <ChevronRight size={18} aria-hidden="true" className={`shrink-0 transition-transform ${isActive ? "rotate-90 text-[#444746]" : "text-white/85"}`} />
                    </div>
                    {isActive && <p className="mt-6 text-sm leading-6 text-[#444746]">{panel.subtitle}</p>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="px-4 py-20 sm:px-6 lg:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="reveal mb-12 max-w-2xl">
            <h2 className="text-[clamp(1.85rem,3.5vw,2.75rem)] font-semibold leading-[1.1] tracking-[-0.03em] text-[#1F1F1F]">Built to protect scope from silent assumptions</h2>
          </div>
          <div className="grid gap-6 lg:grid-cols-12">
            <article className="reveal flex flex-col justify-between rounded-3xl bg-[#F0F4F9] p-7 sm:p-9 lg:col-span-7">
              <div>
                <h3 className="text-2xl font-semibold tracking-[-0.02em] text-[#1F1F1F]">Four-stage deterministic guardrail pipeline</h3>
                <p className="mt-2 max-w-lg text-sm leading-6 text-[#444746]">Every request runs through strict programmatic checks — even when offline fallback mode is active.</p>
              </div>
              <ol className="relative mt-8 space-y-4">
                {PIPELINE_STEPS.map((step, index) => {
                  const Icon = step.icon;
                  return (
                    <li key={step.title} className="relative flex items-start gap-4 rounded-2xl bg-white p-4 shadow-sm">
                      {index < PIPELINE_STEPS.length - 1 && <span aria-hidden="true" className="br-line-draw absolute left-[33px] top-[52px] h-5 w-px bg-[#C4C7C5]" />}
                      <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${step.tone}`}><Icon size={17} aria-hidden="true" /></span>
                      <div className="min-w-0"><p className="text-sm font-semibold text-[#1F1F1F]">{step.title}</p><p className="mt-0.5 text-xs text-[#5F6368]">{step.detail}</p></div>
                    </li>
                  );
                })}
              </ol>
            </article>
            <div className="grid gap-6 lg:col-span-5">
              <article className="reveal reveal-delay-1 rounded-3xl bg-[#E8F0FE] p-7 sm:p-8">
                <h3 className="text-xl font-semibold tracking-[-0.02em] text-[#1F1F1F]">Live scope readiness score</h3>
                <p className="mt-2 text-sm leading-6 text-[#444746]">Know at a glance whether a request is ready to quote or needs client answers first.</p>
                <div className="mt-6 rounded-2xl bg-white p-5">
                  <div className="flex items-baseline justify-between">
                    <span className="rounded-full bg-[#FEF7E0] px-2.5 py-0.5 text-xs font-medium text-[#B06000]">Medium readiness</span>
                    <span className="text-3xl font-semibold tabular-nums text-[#B06000]">54%</span>
                  </div>
                  <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#F0F4F9]"><div className="br-fill-bar h-full w-[54%] rounded-full bg-[#D97706]" /></div>
                  <div className="mt-4 flex justify-between text-xs text-[#5F6368]"><span>Confirmed</span><span>Unclear</span><span>Missing</span></div>
                </div>
              </article>
              <article id="privacy" className="reveal reveal-delay-2 flex flex-col justify-between rounded-3xl bg-[#041E49] p-7 text-white sm:p-8">
                <div>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/15"><LockKeyhole size={18} aria-hidden="true" /></span>
                  <h3 className="mt-5 text-xl font-semibold tracking-[-0.02em]">Privacy-first by architecture</h3>
                  <p className="mt-2 text-sm leading-6 text-white/80">Zero accounts, zero databases, zero server storage of pasted messages. Saving drafts locally is opt-in and off by default.</p>
                </div>
                <p className="mt-6 text-xs text-white/65">Strict CSP headers · Instant Clear Workspace</p>
              </article>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 pb-20 sm:px-6 lg:pb-24">
        <div className="reveal mx-auto grid max-w-6xl items-center gap-10 rounded-3xl bg-[#E6F4EA] p-7 sm:p-10 lg:grid-cols-12 lg:p-12">
          <div className="relative pb-5 lg:col-span-6">
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-[#E1E3E1] pb-3">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#1F1F1F]"><ClipboardCheck size={16} className="text-[#146C2E]" />Editable brief & checklist</span>
                <span className="rounded-full bg-[#E8F0FE] px-2.5 py-0.5 text-xs font-medium text-[#0B57D0]">Live sync</span>
              </div>
              <div className="mt-4 space-y-3 pb-4 text-sm">
                <div className="flex items-center justify-between rounded-xl bg-[#F0F4F9] px-3.5 py-2.5"><span className="text-[#1F1F1F]">Menu page & contact form</span><span className="rounded-full bg-[#E6F4EA] px-2 py-0.5 text-[11px] font-medium text-[#146C2E]">Confirmed</span></div>
                <div className="flex items-center justify-between rounded-xl bg-[#F0F4F9] px-3.5 py-2.5"><span className="text-[#1F1F1F]">Target launch date</span><span className="rounded-full bg-[#FCE8E6] px-2 py-0.5 text-[11px] font-medium text-[#B3261E]">To be confirmed</span></div>
                <div className="flex items-center justify-between rounded-xl bg-[#F0F4F9] px-3.5 py-2.5"><span className="text-[#1F1F1F]">Revision cap (2 rounds)</span><span className="rounded-full bg-[#E8F0FE] px-2 py-0.5 text-[11px] font-medium text-[#0B57D0]">User-resolved</span></div>
              </div>
            </div>
            <div aria-hidden="true" className="mx-auto -mt-5 flex w-fit items-center gap-1 rounded-full border border-[#E1E3E1] bg-white px-2 py-1.5 text-xs font-medium text-[#444746] shadow-md">
              <span className="rounded-full bg-[#E8F0FE] px-3 py-1 text-[#0B57D0]">Tone</span>
              <span className="px-3 py-1">Markdown</span>
              <span className="px-3 py-1">A4 PDF</span>
            </div>
          </div>
          <div className="lg:col-span-6">
            <h2 className="text-[clamp(1.75rem,3vw,2.4rem)] font-semibold leading-tight tracking-[-0.025em] text-[#1F1F1F]">Edit every line without losing the original wording</h2>
            <p className="mt-4 text-base leading-7 text-[#1F1F1F]/75">Promote unresolved fields to user-resolved as answers arrive, add or check off deliverables, and keep suggested out-of-scope exclusions visible before sign-off.</p>
            <button type="button" onClick={() => focusComposer(0)} className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#1F1F1F] px-6 text-sm font-medium text-white transition-colors hover:bg-[#333333]">Try it with Bakery sample<ArrowUp size={16} aria-hidden="true" /></button>
          </div>
        </div>
      </section>

      <section className="px-4 pb-20 sm:px-6 lg:pb-24">
        <div className="mx-auto max-w-6xl">
          <div className="reveal mb-10 max-w-2xl"><h2 className="text-[clamp(1.85rem,3.4vw,2.5rem)] font-semibold leading-tight tracking-[-0.03em] text-[#1F1F1F]">Ready to share in seconds</h2></div>
          <div className="grid gap-6 md:grid-cols-3">
            <article className="reveal flex flex-col justify-between overflow-hidden rounded-3xl bg-[#041E49] px-7 pt-7 text-white">
              <div><MessageCircle size={22} className="text-[#D3E3FD]" aria-hidden="true" /><h3 className="mt-5 text-lg font-semibold">Friendly & Formal tones</h3><p className="mt-2 text-sm leading-6 text-white/80">Switch cleanly between concise WhatsApp/DM replies and structured client emails.</p></div>
              <div className="mt-7 rounded-t-2xl border-x border-t border-white/15 bg-white/10 p-4 text-xs text-white/90">
                <div className="flex items-center justify-between border-b border-white/15 pb-2"><span className="font-medium">Client message</span><span className="text-white/60">2 tones</span></div>
                <p className="mt-2.5 leading-5 text-white/75">1. [BLOCKER] Target launch date<br />2. [HIGH] Design references</p>
              </div>
            </article>
            <article className="reveal reveal-delay-1 flex min-h-[290px] flex-col justify-between rounded-3xl bg-[#E8F0FE] p-7 text-[#1F1F1F]">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0B57D0]"><MessageSquareQuote size={18} aria-hidden="true" /></span>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#146C2E]"><CheckCircle2 size={18} aria-hidden="true" /></span>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#B06000]"><AlertTriangle size={18} aria-hidden="true" /></span>
              </div>
              <div className="mt-12"><h3 className="text-lg font-semibold">Client reply re-check</h3><p className="mt-2 text-sm leading-6 text-[#444746]">Paste a client&apos;s answer on any open question to verify their quote without mutating the original request.</p></div>
            </article>
            <article className="reveal reveal-delay-2 flex flex-col justify-between rounded-3xl border border-[#E1E3E1] bg-white p-7 text-[#1F1F1F]">
              <div><FileCheck2 size={22} className="text-[#146C2E]" aria-hidden="true" /><h3 className="mt-5 text-lg font-semibold">Markdown & 1-page PDF</h3><p className="mt-2 text-sm leading-6 text-[#444746]">Copy sanitized Markdown briefs or print a clean A4 brief with SHA-256 verification digest.</p></div>
              <div className="mt-6 flex flex-wrap gap-2 text-xs font-medium text-[#444746]"><span className="rounded-full bg-[#F0F4F9] px-3 py-1">Markdown</span><span className="rounded-full bg-[#F0F4F9] px-3 py-1">A4 PDF</span></div>
            </article>
          </div>
        </div>
      </section>

      <section className="bg-[#041E49] px-4 py-20 text-white sm:px-6 lg:py-24">
        <div className="reveal mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="text-[clamp(2rem,3.8vw,3rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-[#D3E3FD]">Get started</h2>
            <p className="mt-4 max-w-md text-base leading-7 text-white/80">Pick a realistic sample request to see BriefReady verify quotes, flag ambiguities, and draft follow-up questions immediately.</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => focusComposer()} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-medium text-[#041E49] transition-colors hover:bg-[#E8F0FE]">Back to request box<ArrowUp size={16} aria-hidden="true" /></button>
              <button type="button" onClick={() => focusComposer(USE_CASES[activeUseCase].sampleIndex)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0B57D0] px-5 text-sm font-medium text-white transition-colors hover:bg-[#1967D2]">Load selected sample</button>
            </div>
          </div>
          <div className="space-y-3 lg:col-span-7">
            {USE_CASES.map((item, idx) => {
              const isSelected = activeUseCase === idx;
              return (
                <button key={item.label} type="button" onClick={() => setActiveUseCase(idx)} className="block w-full text-left transition-opacity">
                  <span className={`block text-[clamp(1.65rem,3.2vw,2.6rem)] font-semibold tracking-[-0.03em] transition-colors ${isSelected ? "text-white" : "text-white/30 hover:text-white/60"}`}>{item.label}</span>
                  {isSelected && (
                    <div key={item.label} className="br-panel-in mt-3 rounded-2xl border border-white/15 bg-white/10 p-5 text-sm">
                      <p className="text-xs font-medium text-[#D3E3FD]">{item.channel}</p>
                      <p className="mt-1.5 leading-6 text-white/90">{item.summary}</p>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="border-t border-[#E1E3E1] bg-white px-4 py-8 sm:px-6">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 text-sm text-[#5F6368]">
          <div className="flex items-center gap-3"><img src="/logo.png" alt="BriefReady" className="h-9 w-auto object-contain" /><span>CodeAtScale Final Round · Team 403 Forbidden</span></div>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-6">
            <a href="#how-it-works" className="hover:text-[#1F1F1F]">How it works</a>
            <a href="#features" className="hover:text-[#1F1F1F]">Features</a>
            <a href="#privacy" className="hover:text-[#1F1F1F]">Privacy</a>
          </nav>
        </div>
      </footer>
    </main>
  );
}
