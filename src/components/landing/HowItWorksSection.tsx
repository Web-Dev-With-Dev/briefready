"use client";

import { useEffect, useRef, useState } from "react";
import { Check, CircleDashed, HelpCircle } from "lucide-react";
import { StatusTag } from "@/components/ui";

const STEPS = [
  {
    number: "1",
    title: "Paste the message",
    description:
      "Messy chat bubbles collapse into one clean paper slip without losing a single word.",
  },
  {
    number: "2",
    title: "Every phrase is checked",
    description:
      "Highlighter sweeps mark exact quotes and vague words across the slip.",
  },
  {
    number: "3",
    title: "See what is solid and what is not",
    description:
      "Phrases sort into Confirmed, Unclear, and Missing trays so nothing gets guessed.",
  },
  {
    number: "4",
    title: "Send the questions",
    description:
      "Trays fold into a clean brief sheet and ready-to-send follow-up questions.",
  },
] as const;

export default function HowItWorksSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(true);
  const [activeStep, setActiveStep] = useState(0);
  const [previewTone, setPreviewTone] = useState<"FRIENDLY" | "FORMAL">(
    "FRIENDLY"
  );

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.14 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const tiltAnim = activeStep % 2 === 0 ? "hiw-tilt-left" : "hiw-tilt-right";

  return (
    <section
      ref={sectionRef}
      id="how-it-works"
      className="relative overflow-hidden bg-deep px-4 py-20 text-white sm:px-6 lg:py-28"
    >
      {/* Editorial emerald architectural backdrop */}
      <img
        src="/images/how-it-works-bg.jpg"
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(135deg, rgba(6, 66, 42, 0.84) 0%, rgba(6, 66, 42, 0.72) 55%, rgba(6, 66, 42, 0.88) 100%)",
        }}
      />

      <div
        className={`relative z-10 mx-auto w-full max-w-[1280px] transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          inView ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
        }`}
      >
        <div className="mb-10 max-w-[60ch] lg:mb-12">
          <h2 className="text-[clamp(2.25rem,5vw,4rem)] font-bold leading-[1.02] tracking-[-0.03em] text-white">
            How it works
          </h2>
          <p className="mt-4 text-lg leading-[1.6] text-mint">
            Select any step to see how one messy client message becomes a clear,
            quotable brief.
          </p>
        </div>

        <div className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left: clickable step rail */}
          <div className="relative flex gap-4 lg:col-span-5">
            <div
              aria-hidden="true"
              className="hidden w-1.5 overflow-hidden rounded-full bg-deep-card lg:block"
            >
              <div
                className="h-full w-full origin-top rounded-full bg-leaf transition-transform duration-300 ease-out"
                style={{
                  transform: `scaleY(${(activeStep + 1) / STEPS.length})`,
                }}
              />
            </div>

            <ol className="flex flex-1 flex-col justify-center gap-3">
              {STEPS.map((step, index) => {
                const isActive = activeStep === index;
                return (
                  <li key={step.number}>
                    <button
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setActiveStep(index)}
                      className={`w-full rounded-card p-5 text-left transition-colors duration-200 ${
                        isActive
                          ? "bg-white text-ink shadow-composer"
                          : "bg-deep-card text-white hover:bg-deep-hover"
                      }`}
                    >
                      <div className="flex items-baseline gap-3">
                        <span
                          className={`text-sm font-bold tabular-nums ${
                            isActive ? "text-green" : "text-leaf"
                          }`}
                        >
                          {step.number}
                        </span>
                        <span className="text-lg font-semibold leading-snug">
                          {step.title}
                        </span>
                      </div>
                      <p
                        className={`mt-2 text-sm leading-[1.6] ${
                          isActive ? "text-ink-soft" : "text-mint"
                        }`}
                      >
                        {step.description}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Right: interactive preview stage with smooth tilt transition */}
          <div className="flex min-h-[400px] flex-col justify-center rounded-panel bg-mint p-6 text-ink shadow-composer sm:p-10 lg:col-span-7">
            {activeStep === 0 && (
              <div key="s0" className={`${tiltAnim} space-y-4`}>
                <div className="flex justify-start">
                  <span className="rounded-2xl rounded-tl-sm bg-white px-4 py-2.5 font-quote text-base text-ink shadow-soft">
                    Hi! Need a modern bakery site ASAP
                  </span>
                </div>
                <div className="flex justify-end">
                  <span className="rounded-2xl rounded-tr-sm bg-leaf px-4 py-2.5 font-quote text-base text-ink shadow-soft">
                    Definitely menu page, hours &amp; contact form
                  </span>
                </div>
                <div className="paper-slip paper-slip-torn mt-2 p-6 pb-8">
                  <div className="mb-3 flex items-center justify-between border-b border-line pb-2">
                    <span className="text-xs font-semibold text-ink-soft">
                      Combined source slip
                    </span>
                    <span className="text-xs font-medium text-ink-soft">
                      WhatsApp
                    </span>
                  </div>
                  <p className="font-quote text-lg leading-[1.7] text-ink">
                    &ldquo;Hi! Can you build a modern, simple website for our
                    bakery ASAP? We definitely need a menu page, store hours,
                    and a contact form.&rdquo;
                  </p>
                </div>
              </div>
            )}

            {activeStep === 1 && (
              <div key="s1" className={`${tiltAnim} paper-slip p-6 sm:p-8`}>
                <p className="mb-3 text-sm font-semibold text-ink-soft">
                  Highlighter pass
                </p>
                <p className="font-quote text-xl leading-[1.85] text-ink">
                  &ldquo;Can you build a{" "}
                  <span
                    className="mark-unclear wma-marker-sweep"
                    style={{ animationDelay: "60ms" }}
                  >
                    modern
                  </span>
                  ,{" "}
                  <span
                    className="mark-unclear wma-marker-sweep"
                    style={{ animationDelay: "140ms" }}
                  >
                    simple
                  </span>{" "}
                  <span
                    className="mark-confirmed wma-marker-sweep"
                    style={{ animationDelay: "220ms" }}
                  >
                    website for our bakery
                  </span>{" "}
                  <span
                    className="mark-unclear wma-marker-sweep"
                    style={{ animationDelay: "300ms" }}
                  >
                    ASAP
                  </span>
                  ? We need a{" "}
                  <span
                    className="mark-confirmed wma-marker-sweep"
                    style={{ animationDelay: "380ms" }}
                  >
                    menu page
                  </span>
                  ,{" "}
                  <span
                    className="mark-confirmed wma-marker-sweep"
                    style={{ animationDelay: "460ms" }}
                  >
                    store hours
                  </span>
                  , and{" "}
                  <span
                    className="mark-confirmed wma-marker-sweep"
                    style={{ animationDelay: "540ms" }}
                  >
                    contact form
                  </span>
                  .&rdquo;
                </p>
              </div>
            )}

            {activeStep === 2 && (
              <div key="s2" className={`${tiltAnim} grid gap-4 sm:grid-cols-3`}>
                <div className="rounded-tray bg-leaf p-5 shadow-tray">
                  <div className="flex items-center justify-between">
                    <StatusTag state="CONFIRMED" />
                    <span className="text-sm font-bold text-ink">3</span>
                  </div>
                  <p className="mt-4 rounded-slip bg-white p-3 font-quote text-sm text-ink shadow-soft">
                    menu page
                  </p>
                  <p className="mt-2 rounded-slip bg-white p-3 font-quote text-sm text-ink shadow-soft">
                    store hours
                  </p>
                  <p className="mt-2 rounded-slip bg-white p-3 font-quote text-sm text-ink shadow-soft">
                    contact form
                  </p>
                </div>
                <div className="rounded-tray bg-butter p-5 shadow-tray">
                  <div className="flex items-center justify-between">
                    <StatusTag state="UNCLEAR" />
                    <span className="text-sm font-bold text-ink">3</span>
                  </div>
                  <p className="mt-4 rounded-slip bg-white p-3 font-quote text-sm text-ink shadow-soft">
                    modern
                  </p>
                  <p className="mt-2 rounded-slip bg-white p-3 font-quote text-sm text-ink shadow-soft">
                    simple
                  </p>
                  <p className="mt-2 rounded-slip bg-white p-3 font-quote text-sm text-ink shadow-soft">
                    ASAP
                  </p>
                </div>
                <div className="rounded-tray bg-coral p-5 shadow-tray">
                  <div className="flex items-center justify-between">
                    <StatusTag state="MISSING" />
                    <span className="text-sm font-bold text-ink">1</span>
                  </div>
                  <p className="mt-4 rounded-slip border border-dashed border-ink bg-white p-3 text-sm font-medium text-ink">
                    Launch date
                  </p>
                </div>
              </div>
            )}

            {activeStep === 3 && (
              <div
                key="s3"
                className={`${tiltAnim} rounded-card bg-white p-6 shadow-soft sm:p-8`}
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
                  <div
                    role="group"
                    aria-label="Message tone"
                    className="inline-flex rounded-control bg-mint p-1"
                  >
                    <button
                      type="button"
                      aria-pressed={previewTone === "FRIENDLY"}
                      onClick={() => setPreviewTone("FRIENDLY")}
                      className={`min-h-9 rounded-[8px] px-4 text-xs font-semibold transition-colors ${
                        previewTone === "FRIENDLY"
                          ? "bg-green text-white"
                          : "text-ink-soft hover:text-ink"
                      }`}
                    >
                      Friendly
                    </button>
                    <button
                      type="button"
                      aria-pressed={previewTone === "FORMAL"}
                      onClick={() => setPreviewTone("FORMAL")}
                      className={`min-h-9 rounded-[8px] px-4 text-xs font-semibold transition-colors ${
                        previewTone === "FORMAL"
                          ? "bg-green text-white"
                          : "text-ink-soft hover:text-ink"
                      }`}
                    >
                      Formal
                    </button>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-semibold text-ink">
                    <span className="inline-flex items-center gap-1">
                      <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                      3
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <HelpCircle
                        size={14}
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                      3
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CircleDashed
                        size={14}
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                      1
                    </span>
                  </div>
                </div>
                <p className="rounded-control bg-canvas p-5 text-base leading-[1.65] text-ink">
                  {previewTone === "FRIENDLY"
                    ? 'Hey! Quick check before I lock the scope: 1. What exact launch date do you mean by "ASAP"? 2. Can you share 1–2 sites that feel "modern" to you?'
                    : 'Subject: Quick clarification questions — Hello, to finalize your brief accurately: 1. Timeline: What target launch date do you mean by "ASAP"? 2. Design scope: Please share 1–2 reference sites.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
