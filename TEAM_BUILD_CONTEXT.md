# BriefReady — Shared Team Build Context (`403 Forbidden`)

> **How to use this file:** Every team member (**Dev**, **Param**, **Jigar**, **Vivek**) should give **this entire file** to their AI coding assistant, along with their personal prompt from **Section 8** at the bottom. Because the shared TypeScript types, component props, file ownership, and design tokens are locked here, all 4 parts will plug together cleanly with **zero merge conflicts** and **zero type mismatches**.

---

## 1. Hackathon Context & Rules

- **Event:** CodeAtScale Hackathon — **Final Round (Round 2)**
- **Team Name:** `403 Forbidden`
- **Team Leader:** Dev Gondaliya (only **Dev** submits the final form — one submission per team)
- **Members:** Dev Gondaliya, Param Rao, Jigar Ghoghari, Vivek Khasiya
- **Build Window:** **31 Dec 2026, 10:00 AM IST → 2 Jan 2027, 10:00 AM IST** (48 hours)
- **Final Submission Form:** https://forms.gle/NdJy2MovRvF1x1t78
- **Target Submission Time:** **2 Jan 2027, 8:30 AM IST** (keep 1.5 hr buffer)
- **Judging Rubric (100 pts):**
  1. Core workflow runs end to end — **30 pts**
  2. Technical depth and reliability — **25 pts**
  3. Progress against Round 1 plan — **20 pts**
  4. The three improvements you named — **15 pts**
  5. Usability so far — **10 pts**
- **Integrity Rules:**
  - Keep all app code commits inside the official build window (10:00 AM IST Dec 31 onward).
  - Public GitHub repo (`briefready` or `briefready-403-forbidden`) with clear individual commits from every member.
  - **NEVER** commit `.env.local` or API keys — store keys only in Vercel Environment Variables.
  - Disclose external libraries & AI assistance in `README.md`.

---

## 2. Problem Statement & Core Product Rule

**One-Line PS:**
> *Build a system that turns vague project requests into clear briefs, highlighting confirmed requirements, missing details, and client questions.*

**Expected Outcome:**
A working, zero-login website where users paste **one raw project request** (chat/email/DM) and receive an editable draft brief. It must keep the **original wording visible alongside the review**, quote the exact source phrase for confirmed/unclear items, flag vague terms (*"modern"*, *"simple"*, *"ASAP"*, *"clean"*, *"soon"*), produce a **deliverables checklist** and **short prioritised client questions**, and let users **edit and copy** the result. **No external integrations are required.**

**Ironclad Rule:**
> **Never silently invent a requirement.** Every `CONFIRMED` or `UNCLEAR` claim MUST be backed by a verified verbatim substring from the original pasted message. Anything unstated is `MISSING` and appears in the brief as **`To be confirmed`**.

**Example Input:** `"Build a modern website quickly."`
- `CONFIRMED`: Website (`"website"`)
- `UNCLEAR`: Design direction (`"modern"`), Timeline (`"quickly"`)
- `MISSING` → `To be confirmed`: Page count, core features, content owner, hosting/domain, revision cap, definition of done.

---

## 3. Our Three Named Improvements (Final Round Rubric — 15 pts)

1. **Deterministic Exact-Quote, Span & Meaning Verification Engine**
   - Every AI-extracted `CONFIRMED` or `UNCLEAR` quote is programmatically matched against the pasted source text (exact match first, then whitespace/punctuation-normalized match).
   - Stores `startIndex`/`endIndex` for interactive click-to-highlight. Any fabricated or paraphrased quote is **auto-downgraded to `MISSING`** (`verification: "DOWNGRADED_UNVERIFIED"`).
   - **Tentative / Conditional / Negation Guard:** Phrases containing hedged/negated language (*"maybe"*, *"might"*, *"probably"*, *"tentatively"*, *"if budget allows"*, *"not sure"*, *"don't need"*, *"avoid"*, *"without"*) are **never** allowed as `CONFIRMED` — auto-demoted to `UNCLEAR`.
   - **Basic Contradiction Detector:** Flags conflicting budgets, dates, or page/screen quantities inside the same request as `UNCLEAR` (`verification: "CONTRADICTION_FLAG"`) and adds a high-priority clarification question.
   - **Live Validation Summary Bar:** Displays real deterministic counts (`verifiedQuotes`, `downgradedQuotes`, `vagueRulesFlagged`, `hedgedOrNegatedDemoted`, `contradictionsFound`).
