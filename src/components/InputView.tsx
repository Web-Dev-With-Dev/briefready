"use client";

import { useRef, useState } from "react";
import {
  ArrowRight, BriefcaseBusiness, CircleAlert, ClipboardPaste, Croissant,
  GraduationCap, LoaderCircle, LockKeyhole, MessageSquareText, X,
} from "lucide-react";
import type { ReactNode } from "react";
import type { SampleRequest } from "@/types/brief";

export interface InputViewProps {
  initialText: string;
  samples: SampleRequest[];
  isLoading: boolean;
  error: string | null;
  onSubmit: (text: string) => void;
  turnstileSlot?: ReactNode;
}

const sampleIcons = [Croissant, GraduationCap, BriefcaseBusiness];

function RequestIllustration() {
  return (
    <svg aria-hidden="true" viewBox="0 0 1040 158" fill="none" strokeWidth="2.5"
      strokeLinecap="round" strokeLinejoin="round"
      className="pointer-events-none absolute left-1/2 top-1/2 hidden w-[min(94vw,1100px)] -translate-x-1/2 -translate-y-1/2 lg:block">
      <path d="M10 122c62 60 40-37 11-3-11 13 17 27 40-13M923 111c25 43 70 24 54 6-13-15-43 40 49 13"
        stroke="#93b4f9" strokeDasharray="4 6" strokeWidth="2" />
      <g transform="translate(36 41) rotate(-10 38 30)" stroke="#2563eb">
        <path d="M11 8h55q11 0 11 11v29q0 11-11 11H36L16 72V59h-5Q0 59 0 48V19Q0 8 11 8Z" fill="#dbeafe" stroke="none" transform="translate(4 5)" />
        <path d="M11 8h55q11 0 11 11v29q0 11-11 11H36L16 72V59h-5Q0 59 0 48V19Q0 8 11 8Z" fill="white" />
        <path d="M17 24h43M17 34h29M17 44h20M80 0l5-9M88 8l10-3" />
      </g>
      <g transform="translate(925 31) rotate(10 33 42)" stroke="#2563eb">
        <rect x="6" y="5" width="62" height="82" rx="7" fill="#dbeafe" stroke="none" />
        <path d="M7 0h38l17 17v58a7 7 0 0 1-7 7H7a7 7 0 0 1-7-7V7a7 7 0 0 1 7-7Z" fill="white" />
        <path d="M45 0v13q0 4 4 4h13M13 21h16M13 35h34M13 47h26M13 59h16M-9 12l-8-6M-4 3l-3-9" />
        <circle cx="57" cy="66" r="17" fill="#ccfbf1" stroke="#0d9488" />
        <path d="m49 66 6 6 10-13" stroke="#0d9488" strokeWidth="3" />
      </g>
    </svg>
  );
}

