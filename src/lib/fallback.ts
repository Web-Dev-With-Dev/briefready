import type { BriefAnalysis, ClarifyResponseBody } from "@/types/brief";
import type { RawLLMAnalysis } from "@/lib/schema";
import {
  findExactOrNormalizedSpan,
  isHedgedOrNegated,
  verifyAndAssembleAnalysis,
} from "@/lib/verifier";

/**
 * Deterministic rule-only fallback when LLM_API_KEY is missing,
 * rate-limited, or times out. Guarantees BriefReady never crashes.
 */
export function buildFallbackAnalysis(
  rawText: string,
  reason = "Running in Offline Rule-Only Fallback Mode (no live LLM response)."
): BriefAnalysis {
  const items: RawLLMAnalysis["items"] = [];
  const questions: RawLLMAnalysis["questions"] = [];

  const deliverableMatchers: Array<{ re: RegExp; title: string }> = [
    { re: /\b(landing page|website|web app|site|portfolio)\b/i, title: "Website / web deliverable" },
    { re: /\b(mobile app|ios app|android app|app)\b/i, title: "Mobile or software app" },
    { re: /\bcontact form\b/i, title: "Contact form" },
    { re: /\bmenu page\b/i, title: "Menu page" },
    { re: /\b(?:store|opening|business)\s+hours\b/i, title: "Store hours" },
    { re: /\bonline ordering\b/i, title: "Online ordering" },
    { re: /\blogin|auth|sign[- ]?up\b/i, title: "User login / authentication" },
    { re: /\bbooking|appointment|schedule\b/i, title: "Booking feature" },
    { re: /\bpayment|checkout|stripe|razorpay\b/i, title: "Payment integration" },
  ];

  for (const matcher of deliverableMatchers) {
    const match = rawText.match(matcher.re);
    if (match && match.index !== undefined) {
      const clauseStart = Math.max(0, match.index - 35);
      const clauseEnd = Math.min(rawText.length, match.index + match[0].length + 35);
      const clause = rawText.slice(clauseStart, clauseEnd);
      const hedged = isHedgedOrNegated(clause);

      items.push({
        category: matcher.title.includes("Website") || matcher.title.includes("app")
          ? "DELIVERABLE"
          : "FEATURE",
        title: matcher.title,
        detail: hedged
          ? "Mentioned conditionally or tentatively — confirm whether this is included in v1."
          : "Explicitly mentioned in the pasted request.",
        status: hedged ? "UNCLEAR" : "CONFIRMED",
        exactQuote: match[0],
      });
    }
  }

  // Always check core missing decisions in fallback mode
  if (!/\b\d+\s*(pages?|screens?)\b/i.test(rawText)) {
    items.push({
      category: "DELIVERABLE",
      title: "Page or screen count",
      detail: "Exact number of pages or screens is not stated.",
      status: "MISSING",
      exactQuote: null,
    });
    questions.push({
      priority: "BLOCKER",
      topic: "Scope Size",
      question: "How many exact pages or screens do you need in the first version?",
      reason: "Directly impacts effort, timeline, and pricing.",
    });
  }

  if (!/\b(\d{1,2}\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|\d{4}-\d{2}-\d{2}|\d+\s*(days?|weeks?|months?))\b/i.test(rawText)) {
    items.push({
      category: "TIMELINE",
      title: "Exact target deadline",
      detail: "No concrete launch date or timeline duration is specified.",
      status: "MISSING",
      exactQuote: null,
    });
    questions.push({
      priority: "BLOCKER",
      topic: "Timeline",
      question: "What specific calendar launch date are you targeting?",
      reason: "Prevents mismatch over urgency words like ASAP or soon.",
    });
  }

  if (!/\b(copy|text|photos?|images?|logo|content)\b/i.test(rawText)) {
    items.push({
      category: "RESPONSIBILITY",
      title: "Content & asset ownership",
      detail: "Not stated who provides copy, photos, and branding assets.",
      status: "MISSING",
      exactQuote: null,
    });
    questions.push({
      priority: "HIGH",
      topic: "Content Owner",
      question: "Will you provide the text copy, logo, and images, and when will they be ready?",
      reason: "Asset handoff delays are a top cause of missed deadlines.",
    });
  }

  if (!/(?:\$|₹|€|£)\s?\d+/.test(rawText)) {
    items.push({
      category: "BUDGET",
      title: "Budget range",
      detail: "No budget figure or ceiling is mentioned.",
      status: "MISSING",
      exactQuote: null,
    });
    questions.push({
      priority: "HIGH",
      topic: "Budget",
      question: "Do you have a target budget range or hard ceiling for the first version?",
      reason: "Aligns scope choices and prevents quoting outside the client's budget.",
    });
  }

  items.push({
    category: "DONE_CRITERIA",
    title: "Revision cap & definition of done",
    detail: "Acceptance criteria, hosting owner, and included revision rounds are unset.",
    status: "MISSING",
    exactQuote: null,
  });
  questions.push({
    priority: "HIGH",
    topic: "Definition of Done",
    question: "How will we know the project is complete (hosting/domain setup and number of revision rounds)?",
    reason: "Prevents open-ended revision loops at handoff.",
  });

  if (/\b(modern|simple|clean|sleek|premium)\b/i.test(rawText)) {
    questions.push({
      priority: "HIGH",
      topic: "Visual Style",
      question: "Could you share 1–2 reference websites or apps whose look matches what you have in mind?",
      reason: "Replaces subjective design adjectives with concrete examples.",
    });
  }

  return verifyAndAssembleAnalysis(
    rawText,
    { items, questions, exclusions: [] },
    "FALLBACK_RULES",
    reason
  );
}

export function buildFallbackClarify(replyText: string): ClarifyResponseBody {
  const cleaned = replyText.trim();
  const span = findExactOrNormalizedSpan(cleaned, cleaned);
  const hedged = isHedgedOrNegated(cleaned);

  return {
    verifiedQuoteInReply: span ? span.matched : cleaned,
    resolvedValue: cleaned,
    confidence: hedged ? "UNCLEAR" : "CONFIRMED",
    note: hedged
      ? "Verified in client reply, but wording appears tentative or conditional — confirm before locking."
      : "Verified verbatim from client reply (Rule-Only Fallback Mode).",
    mode: "FALLBACK_RULES",
  };
}
