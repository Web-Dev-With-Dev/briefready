import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Check, CircleDashed, HelpCircle } from "lucide-react";

export type BriefState = "CONFIRMED" | "UNCLEAR" | "MISSING";

export const STATE_META: Record<
  BriefState,
  {
    label: string;
    bg: string;
    ink: string;
    icon: typeof Check;
  }
> = {
  CONFIRMED: {
    label: "Confirmed",
    bg: "bg-leaf",
    ink: "text-ink",
    icon: Check,
  },
  UNCLEAR: {
    label: "Unclear",
    bg: "bg-butter",
    ink: "text-ink",
    icon: HelpCircle,
  },
  MISSING: {
    label: "Missing",
    bg: "bg-coral",
    ink: "text-ink",
    icon: CircleDashed,
  },
};

export function StatusTag({
  state,
  label,
  className = "",
}: {
  state: BriefState;
  label?: string;
  className?: string;
}) {
  const meta = STATE_META[state];
  const Icon = meta.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${meta.bg} ${meta.ink} ${className}`}
    >
      <Icon size={13} strokeWidth={2.2} aria-hidden="true" />
      {label ?? meta.label}
    </span>
  );
}

export function PrimaryButton({
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex min-h-[52px] items-center justify-center gap-2 rounded-control bg-green px-6 text-sm font-semibold text-white shadow-soft transition-[background-color,transform] duration-150 hover:bg-green-hover active:scale-[0.98] disabled:opacity-60 ${className}`}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex min-h-[52px] items-center justify-center gap-2 rounded-control bg-white px-6 text-sm font-semibold text-ink shadow-soft transition-[background-color,transform] duration-150 hover:bg-mint active:scale-[0.98] disabled:opacity-60 ${className}`}
    >
      {children}
    </button>
  );
}

export function PaperCard({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`rounded-panel bg-white p-6 shadow-soft ${className}`}>
      {children}
    </div>
  );
}