2. **Hybrid Ambiguity & Vague-Term Radar**
   - Combines a curated deterministic client-language lexicon (*modern, simple, clean, sleek, quick, ASAP, urgent, soon, affordable, cheap, easy, user-friendly, like Uber/Airbnb, later, etc.*) with contextual LLM classification.
   - Explains *why* each phrase causes scope risk and links it directly to a clarifying client question.
3. **Bidirectional Editable Brief, Readiness Score, Clarification Re-Check & Tone Composer**
   - Users inline-edit any brief field, promote `To be confirmed` → `USER_RESOLVED` (preserving original client quote distinction), check off deliverables & suggested **Out-of-Scope exclusions**, view a deterministic **Scope Readiness Score** (`LOW` / `MEDIUM` / `HIGH` + %), and copy client questions in **Friendly (WhatsApp/DM)** or **Formal (Email)** tone.
   - **Lightweight Client Reply Re-Check (`POST /api/clarify`):** Paste a client's answer on any open question → verify the verbatim quote inside the reply → update the brief without mutating the immutable original request.
   - **Opt-In Device Privacy:** Browser memory by default; optional *"Keep draft on this device"* `localStorage` toggle (**OFF by default**) + **Clear Workspace**.

### Explicitly OUT OF SCOPE (Do NOT Build)
- No Three.js / 3D animated backgrounds
- No login/signup/auth or database (MongoDB/Postgres/Supabase)
- No Slack/Gmail/WhatsApp live API integrations
- No version diff timeline (`v1 / v2 / v3 Restore`) — `USER_RESOLVED` + immutable original quote is enough
- No LangChain/CrewAI or invoicing/e-signature/Kanban boards

---

## 4. Locked Tech Stack

- **Framework:** Next.js (App Router) + React + TypeScript
- **Styling:** Tailwind CSS + `lucide-react` icons
- **Validation:** `zod`
- **AI Extraction:** Swappable server-side LLM adapter (`src/lib/llm.ts`) using **JSON Schema structured output** (e.g., Gemini API or OpenAI/Groq fallback via environment variable `LLM_API_KEY` / `LLM_PROVIDER`). **Never expose API keys to the browser.**
- **Offline Fallback:** If `LLM_API_KEY` is missing, rate-limited, or times out, `POST /api/analyze` automatically falls back to deterministic rule-based analysis (`mode: "FALLBACK_RULES"`) so the website **never crashes**.
- **Persistence:** In-memory React state by default + **opt-in** browser `localStorage` draft toggle (**OFF by default**) + Clear Workspace button (zero database, zero auth, zero server storage of pasted messages).
- **Testing & Eval:** `vitest` unit tests (`npm test`) + 10-case deterministic eval script (`npm run eval`) proving quote integrity & zero unsupported confirmations.
- **Hosting:** Vercel

---

## 5. Exact Folder Structure & Zero-Conflict File Ownership

> **Golden Rule:** ONLY create/edit files listed in **your row**. Do NOT touch another member's files unless coordinating in group chat.

| Member | Branch | Files ONLY They Own |
|---|---|---|
| **Dev Gondaliya** *(Lead)* | `feat/api-verifier` | `src/types/brief.ts` *(locked first)*, `src/data/mockAnalysis.ts` *(locked first)*, `src/app/api/analyze/route.ts`, `src/app/api/clarify/route.ts`, `src/lib/schema.ts`, `src/lib/llm.ts`, `src/lib/verifier.ts`, `src/lib/fallback.ts`, `tests/**`, `scripts/eval.ts`, `README.md` |
| **Param Rao** | `feat/source-review-ui` | `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`, `src/components/InputView.tsx`, `src/components/SourcePane.tsx` |
| **Jigar Ghoghari** | `feat/audit-and-radar` | `src/lib/lexicon.ts`, `src/lib/readiness.ts`, `src/components/AuditPanel.tsx`, `src/components/ReadinessCard.tsx` |
| **Vivek Khasiya** | `feat/brief-and-export` | `src/data/samples.ts`, `src/lib/exporter.ts`, `src/components/BriefEditor.tsx`, `src/components/QuestionComposer.tsx` |

