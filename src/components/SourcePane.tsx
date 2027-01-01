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
    <section aria-labelledby="original-heading" className="rounded-3xl bg-[#F0F4F9] p-6 sm:p-7">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h2 id="original-heading" className="flex items-center gap-2 text-base font-semibold tracking-[-0.01em] text-[#1F1F1F]">
          <FileText aria-hidden="true" size={18} className="text-[#0B57D0]" />
          Original request
        </h2>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-medium text-[#5F6368]">
          <LockKeyhole aria-hidden="true" size={12} />
          Read only
        </span>
      </div>
      <p dir="auto" className="whitespace-pre-wrap break-words rounded-2xl bg-white p-5 text-[15.5px] leading-[1.85] text-[#1F1F1F] sm:p-6">
        {parts.map(({ start, end, item }) => {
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
              className={`box-decoration-clone cursor-pointer rounded-[3px] border-b-[1.5px] px-[2px] transition-colors hover:ring-2 hover:ring-[#D3E3FD] ${
                confirmed ? "border-[#146C2E]/65 bg-[#E6F4EA]/75 hover:bg-[#CEEAD6]/70" : "border-[#B06000]/75 bg-[#FEF7E0] hover:bg-[#FDE293]/70"
              } ${active ? "ring-2 ring-[#0B57D0] ring-offset-1 ring-offset-white" : ""}`}
            >
              {text}
            </span>
          );
        })}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 px-1 text-xs font-medium">
        <span className="inline-flex items-center gap-1.5 text-[#146C2E]"><CheckCircle2 aria-hidden="true" size={14} />Verified quote</span>
        <span className="inline-flex items-center gap-1.5 text-[#B06000]"><CircleHelp aria-hidden="true" size={14} />Vague wording</span>
        <span className="text-[#5F6368]">Click any highlight to inspect</span>
      </div>
    </section>
  );
}
