import type { RequirementItem, ScopeReadiness } from "@/types/brief";

/**
 * Computes a deterministic 0–100 scope readiness score and summary from the
 * current set of verified/edited requirement items.
 *
 * Weighting matches the backend verifier baseline:
 * - CONFIRMED: 1.00
 * - UNCLEAR:   0.25
 * - MISSING:   0.00
 *
 * Unresolved contradictions cap the readiness level below HIGH so teams do
 * not issue fixed quotes over conflicting budget, quantity, or date claims.
 */
export function computeReadiness(items: RequirementItem[]): ScopeReadiness {
  const confirmedCount = items.filter((item) => item.status === "CONFIRMED").length;
  const unclearCount = items.filter((item) => item.status === "UNCLEAR").length;
  const missingCount = items.filter((item) => item.status === "MISSING").length;
  const contradictionCount = items.filter(
    (item) => item.verification === "CONTRADICTION_FLAG" && item.status !== "CONFIRMED"
  ).length;

  const total = confirmedCount + unclearCount + missingCount;
  if (total === 0) {
    return {
      score: 0,
      level: "LOW",
      summary: "No requirements detected yet — paste a project request to begin.",
      confirmedCount: 0,
      unclearCount: 0,
      missingCount: 0,
    };
  }

  const rawScore = Math.round(
    ((confirmedCount * 1.0 + unclearCount * 0.25) / total) * 100
  );
  const score = Math.max(0, Math.min(100, rawScore));

  let level: ScopeReadiness["level"] = "LOW";
  let summary = "Ask client before quoting — critical details remain open.";

  if (contradictionCount > 0) {
    level = score >= 40 ? "MEDIUM" : "LOW";
    summary =
      contradictionCount === 1
        ? "Resolve 1 conflicting requirement with the client before quoting."
        : `Resolve ${contradictionCount} conflicting requirements with the client before quoting.`;
  } else if (score >= 70 && missingCount <= 1) {
    level = "HIGH";
    summary = "Mostly clear — confirm remaining open points before kickoff.";
  } else if (score >= 40) {
    level = "MEDIUM";
    summary = "Partially clear — clarify flagged items to prevent scope creep.";
  }

  return {
    score,
    level,
    summary,
    confirmedCount,
    unclearCount,
    missingCount,
  };
}

interface ExclusionRule {
  pattern: RegExp;
  suggestion: string;
}

const CONTEXT_EXCLUSION_RULES: ExclusionRule[] = [
  {
    pattern: /\b(?:payment|checkout|stripe|razorpay|paypal|store|shop|e-?commerce|cart|subscription|invoice)\b/i,
    suggestion:
      "Payment gateway transaction fees, merchant account approval, and tax/accounting software setup",
  },
  {
    pattern: /\b(?:app|mvp|ios|android|mobile|play store|app store)\b/i,
    suggestion:
      "App Store / Play Store developer fees, store review delays, and future OS compatibility updates",
  },
  {
    pattern: /\b(?:login|auth|account|user|dashboard|admin|portal|role)\b/i,
    suggestion:
      "Enterprise SSO, custom multi-role permission matrices, and formal security audits (SOC 2 / GDPR)",
  },
  {
    pattern: /\b(?:seo|marketing|ads|analytics|social media|blog|newsletter|campaign)\b/i,
    suggestion:
      "Ongoing SEO retainers, paid advertising management, and recurring social media content creation",
  },
  {
    pattern: /\b(?:redesign|migrate|migration|revamp|rebuild|existing site|replace)\b/i,
    suggestion:
      "Legacy data migration, URL redirect audits beyond key pages, and cleanup of unformatted records",
  },
  {
    pattern: /\b(?:api|integration|crm|webhook|zapier|third[- ]party|whatsapp|sms|email)\b/i,
    suggestion:
      "Paid third-party API subscriptions, SMS/email delivery quotas, and external vendor outages",
  },
  {
    pattern: /\b(?:multi[- ]?language|translation|localization|i18n|hindi|spanish|french)\b/i,
    suggestion:
      "Professional human translation and regional legal copy beyond the primary launch language",
  },
];

/**
 * Returns realistic, non-duplicated Out-of-Scope exclusion suggestions
 * tailored to the raw request and current requirement audit items.
 */
export function suggestExclusions(
  text: string,
  items: RequirementItem[]
): string[] {
  const combinedContext = `${text}\n${items.map((i) => `${i.title} ${i.detail}`).join("\n")}`;

  const hasConfirmedCopy = items.some(
    (item) =>
      item.status === "CONFIRMED" &&
      /\b(?:copywriting|content writing|write copy|provide copy)\b/i.test(
        `${item.title} ${item.detail}`
      )
  );

  const hasConfirmedHosting = items.some(
    (item) =>
      item.status === "CONFIRMED" &&
      /\b(?:hosting|domain|deployment)\b/i.test(`${item.title} ${item.detail}`)
  );

  const hasConfirmedMaintenance = items.some(
    (item) =>
      item.status === "CONFIRMED" &&
      /\b(?:maintenance|ongoing support|retainer)\b/i.test(
        `${item.title} ${item.detail}`
      )
  );

  const suggestions: string[] = [];

  if (!hasConfirmedCopy) {
    suggestions.push(
      "Copywriting, menu/product text authoring, and brand messaging (unless explicitly quoted)"
    );
  }

  suggestions.push(
    "Stock photography licensing, custom illustrations, and on-site photo or video shoots"
  );

  if (!hasConfirmedHosting) {
    suggestions.push(
      "Domain registration, ongoing hosting fees, and paid SaaS/plugin renewals"
    );
  }

  suggestions.push(
    "Additional revision rounds beyond the agreed cap (billed at a separate change-order rate)"
  );

  for (const rule of CONTEXT_EXCLUSION_RULES) {
    if (rule.pattern.test(combinedContext)) {
      suggestions.push(rule.suggestion);
    }
  }

  if (!hasConfirmedMaintenance) {
    suggestions.push(
      "Post-launch feature additions, ongoing content updates, and support after the handover window"
    );
  }

  // Deduplicate and keep the list focused and readable
  return [...new Set(suggestions)].slice(0, 7);
}
