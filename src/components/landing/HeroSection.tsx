"use client";

import { useMemo, useRef } from "react";
import type { ReactNode, RefObject } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CircleAlert, ClipboardPaste, LoaderCircle, X } from "lucide-react";
import { detectVagueTerms } from "@/lib/lexicon";
import type { SampleRequest } from "@/types/brief";
import { PrimaryButton } from "@/components/ui";
import HeroDynamicBg from "./HeroDynamicBg";
import HeroHeadline from "./HeroHeadline";
import HeroSort from "./HeroSort";

gsap.registerPlugin(useGSAP);

interface HeroSectionProps {
  text: string;
  samples: SampleRequest[];
  isLoading: boolean;
  message: string | null;
  tooLong: boolean;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  turnstileSlot?: ReactNode;
  onTextChange: (value: string) => void;
  onPaste: () => void;
  onClear: () => void;
  onSelectSample: (value: string) => void;
  onSubmit: () => void;
}

export default function HeroSection({
  text,
  samples,
  isLoading,
  message,
  tooLong,
  inputRef,
  turnstileSlot,
  onTextChange,
  onPaste,
  onClear,
  onSelectSample,
  onSubmit,
}: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const words = text.match(/\S+/g)?.length ?? 0;

  // Live deterministic preview using client-safe lexicon rules (never shown as verified)
  const previewHits = useMemo(() => {
    if (!text.trim() || text.length > 5000) return [];
    const seen = new Set<string>();
    return detectVagueTerms(text)
      .map((item) => item.exactQuote)
      .filter((quote): quote is string => {
        if (!quote) return false;
        const key = quote.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 6);
  }, [text]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

        tl.fromTo(
          ".hero-anim-line",
          { y: 20, opacity: 0.2 },
          {
            y: 0,
            opacity: 1,
            duration: 0.48,
            stagger: 0.06,
            clearProps: "transform,opacity",
          }
        )
          .fromTo(
            ".hero-anim-composer",
            { y: 18, opacity: 0.4 },
            {
              y: 0,
              opacity: 1,
              duration: 0.45,
              clearProps: "transform,opacity",
            },
            "-=0.28"
          )
          .fromTo(
            ".hero-anim-showcase",
            { y: 16, scale: 0.985, opacity: 0.5 },
            {
              y: 0,
              scale: 1,
              opacity: 1,
              duration: 0.48,
              ease: "back.out(1.2)",
              clearProps: "transform,opacity",
            },
            "-=0.24"
          );
      });

      // Gentle desktop pointer parallax on the HeroSort showcase card (max 10px)
      mm.add(
        "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
        () => {
          const section = sectionRef.current;
          const showcase = section?.querySelector<HTMLElement>(".hero-anim-showcase");
          if (!section || !showcase) return;

          const xTo = gsap.quickTo(showcase, "x", { duration: 0.45, ease: "power2.out" });
          const yTo = gsap.quickTo(showcase, "y", { duration: 0.45, ease: "power2.out" });

          let rect = section.getBoundingClientRect();
          const updateRect = () => {
            rect = section.getBoundingClientRect();
          };

          const onMove = (e: MouseEvent) => {
            if (!rect.width || !rect.height) return;
            const nx = (e.clientX - rect.left) / rect.width - 0.5;
            const ny = (e.clientY - rect.top) / rect.height - 0.5;
            xTo(nx * 14);
            yTo(ny * 10);
          };

          const onLeave = () => {
            xTo(0);
            yTo(0);
          };

          section.addEventListener("pointerenter", updateRect, { passive: true });
          section.addEventListener("mousemove", onMove, { passive: true });
          section.addEventListener("mouseleave", onLeave, { passive: true });
          window.addEventListener("resize", updateRect, { passive: true });
          return () => {
            section.removeEventListener("pointerenter", updateRect);
            section.removeEventListener("mousemove", onMove);
            section.removeEventListener("mouseleave", onLeave);
            window.removeEventListener("resize", updateRect);
          };
        }
      );

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      className="relative overflow-x-clip px-4 pb-24 pt-28 sm:px-6 sm:pt-32 lg:pb-32 lg:pt-36"
    >
      {/* Interactive BriefReady sorting-flow dynamic background */}
      <HeroDynamicBg />
      {/* Gentle radial center veil keeps headline contrast crisp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 56% 42% at 50% 28%, rgba(255, 255, 255, 0.38) 0%, rgba(233, 243, 239, 0.08) 65%, transparent 100%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1160px]">
        {/* Animated interactive editorial headline */}
        <HeroHeadline />

        {/* Centerpiece elevated composer card */}
        <form
          className="hero-anim-composer mx-auto mt-12 max-w-[860px]"
          aria-busy={isLoading}
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          <div
            className="rounded-[30px] p-2 transition-shadow duration-200 focus-within:ring-2 focus-within:ring-green"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.86)",
              border: "1px solid rgba(255, 255, 255, 0.92)",
              boxShadow:
                "0 2px 6px rgba(20, 35, 28, 0.08), 0 32px 72px -24px rgba(6, 66, 42, 0.34)",
            }}
          >
            <div className="rounded-[24px] bg-white">
              <div className="flex items-center justify-between gap-3 border-b border-line px-6 py-4">
                <label
                  htmlFor="request"
                  className="text-sm font-semibold text-ink"
                >
                  Client request
                </label>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={text ? onClear : onPaste}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-mint px-4 text-xs font-semibold text-ink transition-colors hover:bg-leaf disabled:opacity-60"
                >
                  {text ? (
                    <X size={14} strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <ClipboardPaste
                      size={14}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  )}
                  {text ? "Clear" : "Paste"}
                </button>
              </div>

              <textarea
                ref={inputRef}
                id="request"
                value={text}
                disabled={isLoading}
                aria-invalid={Boolean(message)}
                aria-describedby={message ? "counter request-error" : "counter"}
                onChange={(event) => onTextChange(event.target.value)}
                onKeyDown={(event) => {
                  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder="Paste a client message from WhatsApp, email, or Slack…"
                className="block h-36 w-full resize-none bg-transparent px-6 py-5 font-quote text-lg leading-[1.7] text-ink outline-none placeholder:font-sans placeholder:text-base placeholder:text-ink-soft sm:h-40"
              />

              {/* Live lexicon preview (explicitly labeled as quick preview, not verified) */}
              {!isLoading && previewHits.length > 0 && (
                <div className="mx-6 mb-4 flex flex-wrap items-center gap-2 rounded-control bg-canvas px-3.5 py-2.5">
                  <span className="text-xs font-semibold text-ink-soft">
                    Quick preview, press Analyze for the checked result:
                  </span>
                  {previewHits.map((quote) => (
                    <span
                      key={quote}
                      className="rounded-slip bg-butter px-2 py-0.5 font-quote text-xs font-medium text-ink"
                    >
                      {quote}
                    </span>
                  ))}
                </div>
              )}

              {message && (
                <p
                  id="request-error"
                  role="alert"
                  className="mx-6 mb-4 flex items-start gap-2 rounded-control bg-coral px-4 py-3 text-sm font-medium text-ink"
                >
                  <CircleAlert
                    size={16}
                    strokeWidth={2}
                    aria-hidden="true"
                    className="mt-0.5 shrink-0"
                  />
                  {message}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line px-6 py-4">
                <p
                  id="counter"
                  className="flex flex-wrap items-center gap-x-4 text-sm tabular-nums text-ink-soft"
                >
                  <span>
                    {words} {words === 1 ? "word" : "words"}
                  </span>
                  <span className={tooLong ? "font-semibold text-ink" : ""}>
                    {text.length.toLocaleString("en-US")} / 5,000 characters
                  </span>
                </p>

                <div className="flex w-full flex-wrap items-center justify-end gap-3 sm:w-auto">
                  {turnstileSlot}
                  <PrimaryButton
                    type="submit"
                    disabled={isLoading || tooLong}
                    className="w-full sm:w-auto"
                  >
                    {isLoading ? (
                      <>
                        <LoaderCircle
                          size={16}
                          strokeWidth={2}
                          aria-hidden="true"
                          className="animate-spin"
                        />
                        Analyzing request
                      </>
                    ) : (
                      "Analyze request"
                    )}
                  </PrimaryButton>
                </div>
              </div>
            </div>
          </div>

          {isLoading ? (
            <div
              role="status"
              className="mt-6 rounded-card bg-white p-5 text-sm font-semibold text-ink shadow-soft"
            >
              Checking quotes against your message
              <div
                aria-hidden="true"
                className="relative mt-3 h-2 overflow-hidden rounded-full bg-mint"
              >
                <div className="h-full w-2/3 animate-pulse rounded-full bg-green" />
              </div>
              <div
                aria-hidden="true"
                className="mt-2.5 h-2 w-1/2 animate-pulse rounded-full bg-leaf"
              />
            </div>
          ) : (
            <div className="hero-anim-samples mt-8 flex flex-col items-center gap-3">
              <span className="rounded-full bg-white px-4 py-1 text-xs font-semibold text-ink shadow-soft">
                Load sample
              </span>
              <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
                {samples.map((sample) => {
                  const isSelected = text === sample.text;
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onSelectSample(sample.text)}
                      className={`flex min-h-[60px] flex-col items-center justify-center rounded-2xl px-4 py-3 text-center transition-[transform,background-color,box-shadow] duration-150 hover:-translate-y-0.5 ${
                        isSelected
                          ? "bg-green text-white shadow-composer"
                          : "bg-white text-ink shadow-composer hover:bg-mint"
                      }`}
                    >
                      <span className="text-sm font-semibold leading-tight">
                        {sample.label}
                      </span>
                      <span
                        className={`mt-1 text-xs ${
                          isSelected ? "text-mint" : "text-ink-soft"
                        }`}
                      >
                        {sample.channel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <p className="mt-6 text-center">
            <span className="inline-block rounded-full bg-white/90 px-4 py-1.5 text-sm font-medium text-ink shadow-soft">
              Your text is sent for analysis and is not stored by us.
            </span>
          </p>
        </form>

        {/* Spacious interactive sorting preview with pointer parallax */}
        <div className="hero-anim-showcase mx-auto mt-14 max-w-[1040px]">
          <HeroSort />
        </div>
      </div>
    </section>
  );
}
