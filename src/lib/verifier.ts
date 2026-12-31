import type {
  BriefAnalysis,
  BriefField,
  ClientQuestion,
  DeliverableItem,
  ItemCategory,
  RequirementItem,
  ScopeReadiness,
  ValidationSummary,
} from "@/types/brief";
import type { RawLLMAnalysis } from "@/lib/schema";

/**
 * Normalizes whitespace for flexible matching while mapping indices back
 * to the original string.
 */
function buildNormalizedIndexMap(raw: string): {
  normalized: string;
  map: number[];
} {
  let normalized = "";
  const map: number[] = [];
  let prevWasSpace = true;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (/\s/.test(ch)) {
      if (!prevWasSpace) {
        normalized += " ";
        map.push(i);
        prevWasSpace = true;
      }
    } else {
      normalized += ch.toLowerCase();
      map.push(i);
      prevWasSpace = false;
    }
  }

  return { normalized: normalized.trimEnd(), map };
}

export function findExactOrNormalizedSpan(
  rawText: string,
  quote: string | null | undefined
): { start: number; end: number; matched: string } | null {
  if (!quote) return null;
  const cleaned = quote.trim();
  if (cleaned.length < 2) return null;

  // Pass 1: exact substring match
  const exactIdx = rawText.indexOf(cleaned);
  if (exactIdx !== -1) {
    return {
      start: exactIdx,
      end: exactIdx + cleaned.length,
      matched: rawText.slice(exactIdx, exactIdx + cleaned.length),
    };
  }

  // Pass 2: case-insensitive exact substring match
  const lowerIdx = rawText.toLowerCase().indexOf(cleaned.toLowerCase());
  if (lowerIdx !== -1) {
    return {
      start: lowerIdx,
      end: lowerIdx + cleaned.length,
      matched: rawText.slice(lowerIdx, lowerIdx + cleaned.length),
    };
  }

  // Pass 3: whitespace-normalized match mapped back to original char offsets
  const { normalized: normSource, map } = buildNormalizedIndexMap(rawText);
  const { normalized: normQuote } = buildNormalizedIndexMap(cleaned);
  if (!normQuote) return null;

  const normIdx = normSource.indexOf(normQuote);
  if (normIdx !== -1) {
    const start = map[normIdx];
    const lastMapIdx = normIdx + normQuote.length - 1;
    const end = (map[lastMapIdx] ?? start) + 1;
    if (start >= 0 && end <= rawText.length && end > start) {
      return { start, end, matched: rawText.slice(start, end) };
    }
  }

  return null;
}

const HEDGED_OR_NEGATED_PATTERNS: RegExp[] = [
  /\bmaybe\b/i,
  /\bmight\b/i,
  /\bprobably\b/i,
  /\bpossibly\b/i,
  /\bperhaps\b/i,
  /\btentatively\b/i,
  /\btentative\b/i,
  /\bnot sure\b/i,
  /\bif budget allows\b/i,
  /\bif possible\b/i,
  /\bif time allows\b/i,
  /\bdon't need\b/i,
  /\bdo not need\b/i,
  /\bdon't want\b/i,
  /\bno need for\b/i,
  /\bwithout\b/i,
  /\bavoid\b/i,
];

export function isHedgedOrNegated(text: string): boolean {
  return HEDGED_OR_NEGATED_PATTERNS.some((re) => re.test(text));
}