*(Note: Dev creates `src/types/brief.ts` and `src/data/mockAnalysis.ts` first inside the repo starter so Param, Jigar, and Vivek can code immediately in parallel.)*

---

## 6. Locked Shared TypeScript Contract (`src/types/brief.ts`)

Every member and AI assistant **MUST** import from `@/types/brief` and follow these exact field names:

```ts
export type ItemStatus = "CONFIRMED" | "UNCLEAR" | "MISSING";

export type ItemCategory =
  | "DELIVERABLE"
  | "FEATURE"
  | "CONSTRAINT"
  | "TIMELINE"
  | "RESPONSIBILITY"
  | "DESIGN"
  | "BUDGET"
  | "DONE_CRITERIA";

export type VerificationState =
  | "VERIFIED"
  | "DOWNGRADED_UNVERIFIED"
  | "LEXICON_RULE"
  | "HEDGED_DEMOTED"
  | "CONTRADICTION_FLAG"
  | "NOT_APPLICABLE"
  | "USER_RESOLVED";

export interface ValidationSummary {
  verifiedQuotes: number;        // Exact/normalized spans matched
  downgradedQuotes: number;      // Fake/paraphrased quotes downgraded to MISSING
  vagueRulesFlagged: number;     // Lexicon rule detections
  hedgedOrNegatedDemoted: number;// Tentative/conditional/negation demotions
  contradictionsFound: number;   // Conflicting dates/budgets/quantities
}

export interface ClarificationEntry {
  id: string;
  questionId: string;
  replyText: string;
  verifiedQuoteInReply: string | null;
  appliedSummary: string;
  createdAt: string;             // ISO timestamp
}

export type QuestionPriority = "BLOCKER" | "HIGH" | "MEDIUM";

export type MessageTone = "FRIENDLY" | "FORMAL";

export interface RequirementItem {
  id: string;
  category: ItemCategory;
  title: string;                 // Short label e.g. "Contact form"
  detail: string;                // Clear explanation or risk note
  status: ItemStatus;
  exactQuote: string | null;     // Verbatim phrase from source, or null if MISSING
  startIndex: number | null;     // Inclusive char offset in originalText
  endIndex: number | null;       // Exclusive char offset in originalText
  verification: VerificationState;
  linkedQuestionId?: string | null;
  userEdited?: boolean;
}

export interface ClientQuestion {
  id: string;
  priority: QuestionPriority;
  topic: string;                 // e.g. "Timeline", "Design Scope"
  question: string;              // Plain-English client question
  reason: string;                // Why we need this answer
  selected: boolean;             // Included in copy-ready message
  linkedItemIds: string[];
}

export interface BriefField {
  id: string;
  label: string;                 // e.g. "Project Goal", "Target Deadline"
  value: string;                 // Confirmed summary OR "To be confirmed"
  source: "CONFIRMED" | "TBC" | "USER_RESOLVED";
  sourceItemIds: string[];
}

export interface DeliverableItem {
  id: string;
  text: string;
  checked: boolean;
  source: "CONFIRMED" | "TBC" | "USER_RESOLVED";
}

export interface ScopeReadiness {
  score: number;                 // 0 to 100
  level: "LOW" | "MEDIUM" | "HIGH";
  summary: string;               // e.g. "Ask client before quoting"
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
}

export interface BriefAnalysis {
  originalText: string;
  mode: "LLM_VERIFIED" | "FALLBACK_RULES";
  notice?: string;               // Shown if fallback mode was used
  items: RequirementItem[];
  questions: ClientQuestion[];
  briefFields: BriefField[];
  deliverables: DeliverableItem[];
  exclusions: string[];          // Suggested Out-of-Scope items to confirm
  readiness: ScopeReadiness;
  validationSummary: ValidationSummary;
  clarifications: ClarificationEntry[];
  analyzedAt: string;            // ISO timestamp
}

export interface SampleRequest {
  id: string;
  label: string;                 // e.g. "Bakery Website"
  channel: string;               // e.g. "WhatsApp DM"
  text: string;
}

export interface AnalyzeRequestBody {
  text: string;
}

export interface ClarifyRequestBody {
  questionId: string;
  questionText: string;
  replyText: string;
  originalText: string;
}

export interface ClarifyResponseBody {
  verifiedQuoteInReply: string | null;
  resolvedValue: string;
  confidence: "CONFIRMED" | "UNCLEAR";
  note: string;
  mode: "LLM_VERIFIED" | "FALLBACK_RULES";
}
```

