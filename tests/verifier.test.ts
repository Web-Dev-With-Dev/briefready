import { describe, it, expect } from "vitest";
import {
  detectBasicContradictions,
  findExactOrNormalizedSpan,
  isHedgedOrNegated,
  scanDefaultVagueTerms,
  verifyAndAssembleAnalysis,
} from "@/lib/verifier";
import { buildFallbackAnalysis, buildFallbackClarify } from "@/lib/fallback";

describe("findExactOrNormalizedSpan", () => {
  it("matches exact verbatim quote and returns accurate character offsets", () => {
    const raw = "Build a modern website with a contact form ASAP.";
    const span = findExactOrNormalizedSpan(raw, "contact form");
    expect(span).not.toBeNull();
    expect(raw.slice(span!.start, span!.end)).toBe("contact form");
  });

  it("matches across collapsed whitespace and newlines", () => {
    const raw = "Need a landing\n   page with   booking.";
    const span = findExactOrNormalizedSpan(raw, "landing page with booking");
    expect(span).not.toBeNull();
    expect(raw.slice(span!.start, span!.end)).toContain("landing");
  });

  it("returns null for fabricated or paraphrased quotes", () => {
    const raw = "Build a modern website quickly.";
    expect(findExactOrNormalizedSpan(raw, "Stripe payment gateway")).toBeNull();
    expect(findExactOrNormalizedSpan(raw, "fast contemporary web app")).toBeNull();
  });
});

describe("isHedgedOrNegated", () => {
  it("detects tentative, conditional, and negated phrasing", () => {
    expect(isHedgedOrNegated("maybe add login later")).toBe(true);
    expect(isHedgedOrNegated("tentatively launch by May 15")).toBe(true);
    expect(isHedgedOrNegated("if budget allows, include blog")).toBe(true);
    expect(isHedgedOrNegated("we don't need an admin panel")).toBe(true);
  });

  it("does not flag clear explicit statements", () => {
    expect(isHedgedOrNegated("build a 5-page bakery website with contact form")).toBe(false);
  });
});

describe("verifyAndAssembleAnalysis guardrails", () => {
  it("auto-downgrades hallucinated quotes to MISSING", () => {
    const raw = "Build a simple portfolio website.";
    const result = verifyAndAssembleAnalysis(raw, {
      items: [
        {
          category: "FEATURE",
          title: "Payment checkout",
          detail: "Accept online payments.",
          status: "CONFIRMED",
          exactQuote: "online Stripe checkout",
        },
      ],
      questions: [],
      exclusions: [],
    });

    const item = result.items.find((i) => i.title === "Payment checkout");
    expect(item?.status).toBe("MISSING");
    expect(item?.exactQuote).toBeNull();
    expect(item?.verification).toBe("DOWNGRADED_UNVERIFIED");
    expect(result.validationSummary.downgradedQuotes).toBe(1);
  });

  it("demotes hedged CONFIRMED claims to UNCLEAR", () => {
    const raw = "Need a website, maybe add user login if budget allows.";
    const result = verifyAndAssembleAnalysis(raw, {
      items: [
        {
          category: "FEATURE",
          title: "User login",
          detail: "Authentication feature.",
          status: "CONFIRMED",
          exactQuote: "maybe add user login if budget allows",
        },
      ],
      questions: [],
      exclusions: [],
    });

    const item = result.items.find((i) => i.title === "User login");
    expect(item?.status).toBe("UNCLEAR");
    expect(item?.verification).toBe("HEDGED_DEMOTED");
    expect(result.validationSummary.hedgedOrNegatedDemoted).toBe(1);
  });

  it("flags conflicting budget amounts as CONTRADICTION_FLAG", () => {
    const raw = "Budget is $500 max, though maybe $1500 total for the site.";
    const contradictions = detectBasicContradictions(raw);
    expect(contradictions.length).toBeGreaterThanOrEqual(1);
    expect(contradictions[0].category).toBe("BUDGET");
  });

  it("locks unconfirmed brief fields to To be confirmed", () => {
    const raw = "Build a modern website quickly.";
    const result = buildFallbackAnalysis(raw);
    const deadlineField = result.briefFields.find((f) => f.label === "Target Deadline");
    expect(deadlineField?.value).toBe("To be confirmed");
    expect(deadlineField?.source).toBe("TBC");
    expect(result.mode).toBe("FALLBACK_RULES");
  });

  it("flags classic vague terms via lexicon scanner", () => {
    const vague = scanDefaultVagueTerms("Make a modern, simple site ASAP and send logo later.");
    const words = vague.map((v) => v.exactQuote?.toLowerCase());
    expect(words).toContain("modern");
    expect(words).toContain("simple");
    expect(words).toContain("asap");
    expect(words).toContain("later");
  });
});

describe("buildFallbackClarify", () => {
  it("marks tentative client reply as UNCLEAR", () => {
    const res = buildFallbackClarify("Maybe launch next Friday if photos are ready.");
    expect(res.confidence).toBe("UNCLEAR");
    expect(res.mode).toBe("FALLBACK_RULES");
  });

  it("marks concrete client reply as CONFIRMED with exact quote", () => {
    const res = buildFallbackClarify("Launch date is 20 January 2027.");
    expect(res.confidence).toBe("CONFIRMED");
    expect(res.verifiedQuoteInReply).toBe("Launch date is 20 January 2027.");
  });
});

describe("bakery sample fallback accuracy", () => {
  const BAKERY_SAMPLE =
    "Hi! Can you build a modern, simple website for our bakery ASAP? We definitely need a menu page, store hours, and a contact form. Keep the layout clean and easy for older customers. We'll send product photos later, and maybe add online ordering if budget allows. Not sure about hosting yet, and we want to keep it affordable.";

  it("detects 'store hours' as CONFIRMED", () => {
    const result = buildFallbackAnalysis(BAKERY_SAMPLE);
    const storeHours = result.items.find(
      (i) => i.title.toLowerCase().includes("store hours") || i.exactQuote?.toLowerCase() === "store hours"
    );
    expect(storeHours).toBeDefined();
    expect(storeHours?.status).toBe("CONFIRMED");
  });

  it("captures 'online ordering' as its own item (UNCLEAR when hedged)", () => {
    const result = buildFallbackAnalysis(BAKERY_SAMPLE);
    const ordering = result.items.find(
      (i) =>
        i.title.toLowerCase().includes("online ordering") ||
        i.exactQuote?.toLowerCase().includes("online ordering")
    );
    expect(ordering).toBeDefined();
    expect(ordering?.status).toBe("UNCLEAR");
  });

  it("generates a Budget question when budget is MISSING", () => {
    const result = buildFallbackAnalysis(BAKERY_SAMPLE);
    const budgetMissing = result.items.find(
      (i) => i.category === "BUDGET" && i.status === "MISSING"
    );
    const budgetQuestion = result.questions.find(
      (q) => q.topic.toLowerCase().includes("budget")
    );
    expect(budgetMissing).toBeDefined();
    expect(budgetQuestion).toBeDefined();
  });
});