// Default vague-term rules (can be swapped with Jigar's src/lib/lexicon.ts on merge)
const DEFAULT_VAGUE_TERMS: Array<{
  pattern: RegExp;
  label: string;
  category: ItemCategory;
  detail: string;
}> = [
  {
    pattern: /\bmodern\b/gi,
    label: 'Vague style: "modern"',
    category: "DESIGN",
    detail: '"modern" is subjective — ask for 1–2 visual reference links.',
  },
  {
    pattern: /\bsimple\b/gi,
    label: 'Vague scope: "simple"',
    category: "DESIGN",
    detail: '"simple" does not specify page count, features, or animations.',
  },
  {
    pattern: /\bclean\b/gi,
    label: 'Vague style: "clean"',
    category: "DESIGN",
    detail: '"clean" is open to interpretation without layout references.',
  },
  {
    pattern: /\bsleek\b/gi,
    label: 'Vague style: "sleek"',
    category: "DESIGN",
    detail: '"sleek" does not define concrete visual guidelines.',
  },
  {
    pattern: /\b(asap|urgent|urgently|quickly|quick)\b/gi,
    label: "Undefined urgency",
    category: "TIMELINE",
    detail: "Relative urgency has no exact calendar launch date.",
  },
  {
    pattern: /\b(soon|later|eventually)\b/gi,
    label: "Unscheduled timing",
    category: "TIMELINE",
    detail: "No concrete date is set for delivery or asset handoff.",
  },
  {
    pattern: /\b(affordable|cheap|reasonable budget|low cost)\b/gi,
    label: "Undefined budget phrasing",
    category: "BUDGET",
    detail: "Subjective budget wording gives no numerical range or ceiling.",
  },
  {
    pattern: /\b(user[- ]friendly|intuitive|professional|premium)\b/gi,
    label: "Subjective quality term",
    category: "DESIGN",
    detail: "Quality adjectives cannot be measured without acceptance criteria.",
  },
  {
    pattern: /\blike (uber|airbnb|amazon|instagram|spotify|netflix)\b/gi,
    label: "Unscoped product comparison",
    category: "FEATURE",
    detail: "Comparing to a major platform hides dozens of unspoken features.",
  },
];

export function scanDefaultVagueTerms(rawText: string): RequirementItem[] {
  const results: RequirementItem[] = [];
  const seenSpans = new Set<string>();
  let idx = 1;

  for (const rule of DEFAULT_VAGUE_TERMS) {
    rule.pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = rule.pattern.exec(rawText)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const key = `${start}:${end}`;
      if (seenSpans.has(key)) continue;
      seenSpans.add(key);

      results.push({
        id: `lex-${idx++}`,
        category: rule.category,
        title: `${rule.label}`,
        detail: rule.detail,
        status: "UNCLEAR",
        exactQuote: rawText.slice(start, end),
        startIndex: start,
        endIndex: end,
        verification: "LEXICON_RULE",
        linkedQuestionId: null,
      });
    }
  }

  return results;
}

export function detectBasicContradictions(rawText: string): Array<{
  category: ItemCategory;
  title: string;
  detail: string;
  quote: string;
  start: number;
  end: number;
}> {
  const contradictions: Array<{
    category: ItemCategory;
    title: string;
    detail: string;
    quote: string;
    start: number;
    end: number;
  }> = [];

  // Conflicting budget amounts (e.g., "$500" and "$2000" or "₹10000" and "₹30000")
  const moneyMatches = [...rawText.matchAll(/(?:\$|₹|€|£)\s?\d[\d,]*(?:\.\d+)?k?/gi)];
  const distinctMoney = [...new Set(moneyMatches.map((m) => m[0].replace(/\s+/g, "").toLowerCase()))];
  if (distinctMoney.length >= 2 && moneyMatches[0]?.index !== undefined) {
    contradictions.push({
      category: "BUDGET",
      title: "Conflicting budget amounts",
      detail: `Multiple budget figures detected (${distinctMoney.join(" vs. ")}). Confirm the single approved ceiling.`,
      quote: moneyMatches[0][0],
      start: moneyMatches[0].index,
      end: moneyMatches[0].index + moneyMatches[0][0].length,
    });
  }

  // Conflicting page/screen counts (e.g., "3-page" and "8 pages")
  const qtyMatches = [...rawText.matchAll(/\b(\d+)[\s-]+(pages?|screens?|modules?)\b/gi)];
  const distinctQty = [...new Set(qtyMatches.map((m) => `${m[1]} ${m[2].toLowerCase().replace(/s$/, "")}`))];
  if (distinctQty.length >= 2 && qtyMatches[0]?.index !== undefined) {
    contradictions.push({
      category: "DELIVERABLE",
      title: "Conflicting scope quantity",
      detail: `Multiple quantities detected (${distinctQty.join(" vs. ")}). Confirm the final count.`,
      quote: qtyMatches[0][0],
      start: qtyMatches[0].index,
      end: qtyMatches[0].index + qtyMatches[0][0].length,
    });
  }

  return contradictions;
}