### API Endpoint Contracts
1. **`POST /api/analyze`**
   - **Request JSON:** `{ "text": string }` (min 10 chars, max 5000 chars)
   - **Success Response (`200`):** `BriefAnalysis`
   - **Validation Error (`400`):** `{ "error": string }`
   - **Fallback Guarantee:** If LLM fails/times out/key missing → return `200` with `mode: "FALLBACK_RULES"` and a friendly `notice` string (still runs lexicon + hedged/contradiction guards + core missing-field checks!).
2. **`POST /api/clarify`** *(Lightweight Client Reply Re-Check)*
   - **Request JSON:** `ClarifyRequestBody` (`replyText` 3–2000 chars)
   - **Success Response (`200`):** `ClarifyResponseBody` — verifies verbatim quote inside `replyText` without mutating `originalText`.
   - **Fallback Guarantee:** If LLM unavailable, verifies trimmed reply text deterministically with `mode: "FALLBACK_RULES"`.

---

## 7. Exact Component Props Contract

Use these exact props so `src/app/page.tsx` wires all 4 members' components cleanly:

```ts
// Param Rao
InputView: {
  initialText: string;
  samples: SampleRequest[];
  isLoading: boolean;
  error: string | null;
  onSubmit: (text: string) => void;
}
SourcePane: {
  originalText: string;
  items: RequirementItem[];
  activeItemId: string | null;
  onSelectItem: (itemId: string) => void;
}

// Jigar Ghoghari
ReadinessCard: {
  readiness: ScopeReadiness;
  validationSummary: ValidationSummary;
  mode: BriefAnalysis["mode"];
  notice?: string;
}
AuditPanel: {
  items: RequirementItem[];
  activeItemId: string | null;
  onSelectItem: (itemId: string) => void;
  onUpdateStatus: (itemId: string, nextStatus: ItemStatus) => void;
  exclusions: string[];
  onAddExclusion: (text: string) => void;
  onRemoveExclusion: (index: number) => void;
}

// Vivek Khasiya
BriefEditor: {
  briefFields: BriefField[];
  deliverables: DeliverableItem[];
  exclusions: string[];
  clarifications: ClarificationEntry[];
  onUpdateField: (fieldId: string, value: string) => void;
  onMarkFieldResolved: (fieldId: string) => void;
  onToggleDeliverable: (id: string) => void;
  onAddDeliverable: (text: string) => void;
  onRemoveDeliverable: (id: string) => void;
  onCopyBrief: () => void;
  onCopyChecklist: () => void;
}
QuestionComposer: {
  questions: ClientQuestion[];
  clarifications: ClarificationEntry[];
  tone: MessageTone;
  onToneChange: (tone: MessageTone) => void;
  onToggleQuestion: (id: string) => void;
  onEditQuestion: (id: string, text: string) => void;
  onSubmitReply: (questionId: string, replyText: string) => Promise<void>;
  onCopyQuestions: () => void;
}
```

### Shared Helper Exports
- `src/lib/lexicon.ts` (Jigar):
  `export function detectVagueTerms(text: string): RequirementItem[]`
