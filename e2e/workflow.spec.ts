import { test, expect } from "@playwright/test";

const SAMPLE_TEXT =
  "Hi! Can you build a modern, simple website for our bakery ASAP? We definitely need a contact form and menu page. We'll send photos later.";

const MOCK_RESPONSE = {
  originalText: SAMPLE_TEXT,
  mode: "LLM_VERIFIED",
  items: [
    {
      id: "item-1",
      category: "DELIVERABLE",
      title: "Bakery website",
      detail: "Client requests a bakery website.",
      status: "CONFIRMED",
      exactQuote: "website for our bakery",
      startIndex: SAMPLE_TEXT.indexOf("website for our bakery"),
      endIndex:
        SAMPLE_TEXT.indexOf("website for our bakery") +
        "website for our bakery".length,
      verification: "VERIFIED",
      linkedQuestionId: null,
    },
    {
      id: "item-2",
      category: "DESIGN",
      title: 'Vague style: "modern"',
      detail: '"modern" is subjective — ask for visual references.',
      status: "UNCLEAR",
      exactQuote: "modern",
      startIndex: SAMPLE_TEXT.indexOf("modern"),
      endIndex: SAMPLE_TEXT.indexOf("modern") + "modern".length,
      verification: "LEXICON_RULE",
      linkedQuestionId: "q-1",
    },
    {
      id: "item-3",
      category: "TIMELINE",
      title: "Target launch date",
      detail: "No concrete launch date provided.",
      status: "MISSING",
      exactQuote: null,
      startIndex: null,
      endIndex: null,
      verification: "NOT_APPLICABLE",
      linkedQuestionId: "q-1",
    },
  ],
  questions: [
    {
      id: "q-1",
      priority: "BLOCKER",
      topic: "Timeline",
      question: 'What exact target date do you mean by "ASAP"?',
      reason: "Prevents schedule mismatch before quoting.",
      selected: true,
      linkedItemIds: ["item-3"],
    },
  ],
  briefFields: [
    {
      id: "bf-deliverable",
      label: "Project Deliverable & Features",
      value: "Bakery website",
      source: "CONFIRMED",
      sourceItemIds: ["item-1"],
    },
    {
      id: "bf-timeline",
      label: "Target Deadline",
      value: "To be confirmed",
      source: "TBC",
      sourceItemIds: [],
    },
  ],
  deliverables: [
    { id: "del-1", text: "Bakery website", checked: true, source: "CONFIRMED" },
  ],
  exclusions: ["Copywriting and stock photography licensing"],
  readiness: {
    score: 42,
    level: "MEDIUM",
    summary: "Partially clear — clarify flagged items to prevent scope creep.",
    confirmedCount: 1,
    unclearCount: 1,
    missingCount: 1,
  },
  validationSummary: {
    verifiedQuotes: 1,
    downgradedQuotes: 0,
    vagueRulesFlagged: 1,
    hedgedOrNegatedDemoted: 0,
    contradictionsFound: 0,
  },
  clarifications: [],
  analyzedAt: "2026-12-31T12:00:00.000Z",
};

test("core workflow: paste -> highlight -> edit -> reply -> print PDF", async ({
  page,
}) => {
  await page.route("**/api/analyze", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(MOCK_RESPONSE),
    });
  });

  await page.route("**/api/clarify", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        verifiedQuoteInReply: "20 January 2027",
        resolvedValue: "Launch target: 20 January 2027",
        confidence: "CONFIRMED",
        note: "Verified verbatim in client reply.",
        mode: "LLM_VERIFIED",
      }),
    });
  });

  // Track window.print calls without opening the native print dialog
  await page.addInitScript(() => {
    (window as unknown as { __printCalled: boolean }).__printCalled = false;
    window.print = () => {
      (window as unknown as { __printCalled: boolean }).__printCalled = true;
    };
  });

  // 1. Paste request & analyze
  await page.goto("/");
  await page.locator("#request").fill(SAMPLE_TEXT);
  await page.getByRole("button", { name: /Analyze request/i }).click();

  // 2. Highlight & source verification check
  await expect(page.getByText("Original request")).toBeVisible();
  await expect(page.getByText("Bakery website").first()).toBeVisible();
  await expect(page.getByText("website for our bakery").first()).toBeVisible();

  // Click card to highlight its source phrase
  await page.getByText("Bakery website").first().click();

  // 3. Edit Brief & mark TBC field resolved
  await page.getByRole("tab", { name: /Editable Brief/i }).click();
  const deadlineField = page.getByLabel("Target Deadline");
  await deadlineField.fill("25 January 2027");
  await page.getByRole("button", { name: /Mark Resolved/i }).click();
  await expect(page.getByText("User-Resolved").first()).toBeVisible();

  // 4. Client Questions -> Add Client Reply
  await page.getByRole("tab", { name: /Client Questions/i }).click();
  await page.getByRole("button", { name: /Add Client Reply/i }).click();
  const replyBox = page.locator("textarea").last();
  await replyBox.fill("We want to launch by 20 January 2027.");
  await page.getByRole("button", { name: /Check|Submit|Verify/i }).first().click();

  // 5. Print / Save PDF
  await page.getByRole("tab", { name: /Editable Brief/i }).click();
  await page.getByRole("button", { name: /Print \/ Save PDF/i }).click();

  const printCalled = await page.evaluate(
    () => (window as unknown as { __printCalled: boolean }).__printCalled
  );
  expect(printCalled).toBe(true);

  // Confirm printable brief markup is present with official title & stamp
  await expect(page.locator(".printable-brief")).toContainText(
    "Project Scope Brief"
  );
  await expect(page.locator(".printable-brief")).toContainText(
    "BRIEFREADY"
  );
});
