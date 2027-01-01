"use client";

import BriefReadyMark from "@/components/BriefReadyMark";

interface ClosingBandProps {
  onBackToRequest: () => void;
}

export default function ClosingBand({ onBackToRequest }: ClosingBandProps) {
  return (
    <section className="relative overflow-hidden bg-deep text-white">
      {/* Rich emerald fluted-glass footer backdrop */}
      <img
        src="/images/footer-bg.jpg"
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
            "linear-gradient(180deg, rgba(6, 66, 42, 0.56) 0%, rgba(6, 66, 42, 0.66) 55%, rgba(6, 66, 42, 0.88) 100%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1280px] px-4 py-24 text-center sm:px-6 lg:py-32">
        <h2 className="mx-auto max-w-[16ch] text-[clamp(2.5rem,6vw,4.5rem)] font-bold leading-[0.98] tracking-[-0.03em] text-white">
          Have a vague message waiting?
        </h2>
        <p className="mx-auto mt-5 max-w-[46ch] text-lg leading-[1.6] text-mint">
          Paste it once and see what is confirmed, unclear, and still missing.
        </p>
        <div className="mt-9">
          <button
            type="button"
            onClick={onBackToRequest}
            className="inline-flex min-h-[52px] items-center justify-center rounded-control bg-white px-7 text-sm font-semibold text-deep shadow-composer transition-[background-color,transform] duration-150 hover:bg-mint active:scale-[0.98]"
          >
            Back to request box
          </button>
        </div>
      </div>

      <footer
        className="relative z-10 border-t"
        style={{
          borderColor: "rgba(255, 255, 255, 0.22)",
          backgroundColor: "rgba(6, 66, 42, 0.68)",
        }}
      >
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-6 px-4 py-8 text-sm text-white sm:px-6">
          <div className="flex flex-wrap items-center gap-4">
            <a
              href="/"
              aria-label="BriefReady home"
              className="inline-flex items-center rounded-control transition-transform duration-150 hover:scale-[1.04]"
            >
              <BriefReadyMark size={34} variant="inverted" />
            </a>
            <span className="text-white">
              Built by Team 403 Forbidden for CodeAtScale
            </span>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-6">
            <a
              href="#how-it-works"
              className="font-medium text-white underline-offset-4 hover:underline"
            >
              How it works
            </a>
            <a
              href="#features"
              className="font-medium text-white underline-offset-4 hover:underline"
            >
              Guardrails
            </a>
            <a
              href="#privacy"
              className="font-medium text-white underline-offset-4 hover:underline"
            >
              Privacy
            </a>
          </nav>
        </div>
      </footer>
    </section>
  );
}
