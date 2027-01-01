"use client";

import { useState } from "react";
import { Check } from "lucide-react";

const PRIVACY_POINTS = [
  "Your text is sent for analysis and is not stored by us.",
  "Draft saving in your browser is off by default until you turn it on.",
  "Clear Workspace removes your edits, replies, and any local copy right away.",
];

export default function PrivacySection() {
  const [cleared, setCleared] = useState(false);

  return (
    <section id="privacy" className="bg-mint px-4 py-20 sm:px-6 lg:py-28">
      <div className="mx-auto max-w-[1280px]">
        <div className="grid items-center gap-10 rounded-panel bg-white p-8 shadow-soft sm:p-12 lg:grid-cols-12 lg:gap-16 lg:p-14">
          <div className="flex flex-col items-center gap-5 lg:col-span-5">
            <svg
              viewBox="0 0 320 260"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="h-auto w-full max-w-[300px]"
              role="img"
              aria-label="A paper note kept inside a closed desk drawer"
            >
              <rect
                x="36"
                y="42"
                width="248"
                height="176"
                rx="20"
                fill="#E1EFEB"
              />
              <rect
                x="58"
                y="70"
                width="204"
                height="92"
                rx="10"
                fill="#FFFFFF"
              />
              {/* Paper slip that shreds/drops smoothly when Clear is clicked */}
              <g
                style={{
                  transform: cleared
                    ? "translateY(58px) rotate(4deg)"
                    : "translateY(0px) rotate(-3deg)",
                  opacity: cleared ? 0 : 1,
                  transformOrigin: "160px 112px",
                  transition: "transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 320ms ease",
                }}
              >
                <rect
                  x="96"
                  y="54"
                  width="128"
                  height="96"
                  rx="6"
                  fill="#FFFFFF"
                />
                <line
                  x1="114"
                  y1="78"
                  x2="204"
                  y2="78"
                  stroke="#BFE5C4"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <line
                  x1="114"
                  y1="98"
                  x2="188"
                  y2="98"
                  stroke="#FFD76A"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <line
                  x1="114"
                  y1="118"
                  x2="162"
                  y2="118"
                  stroke="#FFB4A0"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
              </g>
              <rect
                x="52"
                y="128"
                width="216"
                height="72"
                rx="14"
                fill="#0B5D3B"
              />
              <rect
                x="130"
                y="156"
                width="60"
                height="12"
                rx="6"
                fill="#E1EFEB"
              />
            </svg>

            <button
              type="button"
              onClick={() => setCleared((v) => !v)}
              className="min-h-[44px] rounded-control bg-mint px-5 text-sm font-semibold text-ink transition-colors hover:bg-leaf"
            >
              {cleared ? "Put it back" : "Clear demo slip"}
            </button>
          </div>

          <div className="lg:col-span-7">
            <h2 className="text-[clamp(2.25rem,5vw,3.5rem)] font-bold leading-[1.03] tracking-[-0.03em] text-ink">
              Kept in your own tab.
            </h2>
            <p className="mt-4 max-w-[52ch] text-lg leading-[1.6] text-ink-soft">
              No accounts, no databases, and no hidden archive of pasted client
              messages.
            </p>
            <ul className="mt-8 space-y-4">
              {PRIVACY_POINTS.map((point) => (
                <li key={point} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-leaf text-ink">
                    <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                  </span>
                  <span className="text-base leading-[1.6] text-ink">
                    {point}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