- `src/lib/readiness.ts` (Jigar):
  `export function computeReadiness(items: RequirementItem[]): ScopeReadiness`
  `export function suggestExclusions(text: string, items: RequirementItem[]): string[]`
- `src/lib/exporter.ts` (Vivek):
  `export function formatBriefMarkdown(analysis: BriefAnalysis): string`
  `export function formatChecklistText(deliverables: DeliverableItem[]): string`
  `export function formatClientQuestions(questions: ClientQuestion[], tone: MessageTone): string`
- `src/data/samples.ts` (Vivek):
  `export const SAMPLE_REQUESTS: SampleRequest[]` (3 realistic samples: *Bakery Website*, *Tutor MVP App*, *Portfolio Redesign*)

---

## 8. Design System (Consistent Look Across All Components)

- **Page Background:** `#F8FAFC` (`bg-slate-50`)
- **Cards:** `#FFFFFF`, border `1px solid #E2E8F0` (`border-slate-200`), `rounded-xl`, subtle shadow
- **Primary Navy:** `#0F172A` (`slate-900`)
- **Primary Accent Blue:** `#2563EB` (`blue-600`)
- **Secondary Accent Teal:** `#0D9488` (`teal-600`)
- **Semantic Status Colors (ALWAYS pair with text + icon for accessibility):**
  - `CONFIRMED`: text `#059669` (`emerald-600`), bg `#ECFDF5` (`emerald-50`), border `#A7F3D0` (`emerald-200`)
  - `UNCLEAR`: text `#D97706` (`amber-600`), bg `#FFFBEB` (`amber-50`), border `#FDE68A` (`amber-200`)
  - `MISSING`: text `#DC2626` (`red-600`), bg `#FEF2F2` (`red-50`), border `#FECACA` (`red-200`)
  - `USER_RESOLVED`: text `#2563EB` (`blue-600`), bg `#EFF6FF` (`blue-50`), border `#BFDBFE` (`blue-200`)
- **Source Highlights:**
  - Confirmed highlight: `bg-emerald-100 border-b-2 border-emerald-600`
  - Unclear highlight: `bg-amber-100 border-b-2 border-amber-600`
  - Active/selected highlight: add `ring-2 ring-blue-500`

---

## 9. Personal Copy-Paste Prompts for Each Member's AI

### Prompt for **Dev Gondaliya** (`feat/api-verifier`)
> Read `TEAM_BUILD_CONTEXT.md` carefully. I am **Dev Gondaliya (Team Leader, Backend & Verifier Lead)** on branch `feat/api-verifier`. Build ONLY my owned files: `src/lib/schema.ts`, `src/lib/llm.ts`, `src/lib/verifier.ts`, `src/lib/fallback.ts`, `src/app/api/analyze/route.ts`, `src/app/api/clarify/route.ts`, `tests/**`, and `scripts/eval.ts`.
> Follow the exact TypeScript interfaces from `src/types/brief.ts`.
> Requirements:
> 1. `schema.ts`: Zod validation for `/api/analyze` (`text` 10–5000 chars), `/api/clarify` (`replyText` 3–2000 chars), and strict schema for raw LLM JSON output.
> 2. `llm.ts`: Swappable server-side LLM adapter (`LLM_PROVIDER` env: Gemini/OpenAI/Groq) with clear untrusted-data prompt-injection delimiters and a strict "never invent unstated requirements" system prompt.
> 3. `verifier.ts`: Deterministic Quote, Span & Meaning Verification Guardrail:
>    - Exact substring match first, then whitespace/punctuation-normalized match → populate `startIndex`/`endIndex` & `verification: "VERIFIED"`, OR auto-downgrade unmatched quotes to `status: "MISSING"`, `exactQuote: null`, `verification: "DOWNGRADED_UNVERIFIED"`.
>    - **Tentative / Conditional / Negation Guard:** Never allow phrases with *"maybe"*, *"might"*, *"probably"*, *"tentatively"*, *"if budget allows"*, *"not sure"*, *"don't need"*, *"avoid"*, *"without"* to be `CONFIRMED` — demote to `UNCLEAR` (`verification: "HEDGED_DEMOTED"`).
>    - **Basic Contradiction Check:** Detect conflicting budgets, dates, or page/screen quantities across items → demote to `UNCLEAR` (`verification: "CONTRADICTION_FLAG"`).
>    - Merge with `detectVagueTerms()` from `@/lib/lexicon`, compute `readiness` via `@/lib/readiness`, populate `validationSummary` with exact deterministic counts, and build `briefFields` from ONLY verified `CONFIRMED` items (gaps = `"To be confirmed"`).
> 4. `fallback.ts`: Deterministic rule-only analyzer returning `mode: "FALLBACK_RULES"` when LLM key is missing or fails.
> 5. `route.ts` (`/api/analyze` + `/api/clarify`): Stateless, zero server persistence, never expose secrets.
> 6. `tests/**` + `scripts/eval.ts`: Fast Vitest unit tests + 10-case deterministic eval script measuring exact quote integrity & zero unsupported confirmations.

