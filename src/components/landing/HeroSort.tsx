"use client";

import { useState } from "react";
import { Check, CircleDashed, HelpCircle } from "lucide-react";

type TrayKey = "ALL" | "CONFIRMED" | "UNCLEAR" | "MISSING";

export default function HeroSort() {
  const [selected, setSelected] = useState<TrayKey>("ALL");

  function toggle(key: Exclude<TrayKey, "ALL">) {
    setSelected((prev) => (prev === key ? "ALL" : key));
  }

  return (
    <div
      aria-label="Interactive sorting trays"
      className="rounded-panel bg-white/90 p-5 shadow-composer sm:p-8"
      style={{ backgroundColor: "rgba(255, 255, 255, 0.94)" }}
    >
      <div className="grid items-center gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Left: Calm paper message slip */}
        <div className="lg:col-span-5">
          <div className="paper-slip paper-slip-torn p-6 pb-8 transition-transform duration-200 hover:-rotate-1">
            <div className="mb-3 flex items-center justify-between border-b border-line pb-2.5">
              <span className="text-xs font-semibold text-ink-soft">
                Client message
              </span>
              <span className="text-xs font-medium text-ink-soft">
                WhatsApp
              </span>
            </div>
            <p className="font-quote text-lg leading-[1.75] text-ink">
              &ldquo;Can you build a{" "}
              <span
                className={`transition-opacity duration-200 ${
                  selected === "ALL" || selected === "UNCLEAR"
                    ? "mark-unclear opacity-100"
                    : "opacity-55"
                }`}
              >
                modern
              </span>{" "}
              website with a{" "}
              <span
                className={`transition-opacity duration-200 ${
                  selected === "ALL" || selected === "CONFIRMED"
                    ? "mark-confirmed opacity-100"
                    : "opacity-55"
                }`}
              >
                menu page
              </span>{" "}
              and contact form{" "}
              <span
                className={`transition-opacity duration-200 ${
                  selected === "ALL" || selected === "UNCLEAR"
                    ? "mark-unclear opacity-100"
                    : "opacity-55"
                }`}
              >
                ASAP
              </span>
              ?&rdquo;
            </p>
          </div>
        </div>

        {/* Right: Three spacious interactive sorting trays */}
        <div className="grid gap-3 sm:grid-cols-3 lg:col-span-7">
          <button
            type="button"
            aria-pressed={selected === "CONFIRMED"}
            onClick={() => toggle("CONFIRMED")}
            className={`flex min-h-[140px] flex-col justify-between rounded-tray bg-leaf p-5 text-left shadow-tray transition-transform duration-150 hover:-translate-y-1 ${
              selected === "CONFIRMED" ? "ring-2 ring-green" : ""
            }`}
          >
            <div className="flex items-center gap-2">
              <Check
                size={18}
                strokeWidth={2.5}
                className="text-ink"
                aria-hidden="true"
              />
              <span className="text-sm font-semibold text-ink">Confirmed</span>
            </div>
            <span className="mt-4 block w-full rounded-slip bg-white px-3 py-2 font-quote text-sm text-ink shadow-soft">
              menu page
            </span>
          </button>

          <button
            type="button"
            aria-pressed={selected === "UNCLEAR"}
            onClick={() => toggle("UNCLEAR")}
            className={`flex min-h-[140px] flex-col justify-between rounded-tray bg-butter p-5 text-left shadow-tray transition-transform duration-150 hover:-translate-y-1 ${
              selected === "UNCLEAR" ? "ring-2 ring-ink" : ""
            }`}
          >
            <div className="flex items-center gap-2">
              <HelpCircle
                size={18}
                strokeWidth={2.5}
                className="text-ink"
                aria-hidden="true"
              />
              <span className="text-sm font-semibold text-ink">Unclear</span>
            </div>
            <span className="mt-4 block w-full rounded-slip bg-white px-3 py-2 font-quote text-sm text-ink shadow-soft">
              modern, ASAP
            </span>
          </button>

          <button
            type="button"
            aria-pressed={selected === "MISSING"}
            onClick={() => toggle("MISSING")}
            className={`flex min-h-[140px] flex-col justify-between rounded-tray bg-coral p-5 text-left shadow-tray transition-transform duration-150 hover:-translate-y-1 ${
              selected === "MISSING" ? "ring-2 ring-ink" : ""
            }`}
          >
            <div className="flex items-center gap-2">
              <CircleDashed
                size={18}
                strokeWidth={2.5}
                className="text-ink"
                aria-hidden="true"
              />
              <span className="text-sm font-semibold text-ink">Missing</span>
            </div>
            <span className="mt-4 block w-full rounded-slip border border-dashed border-ink bg-white px-3 py-2 text-sm font-medium text-ink">
              Launch date
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
