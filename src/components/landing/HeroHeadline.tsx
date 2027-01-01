"use client";

import { useEffect, useState } from "react";

const PHRASES = [
  {
    text: "clear briefs.",
    gradient: "linear-gradient(100deg, #06422A 0%, #0B5D3B 50%, #1E8759 100%)",
    cursor: "#0B5D3B",
  },
  {
    text: "verified scope.",
    gradient: "linear-gradient(100deg, #0B5D3B 0%, #1B7D4F 50%, #3BA36E 100%)",
    cursor: "#1B7D4F",
  },
  {
    text: "honest quotes.",
    gradient: "linear-gradient(100deg, #6E4200 0%, #A86800 50%, #D99400 100%)",
    cursor: "#A86800",
  },
  {
    text: "zero guesses.",
    gradient: "linear-gradient(100deg, #7A2416 0%, #B5402A 50%, #DC684E 100%)",
    cursor: "#B5402A",
  },
] as const;

type HighlightKey = "none" | "confirmed" | "unclear" | "missing";

export default function HeroHeadline() {
  const [index, setIndex] = useState(0);
  const [activeWord, setActiveWord] = useState<HighlightKey>("none");
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reduced) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % PHRASES.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [reduced]);

  const current = PHRASES[index];

  return (
    <div className="mx-auto max-w-[960px] text-center">
      <h1 className="text-balance text-[clamp(2.9rem,6.4vw,5.4rem)] font-bold leading-[1.02] tracking-[-0.04em] text-ink">
        <span className="hero-anim-line block">
          Turn messy client messages
        </span>
        <span className="hero-anim-line mt-1 flex flex-wrap items-baseline justify-center gap-x-[0.22em]">
          <span>into</span>
          <button
            type="button"
            onClick={() => setIndex((i) => (i + 1) % PHRASES.length)}
            title="Click to cycle outcome"
            className="group relative inline-flex cursor-pointer items-center gap-[0.06em] rounded-md px-0.5 text-left font-bold tracking-[-0.04em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green focus-visible:ring-offset-4"
          >
            <span
              key={current.text}
              className="wma-word-swap inline-block pb-1"
              style={{
                background: current.gradient,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              {current.text}
            </span>
            {/* Matching thin pulsing accent cursor */}
            <span
              aria-hidden="true"
              className="inline-block h-[0.76em] w-[3px] shrink-0 animate-pulse rounded-full transition-colors duration-300"
              style={{ backgroundColor: current.cursor }}
            />
          </button>
        </span>
      </h1>

      {/* Interactive subtitle: hover or tap any phrase to preview its real BriefReady state */}
      <p className="hero-anim-line mx-auto mt-7 max-w-[58ch] text-lg font-medium leading-[1.7] text-ink sm:text-xl">
        Paste one message to{" "}
        <button
          type="button"
          onMouseEnter={() => setActiveWord("confirmed")}
          onMouseLeave={() => setActiveWord("none")}
          onFocus={() => setActiveWord("confirmed")}
          onBlur={() => setActiveWord("none")}
          onClick={() =>
            setActiveWord((w) => (w === "confirmed" ? "none" : "confirmed"))
          }
          className={`inline rounded-md px-1 font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green ${
            activeWord === "confirmed"
              ? "bg-leaf text-ink"
              : "underline decoration-green/50 decoration-2 underline-offset-4 hover:bg-leaf"
          }`}
        >
          verify confirmed scope
        </button>
        ,{" "}
        <button
          type="button"
          onMouseEnter={() => setActiveWord("unclear")}
          onMouseLeave={() => setActiveWord("none")}
          onFocus={() => setActiveWord("unclear")}
          onBlur={() => setActiveWord("none")}
          onClick={() =>
            setActiveWord((w) => (w === "unclear" ? "none" : "unclear"))
          }
          className={`inline rounded-md px-1 font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green ${
            activeWord === "unclear"
              ? "bg-butter text-ink"
              : "underline decoration-wavy decoration-[#8A5200]/70 decoration-[1.5px] underline-offset-4 hover:bg-butter"
          }`}
        >
          flag vague wording
        </button>
        , and{" "}
        <button
          type="button"
          onMouseEnter={() => setActiveWord("missing")}
          onMouseLeave={() => setActiveWord("none")}
          onFocus={() => setActiveWord("missing")}
          onBlur={() => setActiveWord("none")}
          onClick={() =>
            setActiveWord((w) => (w === "missing" ? "none" : "missing"))
          }
          className={`inline rounded-md px-1 font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green ${
            activeWord === "missing"
              ? "bg-coral text-ink"
              : "underline decoration-dashed decoration-[#A33726]/70 decoration-2 underline-offset-4 hover:bg-coral"
          }`}
        >
          draft open questions
        </button>
        .
      </p>
    </div>
  );
}
