import type { ItemCategory, RequirementItem } from "@/types/brief";

interface LexiconRule {
  pattern: RegExp;
  label: string;
  category: ItemCategory;
  detail: (quote: string) => string;
}

/**
 * Curated deterministic lexicon of subjective, ambiguous, or unscheduled
 * client wording that frequently hides unspoken scope risk.
 *
 * Longer multi-word phrases are deduplicated against shorter overlapping
 * hits in `detectVagueTerms` so the UI never shows redundant flags on the
 * same span.
 */
const VAGUE_TERM_RULES: LexiconRule[] = [
  // --- Unscoped platform comparisons ---
  {
    pattern:
      /\b(?:like|similar to)\s+(?:uber|airbnb|amazon|instagram|spotify|netflix|stripe|notion|shopify|apple|twitter|facebook|tiktok|youtube|whatsapp|slack|figma)\b/gi,
    label: "Unscoped product comparison",
    category: "FEATURE",
    detail: (q) =>
      `"${q}" compares this build to a mature platform with dozens of unspoken features. Ask which 2–3 core workflows are actually needed for v1.`,
  },

  // --- Design & subjective visual quality ---
  {
    pattern: /\bmake it pop\b/gi,
    label: "Subjective visual request",
    category: "DESIGN",
    detail: (q) =>
      `"${q}" gives no concrete visual direction (color contrast, motion, or layout hierarchy). Ask for 1–2 reference screens.`,
  },
  {
    pattern: /\bvisually appealing\b/gi,
    label: "Subjective quality term",
    category: "DESIGN",
    detail: (q) =>
      `"${q}" cannot be tested objectively. Ask the client for visual examples or brand guidelines to anchor sign-off.`,
  },
  {
    pattern: /\beye[- ]catching\b/gi,
    label: "Subjective visual request",
    category: "DESIGN",
    detail: (q) =>
      `"${q}" means different things to every stakeholder. Clarify whether this means bold color, photography, or motion.`,
  },
  {
    pattern: /\b(?:user[- ]friendly|easy to use|intuitive)\b/gi,
    label: "Unmeasured usability goal",
    category: "DESIGN",
    detail: (q) =>
      `"${q}" is subjective without concrete user flows or acceptance criteria. Define the primary task users must complete smoothly.`,
  },
  {
    pattern: /\bmodern\b/gi,
    label: 'Vague style: "modern"',
    category: "DESIGN",
    detail: (q) =>
      `"${q}" is subjective and can mean minimal, editorial, bold, or heavily animated. Ask for 1–2 reference websites.`,
  },
  {
    pattern: /\bsimple\b/gi,
    label: 'Vague scope: "simple"',
    category: "DESIGN",
    detail: (q) =>
      `"${q}" hides page count, feature depth, and interaction complexity. Confirm the exact list of screens and features.`,
  },
  {
    pattern: /\bclean\b/gi,
    label: 'Vague style: "clean"',
    category: "DESIGN",
    detail: (q) =>
      `"${q}" is open to interpretation without typography, spacing, or layout benchmarks. Request visual references.`,
  },
  {
    pattern: /\bsleek\b/gi,
    label: 'Vague style: "sleek"',
    category: "DESIGN",
    detail: (q) =>
      `"${q}" does not define palette, typography, or animation expectations. Ask for an example product they like.`,
  },
  {
    pattern: /\bminimal(?:ist)?\b/gi,
    label: "Vague style direction",
    category: "DESIGN",
    detail: (q) =>
      `"${q}" can mean fewer features or just lighter visual styling. Confirm whether scope is reduced or only the aesthetic.`,
  },
  {
    pattern:
      /\b(?:aesthetic|beautiful|pretty|nice|cool|fresh|trendy|stylish|stunning|polished|wow factor)\b/gi,
    label: "Subjective design adjective",
    category: "DESIGN",
    detail: (q) =>
      `"${q}" is taste-dependent and creates revision risk. Tie visual approval to agreed moodboard or reference links.`,
  },
  {
    pattern: /\b(?:professional|premium|luxur(?:y|ious)|high[- ]end)\b/gi,
    label: "Subjective quality tier",
    category: "DESIGN",
    detail: (q) =>
      `"${q}" raises expectations around copy, photography, and polish without specifying them. Confirm what assets and review rounds are included.`,
  },
  {
    pattern: /\b(?:seamless|smooth)\b/gi,
    label: "Unmeasured experience goal",
    category: "DESIGN",
    detail: (q) =>
      `"${q}" implies performance, animations, or zero-friction integrations that are not specified. Define exact user flow expectations.`,
  },

  // --- Timeline & urgency ---
  {
    pattern: /\b(?:tight deadline|fast turnaround|quick turnaround|right away)\b/gi,
    label: "Undefined urgency",
    category: "TIMELINE",
    detail: (q) =>
      `"${q}" sets urgency without a calendar date or milestone schedule. Confirm the exact launch date and whether rush fees apply.`,
  },
  {
    pattern: /\b(?:no rush|whenever|in a bit|shortly)\b/gi,
    label: "Open-ended schedule",
    category: "TIMELINE",
    detail: (q) =>
      `"${q}" leaves delivery dates undefined, risking stalled feedback and asset delays. Set a target review and launch window.`,
  },
  {
    pattern: /\b(?:asap|urgent(?:ly)?|quickly|quick|fast|rush|yesterday)\b/gi,
    label: "Undefined urgency",
    category: "TIMELINE",
    detail: (q) =>
      `"${q}" carries no calendar deadline or timezone. Confirm the exact target launch date and what constitutes v1 on that date.`,
  },
  {
    pattern: /\b(?:soon|later|eventually)\b/gi,
    label: "Unscheduled timing",
    category: "TIMELINE",
    detail: (q) =>
      `"${q}" leaves delivery or asset handoff unscheduled. Confirm a firm date so delays do not stall kickoff.`,
  },

  // --- Budget phrasing ---
  {
    pattern:
      /\b(?:reasonable (?:budget|price)|budget[- ]friendly|low cost|cost[- ]effective|competitive price|good deal|fair price|tight budget|limited budget|small budget)\b/gi,
    label: "Undefined budget phrasing",
    category: "BUDGET",
    detail: (q) =>
      `"${q}" implies price sensitivity with no numerical range. Ask for a target budget range or hard ceiling before scoping.`,
  },
  {
    pattern: /\b(?:affordable|cheap(?:er)?|inexpensive|reasonable)\b/gi,
    label: "Undefined budget phrasing",
    category: "BUDGET",
    detail: (q) =>
      `"${q}" gives no numerical ceiling or currency. Confirm an approved budget range before proposing deliverables.`,
  },

  // --- Unscoped technical & feature qualifiers ---
  {
    pattern: /\b(?:enterprise[- ]grade|future[- ]proof|all[- ]in[- ]one|full[- ]featured|ai[- ]powered)\b/gi,
    label: "Unscoped capability claim",
    category: "FEATURE",
    detail: (q) =>
      `"${q}" can expand scope dramatically (security, integrations, or ML workflows). List the concrete capabilities required for launch.`,
  },
  {
    pattern: /\b(?:scalable|flexible|robust|smart|intelligent|advanced)\b/gi,
    label: "Open-ended technical qualifier",
    category: "FEATURE",
    detail: (q) =>
      `"${q}" has no measurable threshold (traffic volume, roles, or edge cases). Define concrete technical targets before quoting.`,
  },
  {
    pattern: /\b(?:etc\.?|and more|and everything|and stuff)\b/gi,
    label: "Open-ended scope list",
    category: "DELIVERABLE",
    detail: (q) =>
      `"${q}" leaves extra deliverables unnamed and vulnerable to scope creep. Replace with an itemized list of everything included.`,
  },
  {
    pattern: /\b(?:basic|standard)\b/gi,
    label: "Assumed baseline scope",
    category: "FEATURE",
    detail: (q) =>
      `"${q}" assumes both sides share the same checklist. Enumerate the exact features expected in the baseline build.`,
  },

  // --- Uncertain quantities & commitments ---
  {
    pattern: /\b(?:to be decided|tbd|not sure|more or less|kind of|sort of|if possible)\b/gi,
    label: "Unsettled requirement",
    category: "CONSTRAINT",
    detail: (q) =>
      `"${q}" indicates an undecided detail. Keep it out of confirmed scope until the client gives a firm answer.`,
  },
  {
    pattern: /\b(?:a few|couple of|some)\s+(?:pages?|screens?|features?|sections?|revisions?|rounds?|items?)\b/gi,
    label: "Imprecise scope quantity",
    category: "DELIVERABLE",
    detail: (q) =>
      `"${q}" gives no hard count for pricing or timeline. Confirm the exact number to include in the agreement.`,
  },
  {
    pattern: /\b(?:roughly|approximately|hopefully|probably|ideally|maybe)\b/gi,
    label: "Tentative commitment",
    category: "CONSTRAINT",
    detail: (q) =>
      `"${q}" signals a soft preference rather than a firm requirement. Verify whether this is mandatory for v1 or optional.`,
  },
];

