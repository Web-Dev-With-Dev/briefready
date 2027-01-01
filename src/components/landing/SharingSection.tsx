"use client";

import { useState } from "react";
import { StatusTag } from "@/components/ui";

type SharingTab = "tone" | "reply" | "export";

const TABS: Array<{ id: SharingTab; label: string }> = [
  { id: "tone", label: "Message tone" },
  { id: "reply", label: "Reply re-check" },
  { id: "export", label: "Export" },
];

export default function SharingSection() {
  const [activeTab, setActiveTab] = useState<SharingTab>("tone");
  const [tone, setTone] = useState<"FRIENDLY" | "FORMAL">("FRIENDLY");

  return (
    <section className="bg-canvas px-4 py-20 sm:px-6 lg:py-28">
      <div className="mx-auto max-w-[1280px]">
        <div className="max-w-[60ch]">
          <h2 className="text-[clamp(2.25rem,5vw,3.5rem)] font-bold leading-[1.03] tracking-[-0.03em] text-ink">
            Ready to share once the brief is clear.
          </h2>
          <p className="mt-4 text-lg leading-[1.6] text-ink-soft">
            Switch between friendly chat and formal email, check incoming client
            replies, or export Markdown and PDF.
          </p>
        </div>

        <div className="mt-10 rounded-panel bg-white p-6 shadow-soft sm:p-8 lg:p-10">
          <div
            role="tablist"
            aria-label="Sharing options"
            className="inline-flex flex-wrap gap-2 rounded-control bg-mint p-1.5"
          >
            {TABS.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`sharing-tab-${tab.id}`}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  aria-controls={`sharing-panel-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-10 rounded-[8px] px-4 text-sm font-semibold transition-colors ${
                    isSelected
                      ? "bg-green text-white shadow-soft"
                      : "text-ink-soft hover:text-ink"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div
            role="tabpanel"
            id={`sharing-panel-${activeTab}`}
            aria-labelledby={`sharing-tab-${activeTab}`}
            className="mt-8"
          >
            {activeTab === "tone" && (
              <div key="tone" className="wma-step-in grid items-start gap-8 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h3 className="text-xl font-bold text-ink">
                    Friendly or formal in one switch
                  </h3>
                  <p className="mt-2 text-base leading-[1.6] text-ink-soft">
                    Copy a short message for WhatsApp and Slack, or switch to a
                    structured email with a subject line.
                  </p>
                  <div
                    role="group"
                    aria-label="Tone switch"
                    className="mt-6 inline-flex rounded-control bg-mint p-1"
                  >
                    <button
                      type="button"
                      aria-pressed={tone === "FRIENDLY"}
                      onClick={() => setTone("FRIENDLY")}
                      className={`min-h-10 rounded-[8px] px-4 text-sm font-semibold transition-colors ${
                        tone === "FRIENDLY"
                          ? "bg-green text-white"
                          : "text-ink-soft hover:text-ink"
                      }`}
                    >
                      Friendly
                    </button>
                    <button
                      type="button"
                      aria-pressed={tone === "FORMAL"}
                      onClick={() => setTone("FORMAL")}
                      className={`min-h-10 rounded-[8px] px-4 text-sm font-semibold transition-colors ${
                        tone === "FORMAL"
                          ? "bg-green text-white"
                          : "text-ink-soft hover:text-ink"
                      }`}
                    >
                      Formal
                    </button>
                  </div>
                </div>

                <div key={tone} className="wma-chip-in rounded-card bg-canvas p-6 lg:col-span-7">
                  <p className="mb-3 text-xs font-semibold text-ink-soft">
                    {tone === "FRIENDLY" ? "Chat bubble" : "Email draft"}
                  </p>
                  {tone === "FRIENDLY" ? (
                    <p className="rounded-card rounded-tl-sm bg-leaf/65 px-5 py-4 text-base leading-[1.65] text-ink">
                      Hey! Quick check before I lock the scope:
                      <br />
                      1. Timeline: What exact launch date do you mean by
                      &ldquo;ASAP&rdquo;?
                      <br />
                      2. Visual style: Can you share 1–2 sites that feel
                      &ldquo;modern&rdquo; to you?
                    </p>
                  ) : (
                    <div className="space-y-3 rounded-control bg-white p-5 text-base leading-[1.65] text-ink shadow-soft">
                      <p className="text-sm font-semibold text-ink-soft">
                        Subject: Quick clarification questions
                      </p>
                      <p>
                        Hello, to finalize your brief and estimate accurately:
                        <br />
                        1. Timeline: What target launch date do you mean by
                        &ldquo;ASAP&rdquo;?
                        <br />
                        2. Design scope: Please share 1–2 reference sites.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "reply" && (
              <div key="reply" className="wma-step-in grid items-start gap-8 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h3 className="text-xl font-bold text-ink">
                    Verify answers without overwriting the source
                  </h3>
                  <p className="mt-2 text-base leading-[1.6] text-ink-soft">
                    Paste a client&apos;s reply on any open question. BriefReady
                    checks the exact quote in their reply and logs the update
                    separately.
                  </p>
                </div>

                <div className="space-y-4 rounded-card bg-canvas p-6 lg:col-span-7">
                  <div className="border-b border-line pb-4">
                    <p className="text-xs font-semibold text-ink-soft">
                      Client reply
                    </p>
                    <p className="mt-1.5 font-quote text-lg leading-[1.6] text-ink">
                      &ldquo;We want to launch by{" "}
                      <span className="mark-confirmed">20 January 2027</span>
                      .&rdquo;
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        Target deadline updated
                      </p>
                      <p className="text-sm text-ink-soft">
                        Launch target: 20 January 2027
                      </p>
                    </div>
                    <StatusTag state="CONFIRMED" />
                  </div>
                </div>
              </div>
            )}

            {activeTab === "export" && (
              <div key="export" className="wma-step-in grid items-start gap-8 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h3 className="text-xl font-bold text-ink">
                    Clean Markdown or one-page PDF
                  </h3>
                  <p className="mt-2 text-base leading-[1.6] text-ink-soft">
                    Copy sanitized Markdown for your docs, export the
                    deliverables checklist, or print a clean A4 brief with a
                    SHA-256 verification digest.
                  </p>
                </div>

                <div className="rounded-card bg-canvas p-6 lg:col-span-7">
                  <div className="mb-3 flex items-center justify-between border-b border-line pb-3">
                    <span className="text-sm font-semibold text-ink">
                      brief.md
                    </span>
                    <span className="text-xs font-medium text-ink-soft">
                      Markdown · A4 PDF
                    </span>
                  </div>
                  <pre className="overflow-x-auto font-mono text-sm leading-relaxed text-ink-soft">
                    {`# Project Scope Brief
## Deliverables
- [x] Menu page, store hours, contact form
## Open items
- [ ] Target launch date (To be confirmed)`}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