### Prompt for **Param Rao** (`feat/source-review-ui`)
> Read `TEAM_BUILD_CONTEXT.md` carefully. I am **Param Rao (Frontend & UI/UX Lead)** on branch `feat/source-review-ui`. Build ONLY my owned files: `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`, `src/components/InputView.tsx`, and `src/components/SourcePane.tsx`.
> Follow the exact types in `src/types/brief.ts`, exact component props in Section 7, and exact design system in Section 8.
> Requirements:
> 1. `InputView.tsx`: Clean BriefReady landing + large paste textarea (char/word counter, privacy note: "Text is never stored on a server"), 3 one-click sample pills from `SAMPLE_REQUESTS` (`@/data/samples`), clear loading skeleton, and error banner.
> 2. `SourcePane.tsx`: Pinned immutable read-only viewer displaying `originalText` with non-overlapping color-coded inline highlights (green for `CONFIRMED`, amber for `UNCLEAR`), active ring when `activeItemId` matches, click-to-select callback, and legend showing Verified vs. Vague.
> 3. `page.tsx`: Main workspace wiring `InputView`, `SourcePane`, `ReadinessCard`, `AuditPanel`, `BriefEditor`, and `QuestionComposer` with right-side tabs (`Audit Review`, `Editable Brief`, `Client Questions`), **opt-in `localStorage` toggle** (*"Keep draft on this device"*, **OFF by default**) + **"Clear Workspace"** button, `onSubmitReply` calling `POST /api/clarify` (appending `ClarificationEntry` without mutating `originalText`), toast notifications on copy, and crisp desktop (split-screen) + mobile (stacked) responsiveness.

### Prompt for **Jigar Ghoghari** (`feat/audit-and-radar`)
> Read `TEAM_BUILD_CONTEXT.md` carefully. I am **Jigar Ghoghari (Core Logic, Audit Panel & Vague-Term Radar Engineer)** on branch `feat/audit-and-radar`. Build ONLY my owned files: `src/lib/lexicon.ts`, `src/lib/readiness.ts`, `src/components/AuditPanel.tsx`, and `src/components/ReadinessCard.tsx`.
> Follow the exact types in `src/types/brief.ts`, exact props/exports in Section 7, and design tokens in Section 8.
> Requirements:
> 1. `lexicon.ts`: Export `detectVagueTerms(text: string): RequirementItem[]` scanning for subjective/vague client wording (modern, simple, clean, sleek, minimal, quick, quickly, ASAP, urgent, soon, later, affordable, cheap, reasonable, user-friendly, intuitive, professional, premium, scalable, like Uber/Airbnb/Amazon, etc.) with exact `startIndex`/`endIndex`, `status: "UNCLEAR"`, `verification: "LEXICON_RULE"`, and a clear risk explanation in `detail`.
> 2. `readiness.ts`: Export `computeReadiness(items)` (0–100 score + `LOW`/`MEDIUM`/`HIGH` + concise summary like `"Ask client before quoting"`) and `suggestExclusions(text, items)` returning realistic Out-of-Scope suggestions (copywriting, stock photos, hosting/domain, extra revision rounds beyond cap, etc.).
> 3. `ReadinessCard.tsx`: Crisp badge/progress bar showing score %, level, counts (`Confirmed` / `Unclear` / `Missing`), **live `validationSummary` bar** (`Verified`, `Downgraded`, `Rule Flags`, `Hedged Demoted`, `Contradictions`), and a clear notice badge when `mode === "FALLBACK_RULES"`.
> 4. `AuditPanel.tsx`: Filter tabs (`All`, `Confirmed`, `Unclear`, `Missing`), interactive cards with status badge + verification badge (`Verified Span` / `Rule Flag` / `Hedged Demoted` / `Contradiction` / `Downgraded` / `User-Resolved`) + verbatim quote + click-to-highlight (`onSelectItem`) + inline status override dropdown, plus editable **Suggested Out-of-Scope Exclusions** section.