export function computeDefaultReadiness(items: RequirementItem[]): ScopeReadiness {
  const confirmedCount = items.filter((i) => i.status === "CONFIRMED").length;
  const unclearCount = items.filter((i) => i.status === "UNCLEAR").length;
  const missingCount = items.filter((i) => i.status === "MISSING").length;

  const total = confirmedCount + unclearCount + missingCount;
  const rawScore =
    total === 0
      ? 0
      : Math.round(((confirmedCount * 1.0 + unclearCount * 0.25) / total) * 100);
  const score = Math.max(0, Math.min(100, rawScore));

  let level: ScopeReadiness["level"] = "LOW";
  let summary = "Ask client before quoting — critical details remain open.";
  if (score >= 70 && missingCount <= 1) {
    level = "HIGH";
    summary = "Mostly clear — double-check remaining open points before kickoff.";
  } else if (score >= 40) {
    level = "MEDIUM";
    summary = "Partially clear — clarify flagged items to prevent scope creep.";
  }

  return { score, level, summary, confirmedCount, unclearCount, missingCount };
}

function buildBriefFieldsFromConfirmed(items: RequirementItem[]): BriefField[] {
  const byCategory = (cats: ItemCategory[]) =>
    items.filter((i) => i.status === "CONFIRMED" && cats.includes(i.category));

  const specs: Array<{ id: string; label: string; cats: ItemCategory[] }> = [
    {
      id: "bf-deliverable",
      label: "Project Deliverable & Features",
      cats: ["DELIVERABLE", "FEATURE"],
    },
    { id: "bf-design", label: "Visual Direction", cats: ["DESIGN"] },
    { id: "bf-timeline", label: "Target Deadline", cats: ["TIMELINE"] },
    {
      id: "bf-responsibility",
      label: "Content & Asset Ownership",
      cats: ["RESPONSIBILITY"],
    },
    { id: "bf-budget", label: "Budget Range", cats: ["BUDGET"] },
    {
      id: "bf-done",
      label: "Constraints & Definition of Done",
      cats: ["CONSTRAINT", "DONE_CRITERIA"],
    },
  ];

  return specs.map((spec) => {
    const matched = byCategory(spec.cats);
    if (matched.length === 0) {
      return {
        id: spec.id,
        label: spec.label,
        value: "To be confirmed",
        source: "TBC",
        sourceItemIds: [],
      };
    }
    return {
      id: spec.id,
      label: spec.label,
      value: matched.map((m) => m.title).join("; "),
      source: "CONFIRMED",
      sourceItemIds: matched.map((m) => m.id),
    };
  });
}

function buildDeliverables(items: RequirementItem[]): DeliverableItem[] {
  const confirmed = items
    .filter(
      (i) =>
        i.status === "CONFIRMED" &&
        (i.category === "DELIVERABLE" || i.category === "FEATURE")
    )
    .map((i, idx) => ({
      id: `del-c-${idx + 1}`,
      text: i.title,
      checked: true,
      source: "CONFIRMED" as const,
    }));

  const missing = items
    .filter(
      (i) =>
        i.status === "MISSING" &&
        (i.category === "DELIVERABLE" ||
          i.category === "DONE_CRITERIA" ||
          i.category === "RESPONSIBILITY")
    )
    .slice(0, 3)
    .map((i, idx) => ({
      id: `del-m-${idx + 1}`,
      text: `${i.title} (To be confirmed)`,
      checked: false,
      source: "TBC" as const,
    }));

  return [...confirmed, ...missing];
}

