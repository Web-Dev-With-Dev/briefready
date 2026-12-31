"use client";

import { useEffect, useMemo, useRef } from "react";
import { CheckCircle2, CircleHelp, FileText, LockKeyhole } from "lucide-react";
import type { RequirementItem } from "@/types/brief";

export interface SourcePaneProps {
  originalText: string;
  items: RequirementItem[];
  activeItemId: string | null;
  onSelectItem: (itemId: string) => void;
}

type Segment = { start: number; end: number; item?: RequirementItem };

// Partition at quote boundaries. Selection takes precedence over a nested flag,
// and an unclear span takes precedence over an overlapping confirmation.
function segments(text: string, items: RequirementItem[], activeId: string | null) {
  const boundaries = new Set([0, text.length]);
  const spans = items.flatMap((item) => {
    const { startIndex: start, endIndex: end, exactQuote } = item;
    if (
      item.status === "MISSING" || !exactQuote || start === null || end === null ||
      start < 0 || end > text.length || text.slice(start, end) !== exactQuote
    ) return [];
    boundaries.add(start);
    boundaries.add(end);
    const priority = item.id === activeId ? 2 : item.status === "UNCLEAR" ? 1 : 0;
    return [{ start, end, item, priority }];
  });
  spans.sort((a, b) => b.priority - a.priority || (a.end - a.start) - (b.end - b.start));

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
  const viewer = useRef<HTMLParagraphElement>(null);
  const selected = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const container = viewer.current;
    const mark = selected.current;
    if (!container || !mark) return;
    const bounds = container.getBoundingClientRect();
    const quote = mark.getBoundingClientRect();
    if (quote.top < bounds.top || quote.bottom > bounds.bottom) {
      container.scrollTop += quote.top - bounds.top - 24;
    }
  }, [activeItemId]);

  return (
    <section aria-labelledby="original-heading" className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
        <h2 id="original-heading" className="flex items-center gap-2 font-semibold">
          <FileText aria-hidden="true" size={18} className="text-blue-600" /> Original request
        </h2>
        <span className="flex items-center gap-1.5 text-xs text-slate-500">
          <LockKeyhole aria-hidden="true" size={13} /> Read only
        </span>
      </div>
      <p ref={viewer} tabIndex={0} dir="auto" className="max-h-[40dvh] overflow-auto whitespace-pre-wrap p-5 leading-8 text-slate-800 lg:max-h-[calc(100dvh-13rem)]">
        {parts.map(({ start, end, item }) => {
          const text = originalText.slice(start, end);
          if (!item) return text;
          const active = item.id === activeItemId;
          const confirmed = item.status === "CONFIRMED";
          return (
            <span key={start} role="button" tabIndex={0} aria-pressed={active}
              ref={active ? selected : null}
              aria-label={`${text} — ${confirmed ? "Verified" : "Vague"} — ${item.title}`}
              title={item.title} onClick={() => onSelectItem(item.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelectItem(item.id);
                }
              }}
              className={`box-decoration-clone cursor-pointer rounded-sm border-b-2 py-0.5 hover:ring-2 hover:ring-blue-300 ${confirmed
                ? "border-emerald-600 bg-emerald-100" : "border-amber-600 bg-amber-100"
              } ${active ? "ring-2 ring-blue-500" : ""}`}>
              {text}
            </span>
          );
        })}
      </p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 px-5 py-4 text-sm">
        <span className="flex items-center gap-1.5 text-emerald-700">
          <CheckCircle2 aria-hidden="true" size={16} /> Verified
        </span>
        <span className="flex items-center gap-1.5 text-amber-700">
          <CircleHelp aria-hidden="true" size={16} /> Vague
        </span>
      </div>
    </section>
  );
}
