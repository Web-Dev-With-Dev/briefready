"use client";

import { useState } from "react";
import { Check, CircleDashed, HelpCircle, RotateCcw } from "lucide-react";
import { PrimaryButton } from "@/components/ui";

type TargetTray = "CONFIRMED" | "UNCLEAR";

interface Chip {
  id: string;
  label: string;
  answer: TargetTray;
  hint: string;
}

const CHIPS: Chip[] = [
  {
    id: "menu",
    label: "menu page",
    answer: "CONFIRMED",
    hint: "Concrete deliverable stated directly by the client.",
  },
  {
    id: "modern",
    label: "modern",
    answer: "UNCLEAR",
    hint: "Subjective adjective — ask for 1–2 reference websites.",
  },
  {
    id: "hours",
    label: "store hours",
    answer: "CONFIRMED",
    hint: "Specific page content clearly requested.",
  },
  {
    id: "asap",
    label: "ASAP",
    answer: "UNCLEAR",
    hint: "Urgent tone with no calendar deadline attached.",
  },
  {
    id: "contact",
    label: "contact form",
    answer: "CONFIRMED",
    hint: "Explicit functional feature named in the message.",
  },
  {
    id: "affordable",
    label: "affordable",
    answer: "UNCLEAR",
    hint: "No numerical budget range or ceiling specified.",
  },
];