export function verifyAndAssembleAnalysis(
  rawText: string,
  llmOutput: RawLLMAnalysis,
  mode: BriefAnalysis["mode"] = "LLM_VERIFIED",
  notice?: string
): BriefAnalysis {
  let verifiedQuotes = 0;
  let downgradedQuotes = 0;
  let hedgedOrNegatedDemoted = 0;
  let contradictionsFound = 0;

  const verifiedItems: RequirementItem[] = llmOutput.items.map((raw, idx) => {
    const id = `item-${idx + 1}`;

    if (raw.status === "MISSING") {
      return {
        id,
        category: raw.category,
        title: raw.title,
        detail: raw.detail,
        status: "MISSING",
        exactQuote: null,
        startIndex: null,
        endIndex: null,
        verification: "NOT_APPLICABLE",
        linkedQuestionId: null,
      };
    }

    const span = findExactOrNormalizedSpan(rawText, raw.exactQuote);
    if (!span) {
      // Auto-downgrade any unverified/paraphrased/hallucinated quote!
      downgradedQuotes++;
      return {
        id,
        category: raw.category,
        title: raw.title,
        detail: `${raw.detail} (Auto-downgraded: cited phrase was not found verbatim in source text.)`,
        status: "MISSING",
        exactQuote: null,
        startIndex: null,
        endIndex: null,
        verification: "DOWNGRADED_UNVERIFIED",
        linkedQuestionId: null,
      };
    }

    verifiedQuotes++;

    // Guard: tentative, conditional, or negated quotes can never stay CONFIRMED
    if (raw.status === "CONFIRMED" && isHedgedOrNegated(span.matched)) {
      hedgedOrNegatedDemoted++;
      return {
        id,
        category: raw.category,
        title: raw.title,
        detail: `${raw.detail} (Demoted from Confirmed: phrase is tentative, conditional, or negated.)`,
        status: "UNCLEAR",
        exactQuote: span.matched,
        startIndex: span.start,
        endIndex: span.end,
        verification: "HEDGED_DEMOTED",
        linkedQuestionId: null,
      };
    }

    return {
      id,
      category: raw.category,
      title: raw.title,
      detail: raw.detail,
      status: raw.status,
      exactQuote: span.matched,
      startIndex: span.start,
      endIndex: span.end,
      verification: "VERIFIED",
      linkedQuestionId: null,
    };
  });

  // Merge deterministic vague-term lexicon detections (avoid duplicate spans)
  const lexiconItems = scanDefaultVagueTerms(rawText);
  const existingKeys = new Set(
    verifiedItems
      .filter((i) => i.startIndex !== null && i.endIndex !== null)
      .map((i) => `${i.startIndex}:${i.endIndex}`)
  );

  let vagueRulesFlagged = 0;
  for (const lex of lexiconItems) {
    const key = `${lex.startIndex}:${lex.endIndex}`;
    if (!existingKeys.has(key)) {
      verifiedItems.push(lex);
      existingKeys.add(key);
      vagueRulesFlagged++;
    }
  }

  // Detect basic cross-statement contradictions
  const contradictions = detectBasicContradictions(rawText);
  const extraQuestions: ClientQuestion[] = [];
  for (const [cIdx, c] of contradictions.entries()) {
    contradictionsFound++;
    const cid = `contra-${cIdx + 1}`;
    const qid = `q-contra-${cIdx + 1}`;
    verifiedItems.push({
      id: cid,
      category: c.category,
      title: c.title,
      detail: c.detail,
      status: "UNCLEAR",
      exactQuote: c.quote,
      startIndex: c.start,
      endIndex: c.end,
      verification: "CONTRADICTION_FLAG",
      linkedQuestionId: qid,
    });
    extraQuestions.push({
      id: qid,
      priority: "BLOCKER",
      topic: c.title,
      question: `Your message mentions conflicting details (${c.title.toLowerCase()}). Which value should we lock in?`,
      reason: c.detail,
      selected: true,
      linkedItemIds: [cid],
    });
  }

  const questions: ClientQuestion[] = [
    ...extraQuestions,
    ...llmOutput.questions.map((q, idx) => ({
      id: `q-${idx + 1}`,
      priority: q.priority,
      topic: q.topic,
      question: q.question,
      reason: q.reason,
      selected: idx < 6,
      linkedItemIds: [],
    })),
  ];

  const defaultExclusions = [
    "Copywriting and content creation (unless confirmed)",
    "Domain purchase and ongoing hosting fees",
    "Extra revision rounds beyond agreed cap",
    "Stock photo licensing and custom brand assets",
  ];
  const exclusions =
    llmOutput.exclusions.length > 0 ? llmOutput.exclusions : defaultExclusions;

  const readiness = computeDefaultReadiness(verifiedItems);
  const validationSummary: ValidationSummary = {
    verifiedQuotes,
    downgradedQuotes,
    vagueRulesFlagged,
    hedgedOrNegatedDemoted,
    contradictionsFound,
  };

  return {
    originalText: rawText,
    mode,
    notice,
    items: verifiedItems,
    questions,
    briefFields: buildBriefFieldsFromConfirmed(verifiedItems),
    deliverables: buildDeliverables(verifiedItems),
    exclusions,
    readiness,
    validationSummary,
    clarifications: [],
    analyzedAt: new Date().toISOString(),
  };
}
