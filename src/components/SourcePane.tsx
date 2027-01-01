"use client";

import { useEffect, useMemo, useRef } from "react";
import { Check, FileText, HelpCircle, LockKeyhole } from "lucide-react";
import type { RequirementItem } from "@/types/brief";

export interface SourcePaneProps {
  originalText: string;
  items: RequirementItem[];
  activeItemId: string | null;
  onSelectItem: (itemId: string) => void;
}

type Segment = { start: number; end: number; item?: RequirementItem };

function segments(text: string, items: RequirementItem[], activeId: string | null) {
  const boundaries = new Set([0, text.length]);
  const spans = items.flatMap((item) => {
    const { startIndex: start, endIndex: end, exactQuote } = item;
    if (item.status === "MISSING" || !exactQuote || start === null || end === null || start < 0 || end > text.length || text.slice(start, end) !== exactQuote) return [];
    boundaries.add(start);
    boundaries.add(end);
    const priority = item.id === activeId ? 2 : item.status === "UNCLEAR" ? 1 : 0;
    return [{ start, end, item, priority }];
  });
  spans.sort((a, b) => b.priority - a.priority || a.end - a.start - (b.end - b.start));

  const points = [...boundaries].sort((a, b) => a - b);
  const parts: Segment[] = [];
  for (let i = 1; i < points.length; i++) {
    const start = points[i - 1];
    const end = points[i];
    const item = spans.find((span) => span.start <= start && span.end >= end)?.item;
    const previous = parts.at(-1);
    if (previous && previous.item === item) previous.end = end;
    else parts.push({ start, end, item });
  }
  return parts;
}

export default function SourcePane({ originalText, items, activeItemId, onSelectItem }: SourcePaneProps) {
  const parts = useMemo(() => segments(originalText, items, activeItemId), [originalText, items, activeItemId]);
  const selectedRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [activeItemId]);

  return (
    <section aria-labelledby="original-heading" className="rounded-panel bg-mint p-6 sm:p-7">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h2 id="original-heading" className="flex items-center gap-2 text-base font-semibold tracking-[-0.01em] text-ink">
          <FileText aria-hidden="true" size={18} className="text-green" />
          Original request
        </h2>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink-soft shadow-soft">
          <LockKeyhole aria-hidden="true" size={12} />
          Read only
        </span>
      </div>
      <p dir="auto" className="paper-slip wma-view-in whitespace-pre-wrap break-words p-5 font-quote text-[1.0625rem] leading-[1.85] text-ink sm:p-6">
        {parts.map(({ start, end, item }, index) => {
          const text = originalText.slice(start, end);
          if (!item) return text;
          const active = item.id === activeItemId;
          const confirmed = item.status === "CONFIRMED";
          return (
            <span
              key={start}
              role="button"
              tabIndex={0}
              aria-pressed={active}
              ref={active ? selectedRef : null}
              aria-label={`${text} — ${confirmed ? "Verified" : "Vague"} — ${item.title}`}
              title={item.title}
              onClick={() => onSelectItem(item.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelectItem(item.id);
                }
              }}
              style={{ animationDelay: `${Math.min(index * 45, 450)}ms` }}
              className={`wma-marker-sweep box-decoration-clone cursor-pointer transition-colors ${
                confirmed ? "mark-confirmed hover:ring-2 hover:ring-green/40" : "mark-unclear hover:ring-2 hover:ring-ink/30"
              } ${active ? "ring-2 ring-green ring-offset-2 ring-offset-white" : ""}`}
            >
              {text}
            </span>
          );
        })}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 px-1 text-xs font-semibold">
        <span className="inline-flex items-center gap-1.5 text-ink"><Check aria-hidden="true" size={14} className="text-green" />Verified quote</span>
        <span className="inline-flex items-center gap-1.5 text-ink"><HelpCircle aria-hidden="true" size={14} className="text-ink-soft" />Vague wording</span>
        <span className="font-medium text-ink-soft">Click any highlight to inspect</span>
      </div>
    </section>
  );
}