export default function DragSortGame({
  onTryOwnMessage,
}: {
  onTryOwnMessage: () => void;
}) {
  const [sorted, setSorted] = useState<Record<string, TargetTray>>({});
  const [selectedChipId, setSelectedChipId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    kind: "ok" | "wrong";
    text: string;
  } | null>(null);

  const remaining = CHIPS.filter((c) => !sorted[c.id]);
  const confirmedChips = CHIPS.filter((c) => sorted[c.id] === "CONFIRMED");
  const unclearChips = CHIPS.filter((c) => sorted[c.id] === "UNCLEAR");
  const allDone = remaining.length === 0;

  function placeChip(chipId: string, tray: TargetTray) {
    const chip = CHIPS.find((c) => c.id === chipId);
    if (!chip || sorted[chipId]) return;

    if (chip.answer === tray) {
      setSorted((prev) => ({ ...prev, [chipId]: tray }));
      setSelectedChipId(null);
      setDraggingId(null);
      setFeedback({
        kind: "ok",
        text: `Sorted "${chip.label}" into ${tray === "CONFIRMED" ? "Confirmed" : "Unclear"}. ${chip.hint}`,
      });
    } else {
      setDraggingId(null);
      setFeedback({
        kind: "wrong",
        text: `Not quite — "${chip.label}" belongs in ${chip.answer === "CONFIRMED" ? "Confirmed" : "Unclear"}. ${chip.hint}`,
      });
    }
  }

  function resetGame() {
    setSorted({});
    setSelectedChipId(null);
    setDraggingId(null);
    setFeedback(null);
  }

  return (
    <section className="bg-mint px-4 py-20 sm:px-6 lg:py-28">
      <div className="mx-auto max-w-[1280px]">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-[58ch]">
            <h2 className="text-[clamp(2.25rem,5vw,4rem)] font-bold leading-[1.02] tracking-[-0.03em] text-ink">
              Can you spot what is vague?
            </h2>
            <p className="mt-4 text-lg leading-[1.6] text-ink-soft">
              Drag each phrase into the right tray — or click a phrase, then
              click a tray.
            </p>
          </div>
          <span className="rounded-full bg-white px-4 py-2 text-sm font-semibold tabular-nums text-ink shadow-soft">
            Sorted {CHIPS.length - remaining.length} of {CHIPS.length}
          </span>
        </div>

        {/* Unsorted chips pool */}
        {!allDone ? (
          <div className="mt-8 flex min-h-[76px] flex-wrap items-center gap-3 rounded-panel bg-white p-5 shadow-soft">
            {remaining.map((chip) => {
              const isSelected = selectedChipId === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  draggable
                  aria-pressed={isSelected}
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", chip.id);
                    setDraggingId(chip.id);
                    setSelectedChipId(chip.id);
                  }}
                  onDragEnd={() => setDraggingId(null)}
                  onClick={() =>
                    setSelectedChipId((prev) =>
                      prev === chip.id ? null : chip.id
                    )
                  }
                  className={`min-h-[44px] cursor-grab rounded-slip px-4 py-2 font-quote text-base font-medium shadow-soft transition-transform duration-150 hover:-translate-y-0.5 active:cursor-grabbing ${
                    isSelected
                      ? "bg-green text-white ring-2 ring-deep"
                      : "bg-canvas text-ink hover:bg-mint"
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="wma-step-in mt-8 flex flex-wrap items-center justify-between gap-4 rounded-panel bg-white p-6 shadow-composer">
            <div>
              <p className="text-xl font-bold text-ink">
                You sorted 6 of 6. Now try your own message.
              </p>
              <p className="mt-1 text-sm text-ink-soft">
                Paste any WhatsApp, email, or Slack request above to run the
                full check.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={resetGame}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-control bg-mint px-5 text-sm font-semibold text-ink transition-colors hover:bg-leaf"
              >
                <RotateCcw size={16} strokeWidth={2} aria-hidden="true" />
                Play again
              </button>
              <PrimaryButton type="button" onClick={onTryOwnMessage}>
                Try your own message
              </PrimaryButton>
            </div>
          </div>
        )}

        {/* Feedback line */}
        {feedback && (
          <p
            role="status"
            className={`mt-4 inline-block rounded-control px-4 py-2.5 text-sm font-semibold ${
              feedback.kind === "ok"
                ? "bg-leaf text-ink"
                : "bg-coral text-ink"
            }`}
          >
            {feedback.text}
          </p>
        )}

        {/* Three trays (entire tray is clickable when a chip is selected) */}
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {/* Confirmed tray */}
          <div
            role={selectedChipId ? "button" : undefined}
            tabIndex={selectedChipId ? 0 : undefined}
            onClick={() => {
              if (selectedChipId) placeChip(selectedChipId, "CONFIRMED");
            }}
            onKeyDown={(e) => {
              if (selectedChipId && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                placeChip(selectedChipId, "CONFIRMED");
              }
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const id = e.dataTransfer.getData("text/plain") || draggingId;
              if (id) placeChip(id, "CONFIRMED");
            }}
            className={`flex min-h-[210px] flex-col rounded-tray bg-leaf p-6 shadow-tray transition-transform ${
              selectedChipId
                ? "cursor-pointer ring-2 ring-green hover:-translate-y-0.5"
                : ""
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-base font-bold text-ink">
                <Check size={18} strokeWidth={2.5} aria-hidden="true" />
                Confirmed
              </span>
              {selectedChipId && (
                <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink shadow-soft">
                  Tap to drop
                </span>
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {confirmedChips.map((chip) => (
                <span
                  key={chip.id}
                  className="wma-chip-in rounded-slip bg-white px-3 py-1.5 font-quote text-sm text-ink shadow-soft"
                >
                  {chip.label}
                </span>
              ))}
            </div>
          </div>

          {/* Unclear tray */}
          <div
            role={selectedChipId ? "button" : undefined}
            tabIndex={selectedChipId ? 0 : undefined}
            onClick={() => {
              if (selectedChipId) placeChip(selectedChipId, "UNCLEAR");
            }}
            onKeyDown={(e) => {
              if (selectedChipId && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                placeChip(selectedChipId, "UNCLEAR");
              }
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const id = e.dataTransfer.getData("text/plain") || draggingId;
              if (id) placeChip(id, "UNCLEAR");
            }}
            className={`flex min-h-[210px] flex-col rounded-tray bg-butter p-6 shadow-tray transition-transform ${
              selectedChipId
                ? "cursor-pointer ring-2 ring-ink hover:-translate-y-0.5"
                : ""
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-base font-bold text-ink">
                <HelpCircle size={18} strokeWidth={2.5} aria-hidden="true" />
                Unclear
              </span>
              {selectedChipId && (
                <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink shadow-soft">
                  Tap to drop
                </span>
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {unclearChips.map((chip) => (
                <span
                  key={chip.id}
                  className="wma-chip-in rounded-slip bg-white px-3 py-1.5 font-quote text-sm text-ink shadow-soft"
                >
                  {chip.label}
                </span>
              ))}
            </div>
          </div>

          {/* Missing tray (fixed example) */}
          <div className="flex min-h-[210px] flex-col rounded-tray bg-coral p-6 shadow-tray">
            <span className="inline-flex items-center gap-2 text-base font-bold text-ink">
              <CircleDashed size={18} strokeWidth={2.5} aria-hidden="true" />
              Missing
            </span>
            <p className="mt-2 text-sm leading-snug text-ink">
              Already caught: details the client never mentioned stay locked
              until answered.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-slip border border-dashed border-ink bg-white px-3 py-1.5 text-sm font-medium text-ink">
                Launch date
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
