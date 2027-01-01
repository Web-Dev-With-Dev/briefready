"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { SecondaryButton, StatusTag } from "@/components/ui";

interface EditableBriefSectionProps {
  onTryBakery: () => void;
}

export default function EditableBriefSection({
  onTryBakery,
}: EditableBriefSectionProps) {
  const [deliverables, setDeliverables] = useState([
    { id: "menu", label: "Menu page with categories", done: true },
    { id: "hours", label: "Store hours and map link", done: true },
    { id: "form", label: "Contact inquiry form", done: false },
  ]);
  const [dateOpen, setDateOpen] = useState(false);
  const [launchDate, setLaunchDate] = useState<string>("");

  const checkedCount = deliverables.filter((d) => d.done).length;
  const readiness = Math.round(
    ((checkedCount + (launchDate ? 1 : 0)) / (deliverables.length + 1)) * 100
  );
  const ringCircumference = 2 * Math.PI * 22;
  const ringOffset = ringCircumference * (1 - readiness / 100);

  function toggleDeliverable(id: string) {
    setDeliverables((list) =>
      list.map((d) => (d.id === id ? { ...d, done: !d.done } : d))
    );
  }

  return (
    <section className="bg-mint px-4 py-20 sm:px-6 lg:py-28">
      <div className="mx-auto grid max-w-[1280px] items-center gap-12 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-5">
          <h2 className="text-[clamp(2.25rem,5vw,3.5rem)] font-bold leading-[1.03] tracking-[-0.03em] text-ink">
            Edit every line without losing the source.
          </h2>
          <p className="mt-4 max-w-[50ch] text-base leading-[1.6] text-ink-soft">
            Toggle deliverables, pick a launch date to close an open gap, and
            watch the brief readiness update live.
          </p>
          <div className="mt-8">
            <SecondaryButton type="button" onClick={onTryBakery}>
              Try it with Bakery sample
            </SecondaryButton>
          </div>
        </div>

        <div className="rounded-panel bg-white p-6 shadow-composer sm:p-8 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
            <div>
              <h3 className="text-base font-semibold text-ink">
                Interactive brief sheet
              </h3>
              <span className="mt-1 inline-block rounded-full bg-mint px-3 py-0.5 text-xs font-semibold text-ink">
                Example
              </span>
            </div>

            {/* Live readiness ring */}
            <div className="flex items-center gap-3">
              <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
                <circle
                  cx="28"
                  cy="28"
                  r="22"
                  fill="none"
                  stroke="#E1EFEB"
                  strokeWidth="6"
                />
                <circle
                  cx="28"
                  cy="28"
                  r="22"
                  fill="none"
                  stroke="#0B5D3B"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  transform="rotate(-90 28 28)"
                  style={{ transition: "stroke-dashoffset 280ms ease-out" }}
                />
                <text
                  x="28"
                  y="32"
                  textAnchor="middle"
                  className="fill-ink text-[12px] font-bold"
                >
                  {readiness}%
                </text>
              </svg>
              <span className="text-xs font-semibold text-ink-soft">
                Readiness
              </span>
            </div>
          </div>

          <div className="divide-y divide-line">
            <div className="py-5">
              <p className="mb-3 text-xs font-semibold text-ink-soft">
                Deliverables
              </p>
              <ul className="space-y-2.5">
                {deliverables.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-pressed={item.done}
                      onClick={() => toggleDeliverable(item.id)}
                      className="flex w-full items-center gap-3 rounded-control bg-canvas px-4 py-3 text-left transition-colors hover:bg-mint"
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] transition-colors ${
                          item.done
                            ? "bg-green text-white"
                            : "border border-line bg-white"
                        }`}
                      >
                        {item.done && (
                          <Check size={13} strokeWidth={2.5} aria-hidden="true" />
                        )}
                      </span>
                      <span className="text-sm font-medium text-ink">
                        {item.label}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid gap-3 py-5 sm:grid-cols-[140px_1fr] sm:items-center">
              <span className="text-sm font-semibold text-ink-soft">
                Launch date
              </span>
              <div className="flex flex-wrap items-center justify-between gap-3">
                {launchDate ? (
                  <StatusTag state="CONFIRMED" label={launchDate} />
                ) : (
                  <span className="rounded-slip bg-coral px-3 py-1.5 text-sm font-semibold text-ink">
                    To be confirmed
                  </span>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {dateOpen && (
                    <input
                      type="date"
                      aria-label="Pick launch date"
                      value={launchDate}
                      onChange={(e) => {
                        setLaunchDate(e.target.value);
                        if (e.target.value) setDateOpen(false);
                      }}
                      className="min-h-[40px] rounded-control border border-line bg-canvas px-3 text-sm text-ink"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (launchDate) {
                        setLaunchDate("");
                        setDateOpen(false);
                      } else {
                        setDateOpen((v) => !v);
                      }
                    }}
                    className="min-h-[40px] rounded-control bg-green px-4 text-xs font-semibold text-white transition-colors hover:bg-green-hover"
                  >
                    {launchDate
                      ? "Reset gap"
                      : dateOpen
                      ? "Cancel"
                      : "Mark resolved"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