export default function InputView({ initialText, samples, isLoading, error, onSubmit, turnstileSlot }: InputViewProps) {
  const [text, setText] = useState(initialText);
  const [feedback, setFeedback] = useState<string | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const words = text.match(/\S+/g)?.length ?? 0;
  const tooLong = text.length > 5000;
  const message = tooLong ? "Shorten your request to 5,000 characters or fewer." : (feedback ?? error);

  function replaceText(value: string) {
    setText(value);
    setFeedback("");
    input.current?.focus();
  }

  async function paste() {
    try {
      const value = await navigator.clipboard.readText();
      if (value && input.current && !input.current.disabled) replaceText(value);
      else setFeedback("Copy a client message first, then paste it here.");
    } catch {
      setFeedback("Clipboard access is unavailable. Paste directly into the text box.");
      input.current?.focus();
    }
  }

  return (
    <main id="main" className="landing relative isolate px-4 pb-14 pt-9 sm:pt-[clamp(4rem,10vh,7.5rem)]">
      <div className="relative mx-auto mb-6 text-center sm:mb-10">
        <RequestIllustration />
        <h1 className="text-balance text-[clamp(2.2rem,4.3vw,3.75rem)] font-bold leading-[1.15] tracking-[-0.045em]">
          From request to{" "}
          <span className="relative whitespace-nowrap text-blue-600">
            clear brief.
            <svg aria-hidden="true" viewBox="0 0 250 12" className="absolute -bottom-1 left-0 w-full fill-blue-300">
              <path d="M1 10C38 0 176-5 248 8Q251 11 244 10C162 4 76 5 3 12Z" />
            </svg>
          </span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-balance text-base leading-relaxed text-slate-600 sm:text-lg">
          Paste a client message to see what’s confirmed, spot missing details, and draft your follow-up questions.
        </p>
      </div>

      <form className="mx-auto max-w-[820px]" aria-busy={isLoading}
        onSubmit={(event) => {
          event.preventDefault();
          if (isLoading || tooLong) return;
          if (text.trim().length < 10) {
            setFeedback("Enter at least 10 characters to analyze a request.");
            input.current?.focus();
            return;
          }
          setFeedback(null);
          onSubmit(text);
        }}>
        <div className="request-card rounded-xl border border-slate-200 bg-white transition-colors focus-within:border-blue-400">
          <div className="flex items-center justify-between gap-2 px-4 pt-4 sm:px-6 sm:pt-5">
            <label htmlFor="request" className="flex items-center gap-2 font-semibold tracking-tight">
              <MessageSquareText aria-hidden="true" size={20} className="text-blue-600" />
              Client request
            </label>
            <button type="button" disabled={isLoading} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
              onClick={() => text ? replaceText("") : void paste()}>
              {text ? <X aria-hidden="true" size={15} /> : <ClipboardPaste aria-hidden="true" size={15} />}
              {text ? "Clear" : "Paste"}
            </button>
          </div>
          <textarea ref={input} id="request" value={text} disabled={isLoading}
            aria-invalid={Boolean(message)} aria-describedby={message ? "counter request-error" : "counter"}
            onChange={(event) => { setText(event.target.value); setFeedback(""); }}
            onKeyDown={(event) => {
              if ((event.ctrlKey || event.metaKey) && event.key === "Enter") event.currentTarget.form?.requestSubmit();
            }}
            placeholder="Paste a project request from an email, chat, or DM here…"
            className="no-scrollbar block h-40 w-full resize-none overflow-y-auto bg-transparent px-4 py-5 text-base leading-7 text-slate-800 outline-none placeholder:text-slate-500 focus-visible:outline-none sm:h-[clamp(10rem,25vh,14rem)] sm:px-6" />
          {message && (
            <p id="request-error" role="alert" className="mx-4 mb-3 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              <CircleAlert aria-hidden="true" size={18} className="shrink-0" />{message}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-4 sm:px-6">
            <p id="counter" className="flex flex-wrap items-center gap-x-2 text-xs tabular-nums text-slate-500 sm:text-sm">
              <span>{words} {words === 1 ? "word" : "words"}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className={tooLong ? "text-red-600" : ""}>{text.length.toLocaleString("en-US")} / 5,000 characters</span>
            </p>
            <div className="flex w-full flex-wrap items-center justify-end gap-3 sm:w-auto">
              {turnstileSlot}
              <button type="submit" disabled={isLoading || tooLong}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-70 sm:w-auto">
                {isLoading ? <>Analyzing… <LoaderCircle aria-hidden="true" size={18} className="animate-spin" /></>
                  : <>Analyze request <ArrowRight aria-hidden="true" size={18} /></>}
              </button>
            </div>
          </div>
        </div>
        {isLoading ? (
          <div role="status" className="mt-6 rounded-xl border border-slate-200 bg-white p-5 text-sm font-medium">
            Checking source quotes and preparing your brief…
            <div aria-hidden="true" className="mt-4 h-2 animate-pulse rounded-full bg-slate-100" />
            <div aria-hidden="true" className="mt-3 h-2 w-2/3 animate-pulse rounded-full bg-slate-100" />
          </div>
        ) : (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-sm sm:gap-3">
            <span className="w-full text-center text-slate-500 sm:w-auto">Try a sample</span>
            {samples.map((sample, index) => {
              const Icon = sampleIcons[index] ?? MessageSquareText;
              return (
                <button key={sample.id} type="button" title={sample.channel} aria-pressed={text === sample.text}
                  onClick={() => replaceText(sample.text)}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 font-medium text-slate-700 shadow-sm hover:border-blue-300 hover:text-blue-700 aria-pressed:border-blue-400 aria-pressed:bg-blue-50">
                  <Icon aria-hidden="true" size={16} className={["text-amber-700", "text-blue-600", "text-teal-600"][index]} />
                  {sample.label}
                </button>
              );
            })}
          </div>
        )}
        <p className="mt-8 flex items-center justify-center gap-2 text-center text-xs text-slate-500 sm:text-sm">
          <LockKeyhole aria-hidden="true" size={15} /> Text is never stored on a server
        </p>
      </form>
    </main>
  );
}
