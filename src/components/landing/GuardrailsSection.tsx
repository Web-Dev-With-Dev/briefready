"use client";

import { useEffect, useRef, useState } from "react";
import { StatusTag } from "@/components/ui";

const CHECKS = [
  {
    step: "1",
    title: "Vague wording",
    detail:
      'Flags subjective words like "modern", "simple", "ASAP", and "affordable".',
    quote: '"modern"',
    state: "UNCLEAR" as const,
  },
  {
    step: "2",
    title: "Exact quotes",
    detail:
      "Checks every quote character-for-character against the original request.",
    quote: '"website for our bakery"',
    state: "CONFIRMED" as const,
  },
  {
    step: "3",
    title: "Hedges and conflicts",
    detail:
      "Demotes tentative wishes and surfaces conflicting screen counts or budgets.",
    quote: '"maybe add online ordering if budget allows"',
    state: "UNCLEAR" as const,
  },
  {
    step: "4",
    title: "Unstated gaps",
    detail:
      'Missing scope stays strictly marked "To be confirmed" until answered.',
    quote: "Target launch date — not stated in message.",
    state: "MISSING" as const,
  },
];

export default function GuardrailsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(true);
  const [active, setActive] = useState(0);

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

  const tiltAnim = active % 2 === 0 ? "hiw-tilt-left" : "hiw-tilt-right";

  return (
    <section
      ref={sectionRef}
      id="features"
      className="bg-canvas px-4 py-20 sm:px-6 lg:py-28"
    >
      <div
        className={`mx-auto max-w-[1280px] transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          inView ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
        }`}
      >
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left: slip + active audit readout */}
          <div className="rounded-panel bg-mint p-6 sm:p-8 lg:col-span-6">
            <div key={active} className={`paper-slip ${tiltAnim} p-6`}>
              <div className="flex items-center justify-between border-b border-line pb-3">
                <span className="text-sm font-semibold text-ink">
                  Source slip
                </span>
                <StatusTag state={CHECKS[active].state} />
              </div>
              <p className="mt-4 font-quote text-lg leading-[1.75] text-ink">
                &ldquo;Can you build a{" "}
                <span className={active === 0 ? "mark-unclear" : ""}>
                  modern
                </span>{" "}
                <span className={active === 1 ? "mark-confirmed" : ""}>
                  website for our bakery
                </span>
                ? We&apos;d{" "}
                <span className={active === 2 ? "mark-unclear" : ""}>
                  maybe add online ordering if budget allows
                </span>
                .&rdquo;
              </p>
              {active === 3 && (
                <p className="mt-4 inline-flex rounded-slip bg-coral px-3 py-1.5 text-sm font-semibold text-ink">
                  To be confirmed
                </p>
              )}
            </div>
          </div>

          {/* Right: four clickable checks */}
          <div className="lg:col-span-6">
            <h2 className="text-[clamp(2.25rem,5vw,3.5rem)] font-bold leading-[1.03] tracking-[-0.03em] text-ink">
              Nothing gets added that the client did not say.
            </h2>
            <p className="mt-4 max-w-[54ch] text-base leading-[1.6] text-ink-soft">
              Every request passes through four deterministic checks, even when
              offline fallback rules handle the review.
            </p>
            <ol className="mt-8 space-y-3">
              {CHECKS.map((item, index) => {
                const isActive = active === index;
                return (
                  <li key={item.step}>
                    <button
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setActive(index)}
                      className={`flex w-full items-start gap-4 rounded-card p-4 text-left transition-colors duration-150 ${
                        isActive
                          ? "bg-white shadow-soft"
                          : "bg-transparent hover:bg-white/70"
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                          isActive
                            ? "bg-green text-white"
                            : "bg-mint text-ink"
                        }`}
                      >
                        {item.step}
                      </span>
                      <span>
                        <span className="block text-base font-semibold text-ink">
                          {item.title}
                        </span>
                        <span className="mt-0.5 block text-sm leading-[1.55] text-ink-soft">
                          {item.detail}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