### Prompt for **Vivek Khasiya** (`feat/brief-and-export`)
> Read `TEAM_BUILD_CONTEXT.md` carefully. I am **Vivek Khasiya (Brief Editor, Deliverables, Question Composer & Export Engineer)** on branch `feat/brief-and-export`. Build ONLY my owned files: `src/data/samples.ts`, `src/lib/exporter.ts`, `src/components/BriefEditor.tsx`, and `src/components/QuestionComposer.tsx`.
> Follow the exact types in `src/types/brief.ts`, exact props/exports in Section 7, and design tokens in Section 8.
> Requirements:
> 1. `samples.ts`: Export `SAMPLE_REQUESTS: SampleRequest[]` with 3 realistic vague client requests: (a) *Bakery Website* (WhatsApp DM), (b) *Tutor Booking MVP App* (Email), (c) *Portfolio Redesign* (Slack/DM).
> 2. `exporter.ts`: Export `formatBriefMarkdown(analysis)`, `formatChecklistText(deliverables)`, and `formatClientQuestions(questions, tone)` producing clean copy-ready **Friendly (WhatsApp/DM)** and **Formal (Email)** messages — include the **Client Clarification Log** in Markdown export if `clarifications.length > 0`.
> 3. `BriefEditor.tsx`: Inline-editable brief fields clearly badged `CONFIRMED`, `TBC` (`"To be confirmed"`), or `USER_RESOLVED` with a `"Mark Resolved"` button; interactive **Deliverables Checklist** (toggle, add, remove); read-only summary of exclusions + clarification log; and `"Copy Brief (Markdown)"` / `"Copy Checklist"` buttons.
> 4. `QuestionComposer.tsx`: Prioritised question cards (`BLOCKER`, `HIGH`, `MEDIUM`) with include/exclude checkbox, inline question editing, **Add Client Reply** inline drawer calling `onSubmitReply(questionId, replyText)`, **Friendly / Formal** tone toggle with live preview box, and `"Copy Client Message"` button.

---

## 10. Merge Order & Final Pre-Submit Checklist

**Merge Order into `main`:**
1. Starter + `src/types/brief.ts` + `src/data/mockAnalysis.ts` *(Dev — first 15 min)*
2. `feat/brief-and-export` (`samples.ts`, `exporter.ts`, editor components) + `feat/audit-and-radar` (`lexicon.ts`, `readiness.ts`, audit components)
3. `feat/api-verifier` (`/api/analyze`, `llm.ts`, `verifier.ts`, `fallback.ts`)
4. `feat/source-review-ui` (`page.tsx` wiring all components live)

**Final Pre-Submit Check (2 Jan 2027, 8:30 AM IST):**
- [ ] Deployed Vercel link loads fast & works with all 3 sample requests + a custom vague request
- [ ] Works gracefully even if LLM API key is disabled (fallback mode banner visible)
- [ ] Zero fake quotes shown as `Confirmed`; unresolved fields say `To be confirmed`
- [ ] Mobile & desktop layouts checked
- [ ] GitHub repo is **Public**, `.env.local` is NOT committed, all 4 members have real commits
- [ ] `README.md` includes architecture, tech stack, AI/tool disclosures, and each member's contribution