interface RawHit {
  start: number;
  end: number;
  rule: LexiconRule;
  quote: string;
}

/**
 * Deterministically scans a raw client request for subjective, vague, or
 * unscheduled phrasing and returns verified `LEXICON_RULE` requirement items.
 *
 * Guarantee: For every returned item, `startIndex` and `endIndex` are exact
 * character offsets such that `text.slice(startIndex, endIndex) === exactQuote`.
 */
export function detectVagueTerms(text: string): RequirementItem[] {
  if (!text || text.trim().length === 0) {
    return [];
  }

  const rawHits: RawHit[] = [];

  for (const rule of VAGUE_TERM_RULES) {
    rule.pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = rule.pattern.exec(text)) !== null) {
      const start = match.index;
      const quote = text.slice(start, start + match[0].length);
      if (quote.length === 0) {
        rule.pattern.lastIndex++;
        continue;
      }
      rawHits.push({
        start,
        end: start + quote.length,
        rule,
        quote,
      });
    }
  }

  // Prefer longer matches first so multi-word phrases suppress nested single words
  rawHits.sort((a, b) => {
    const lenDiff = b.end - b.start - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  const accepted: RawHit[] = [];
  for (const hit of rawHits) {
    const overlaps = accepted.some(
      (existing) => hit.start < existing.end && hit.end > existing.start
    );
    if (!overlaps) {
      accepted.push(hit);
    }
  }

  // Present flagged terms in natural reading order
  accepted.sort((a, b) => a.start - b.start);

  return accepted.map((hit, index) => ({
    id: `lex-${index + 1}`,
    category: hit.rule.category,
    title: hit.rule.label.includes('"')
      ? hit.rule.label
      : `${hit.rule.label}: "${hit.quote}"`,
    detail: hit.rule.detail(hit.quote),
    status: "UNCLEAR",
    exactQuote: hit.quote,
    startIndex: hit.start,
    endIndex: hit.end,
    verification: "LEXICON_RULE",
    linkedQuestionId: null,
  }));
}
