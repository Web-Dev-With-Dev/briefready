import type {
  BriefAnalysis,
  ClientQuestion,
  DeliverableItem,
  MessageTone,
  QuestionPriority,
} from "@/types/brief";

const PRIORITY_ORDER: Record<QuestionPriority, number> = {
  BLOCKER: 0,
  HIGH: 1,
  MEDIUM: 2,
};

const SOURCE_LABEL: Record<DeliverableItem["source"], string> = {
  CONFIRMED: "Confirmed",
  TBC: "To be confirmed",
  USER_RESOLVED: "User-Resolved",
};

function safeText(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return "";
}

function collapseLines(value: unknown): string {
  return safeText(value).replace(/\s*\r?\n+\s*|\r+/g, " ").trim();
}

/**
 * Escapes Markdown/HTML control characters and collapses newlines so user text
 * cannot inject headings, links, images, HTML tags, or fake status items.
 */
function sanitizeMarkdownInline(value: unknown): string {
  return collapseLines(value)
    .replace(/\\/g, "\\\\")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\[/g, "\\[")
    .replace(/\]/g, "\\]")
    .replace(/`/g, "\\`")
    .replace(/\*/g, "\\*")
    .replace(/_/g, "\\_");
}

function sanitizeMarkdownBlockquote(value: unknown): string {
  const escaped = safeText(value)
    .replace(/\r\n?/g, "\n")
    .replace(/\\/g, "\\\\")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\[/g, "\\[")
    .replace(/\]/g, "\\]")
    .replace(/`/g, "\\`")
    .replace(/\*/g, "\\*")
    .replace(/_/g, "\\_");

  return escaped
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n");
}

function sortByPriority(questions: ClientQuestion[]): ClientQuestion[] {
  return [...questions].sort(
    (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
  );
}

export function formatChecklistText(deliverables: DeliverableItem[]): string {
  if (deliverables.length === 0) return "No deliverables listed yet.";

  return deliverables
    .map((item) => {
      const box = item.checked ? "[x]" : "[ ]";
      const text = collapseLines(item.text) || "Untitled deliverable";
      return `${box} ${text} (${SOURCE_LABEL[item.source]})`;
    })
    .join("\n");
}

/**
 * Formats selected client questions for direct sending.
 * Intentionally excludes internal reasons, item IDs, and verification labels.
 */
export function formatClientQuestions(
  questions: ClientQuestion[],
  tone: MessageTone
): string {
  const selected = sortByPriority(questions.filter((q) => q.selected));
  if (selected.length === 0) return "";

  if (tone === "FRIENDLY") {
    const body = selected
      .map(
        (q, index) =>
          `${index + 1}. [${q.priority}] ${collapseLines(q.topic)}: ${collapseLines(q.question)}`
      )
      .join("\n");

    return [
      "Hey! Thanks for sharing the project details. Before I lock in the final scope and quote, could you quickly confirm these points?",
      "",
      body,
      "",
      "No rush on fancy wording — short replies are totally fine. Thanks!",
    ].join("\n");
  }

  const body = selected
    .map(
      (q, index) =>
        `${index + 1}. [${q.priority}] ${collapseLines(q.topic)}\n   ${collapseLines(q.question)}`
    )
    .join("\n\n");

  return [
    "Subject: Quick clarification questions before finalizing your project brief",
    "",
    "Hello,",
    "",
    "Thank you for sending over your project request. To make sure our scope, timeline, and estimate are accurate, please clarify the following items:",
    "",
    body,
    "",
    "Once confirmed, I will update the project brief and share the finalized scope for sign-off.",
    "",
    "Best regards,",
  ].join("\n");
}

export function formatBriefMarkdown(analysis: BriefAnalysis): string {
  const v = analysis.validationSummary;
  const r = analysis.readiness;
  const modeLabel =
    analysis.mode === "LLM_VERIFIED"
      ? "LLM Verified"
      : "Deterministic Fallback Rules";

  const lines: string[] = [
    "# Project Brief (BriefReady)",
    "",
    `- **Scope Readiness:** ${r.score}% (${r.level}) — ${sanitizeMarkdownInline(r.summary)}`,
    `- **Analysis Mode:** ${modeLabel}`,
    `- **Counts:** ${r.confirmedCount} Confirmed | ${r.unclearCount} Unclear | ${r.missingCount} Missing`,
    `- **Verification Summary:** ${v.verifiedQuotes} verified, ${v.downgradedQuotes} downgraded, ${v.vagueRulesFlagged} vague rules flagged, ${v.hedgedOrNegatedDemoted} hedged demoted, ${v.contradictionsFound} contradictions`,
  ];

  const notice = sanitizeMarkdownInline(analysis.notice);
  if (notice) {
    lines.push(`- **Notice:** ${notice}`);
  }

  lines.push("", "## Brief Summary", "");
  if (analysis.briefFields.length === 0) {
    lines.push("_No brief fields generated._");
  } else {
    for (const field of analysis.briefFields) {
      const label = sanitizeMarkdownInline(field.label) || "Untitled field";
      const value = sanitizeMarkdownInline(field.value) || "To be confirmed";
      lines.push(`- **${label}:** ${value} _(${SOURCE_LABEL[field.source]})_`);
    }
  }

  lines.push("", "## Deliverables Checklist", "");
  if (analysis.deliverables.length === 0) {
    lines.push("_No deliverables listed._");
  } else {
    for (const item of analysis.deliverables) {
      const box = item.checked ? "x" : " ";
      const text = sanitizeMarkdownInline(item.text) || "Untitled deliverable";
      lines.push(`- [${box}] ${text} _(${SOURCE_LABEL[item.source]})_`);
    }
  }

  if (analysis.exclusions.length > 0) {
    lines.push(
      "",
      "## Suggested Out-of-Scope Exclusions (To Confirm)",
      "",
      "_Suggested exclusions to confirm with the client — not yet agreed scope._",
      ""
    );
    for (const exclusion of analysis.exclusions) {
      const clean = sanitizeMarkdownInline(exclusion);
      if (clean) lines.push(`- ${clean}`);
    }
  }

  if (analysis.clarifications.length > 0) {
    lines.push("", "## Client Clarification Log", "");
    analysis.clarifications.forEach((entry, index) => {
      const quote = entry.verifiedQuoteInReply
        ? `"${sanitizeMarkdownInline(entry.verifiedQuoteInReply)}"`
        : "No verbatim quote verified";
      const timestamp = sanitizeMarkdownInline(entry.createdAt);
      lines.push(
        `- **Clarification ${index + 1}**${timestamp ? ` (${timestamp})` : ""}`,
        `  - **Summary:** ${sanitizeMarkdownInline(entry.appliedSummary)}`,
        `  - **Client Reply:** ${sanitizeMarkdownInline(entry.replyText)}`,
        `  - **Verified Quote:** ${quote}`
      );
    });
  }

  lines.push(
    "",
    "## Original Client Request",
    "",
    sanitizeMarkdownBlockquote(analysis.originalText)
  );

  return lines.join("\n");
}
