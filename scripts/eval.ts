import { buildFallbackAnalysis } from "../src/lib/fallback";

interface EvalCase {
  id: string;
  text: string;
  expectVague?: boolean;
  expectContradiction?: boolean;
}

const EVAL_CASES: EvalCase[] = [
  {
    id: "case-01-classic-vague",
    text: "Build a modern website quickly.",
    expectVague: true,
  },
  {
    id: "case-02-bakery-whatsapp",
    text: "Hi! Need a modern, simple website for our bakery ASAP with a contact form and menu page. We will send photos later.",
    expectVague: true,
  },
  {
    id: "case-03-tutor-app",
    text: "We want an app like Uber for local tutors ASAP. Needs login and booking feature.",
    expectVague: true,
  },
  {
    id: "case-04-portfolio",
    text: "Need a sleek, clean portfolio website for my photography studio. Keep it affordable and user-friendly.",
    expectVague: true,
  },
  {
    id: "case-05-budget-contradiction",
    text: "Build a 5-page website with contact form. Initial budget is $500, though total budget could be $1500.",
    expectContradiction: true,
  },
  {
    id: "case-06-qty-contradiction",
    text: "We need a 3-page landing site with login. Actually make sure all 8 pages are responsive.",
    expectContradiction: true,
  },
  {
    id: "case-07-hedged-scope",
    text: "Need a website with booking. Maybe add payment checkout if budget allows.",
  },
  {
    id: "case-08-concrete-brief",
    text: "Build a 4-page website by 15 January 2027 with contact form. Client provides all text copy, logo, and photos. Budget $1200.",
  },
  {
    id: "case-09-event-site",
    text: "Urgent landing page for college hackathon with quick registration. Send details soon.",
    expectVague: true,
  },
  {
    id: "case-10-minimal-saas",
    text: "Need a premium, intuitive web app with login, booking, and Stripe payment. Launch ASAP.",
    expectVague: true,
  },
];

let totalQuotes = 0;
let validQuotes = 0;
let tbcLockedCorrectly = 0;
let vagueChecksPassed = 0;
let vagueChecksTotal = 0;
let contradictionPassed = 0;
let contradictionTotal = 0;

for (const tc of EVAL_CASES) {
  const analysis = buildFallbackAnalysis(tc.text);

  for (const item of analysis.items) {
    if (item.exactQuote !== null && item.startIndex !== null && item.endIndex !== null) {
      totalQuotes++;
      if (tc.text.slice(item.startIndex, item.endIndex) === item.exactQuote) {
        validQuotes++;
      }
    }
  }

  const allTbcValid = analysis.briefFields
    .filter((f) => f.source === "TBC")
    .every((f) => f.value === "To be confirmed");
  if (allTbcValid) tbcLockedCorrectly++;

  if (tc.expectVague) {
    vagueChecksTotal++;
    if (analysis.items.some((i) => i.verification === "LEXICON_RULE")) {
      vagueChecksPassed++;
    }
  }

  if (tc.expectContradiction) {
    contradictionTotal++;
    if (analysis.validationSummary.contradictionsFound > 0) {
      contradictionPassed++;
    }
  }
}

console.log("=== BriefReady Deterministic Evaluation Harness (n=10) ===");
console.log(
  `Exact Verbatim Quote Integrity : ${validQuotes}/${totalQuotes} (${totalQuotes ? ((validQuotes / totalQuotes) * 100).toFixed(1) : "100.0"}%)`
);
console.log(
  `Unresolved Fields Locked TBC   : ${tbcLockedCorrectly}/${EVAL_CASES.length}`
);
console.log(
  `Vague-Term Detection Cases     : ${vagueChecksPassed}/${vagueChecksTotal}`
);
console.log(
  `Contradiction Detection Cases  : ${contradictionPassed}/${contradictionTotal}`
);

if (
  validQuotes !== totalQuotes ||
  tbcLockedCorrectly !== EVAL_CASES.length ||
  vagueChecksPassed !== vagueChecksTotal ||
  contradictionPassed !== contradictionTotal
) {
  process.exit(1);
}
