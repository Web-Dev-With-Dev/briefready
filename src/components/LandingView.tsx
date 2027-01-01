"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { SampleRequest } from "@/types/brief";
import ClosingBand from "./landing/ClosingBand";
import DragSortGame from "./landing/DragSortGame";
import EditableBriefSection from "./landing/EditableBriefSection";
import GuardrailsSection from "./landing/GuardrailsSection";
import HeroSection from "./landing/HeroSection";
import HowItWorksSection from "./landing/HowItWorksSection";
import PrivacySection from "./landing/PrivacySection";
import ScrollProgress from "./landing/ScrollProgress";
import SharingSection from "./landing/SharingSection";

export interface LandingViewProps {
  initialText: string;
  samples: SampleRequest[];
  isLoading: boolean;
  error: string | null;
  onSubmit: (text: string) => void;
  turnstileSlot?: ReactNode;
  trySampleSignal?: number;
}

export default function LandingView({
  initialText,
  samples,
  isLoading,
  error,
  onSubmit,
  turnstileSlot,
  trySampleSignal = 0,
}: LandingViewProps) {
  const [text, setText] = useState(initialText);
  const [feedback, setFeedback] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = mainRef.current;
    if (!root) return;
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      typeof IntersectionObserver === "undefined"
    ) {
      return;
    }

    const targets = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    const vh = window.innerHeight;
    targets.forEach((el) => {
      el.classList.add("wma-reveal");
      el.setAttribute(
        "data-inview",
        el.getBoundingClientRect().top < vh * 0.92 ? "true" : "false"
      );
    });

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute("data-inview", "true");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -24px 0px" }
    );

    targets.forEach((el) => {
      if (el.getAttribute("data-inview") === "false") observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const tooLong = text.length > 5000;
  const message = tooLong
    ? "Shorten your request to 5,000 characters or fewer."
    : (feedback ?? error);

  function replaceText(value: string) {
    setText(value);
    setFeedback(null);
    inputRef.current?.focus();
  }

  function focusComposer(sampleIndex?: number) {
    if (sampleIndex !== undefined && samples[sampleIndex]) {
      setText(samples[sampleIndex].text);
      setFeedback(null);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true });
    }, 350);
  }

  useEffect(() => {
    if (trySampleSignal > 0) {
      focusComposer(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trySampleSignal]);

  async function pasteFromClipboard() {
    try {
      const value = await navigator.clipboard.readText();
      if (value && inputRef.current && !inputRef.current.disabled) {
        replaceText(value);
      } else {
        setFeedback("Copy a client message first, then paste it here.");
      }
    } catch {
      setFeedback(
        "Clipboard access is unavailable. Paste directly into the text box."
      );
      inputRef.current?.focus();
    }
  }

  function handleSubmit() {
    if (isLoading || tooLong) return;
    if (text.trim().length < 10) {
      setFeedback("Enter at least 10 characters to analyze a request.");
      inputRef.current?.focus();
      return;
    }
    setFeedback(null);
    onSubmit(text);
  }

  return (
    <main ref={mainRef} id="main" className="landing">
      <ScrollProgress />
      <HeroSection
        text={text}
        samples={samples}
        isLoading={isLoading}
        message={message}
        tooLong={tooLong}
        inputRef={inputRef}
        turnstileSlot={turnstileSlot}
        onTextChange={(value) => {
          setText(value);
          setFeedback(null);
        }}
        onPaste={() => void pasteFromClipboard()}
        onClear={() => replaceText("")}
        onSelectSample={replaceText}
        onSubmit={handleSubmit}
      />
      <div data-reveal><HowItWorksSection /></div>
      <div data-reveal><DragSortGame onTryOwnMessage={() => focusComposer()} /></div>
      <div data-reveal><GuardrailsSection /></div>
      <div data-reveal><EditableBriefSection onTryBakery={() => focusComposer(0)} /></div>
      <div data-reveal><SharingSection /></div>
      <div data-reveal><PrivacySection /></div>
      <div data-reveal><ClosingBand onBackToRequest={() => focusComposer()} /></div>
    </main>
  );
}
