<p align="center">
  <img src="public/logo.png" alt="BriefReady Logo" width="320" />
</p>

# BriefReady — Quote-Verified Project Brief Review

> **Turn vague chat & email project requests into evidence-grounded, editable project briefs — without ever silently inventing a requirement.**

**Event:** CodeAtScale Hackathon — Final Round  
**Team:** `403 Forbidden`  
**Repository:** [github.com/Web-Dev-With-Dev/briefready](https://github.com/Web-Dev-With-Dev/briefready)  
**Live Deployment:** *(add deployed Vercel URL before final submission)*

---

## 1. The Problem

Freelancers, small agencies, and student teams rarely start projects with a formal specification. Most begin with a quick chat or email such as:

> *"Build a modern website quickly."*

That single line leaves out page count, features, content ownership, target launch dates, budget, and definition of done. When a builder — or a generic AI chatbot — silently fills in those blanks, both sides begin work with different expectations, causing scope creep, unpaid rework, and lost trust.

BriefReady enforces strict **epistemic separation** between facts, ambiguity, and open decisions:

- **`CONFIRMED`** — Explicitly stated in the request and backed by a **verified verbatim quote** mapped to exact character offsets.
- **`UNCLEAR`** — Vague, subjective, tentative, conditional, negated, or contradictory wording (*"modern"*, *"simple"*, *"ASAP"*, *"maybe"*, *"tentatively"*) preserved with its exact quote and scope risk.
- **`MISSING`** — Unsettled critical decisions (pages, copy owner, hosting, deadline, revision cap, definition of done), locked to **`To be confirmed`** in the draft brief.

---

## 2. Why BriefReady Stands Out (vs. Existing Tools)

Most existing tools optimize for **generating polished text fast** rather than **proving what is actually verified vs. guessed**.

| Category | Examples | Gap | BriefReady's Edge |
|---|---|---|---|
| **General AI Chatbots** | ChatGPT, Claude, Gemini | Silently invent features to sound complete; no span-level proof link. | Deterministic Quote Verifier rejects/downgrades any quote not found verbatim in source text. |
| **AI Intake / Brief Apps** | ReqBrief, ClientBrief, VocalJet | Account/portal-heavy workflows focused on SOW polish. | Zero-login, single-paste clarity gate with pinned source highlights in `< 2 min`. |
| **Free SOW Generators** | Taskip, DoAny, One Lancer | One-shot guesses or static forms that miss vague wording. | Hybrid lexicon + LLM radar catches vague phrases, hedges, contradictions & exclusions. |
| **Freelance CRMs** | Bonsai, HoneyBook, Dubsado | Heavy paid pipelines with rigid client forms. | Free, lightweight review step right inside existing chat/email habits. |

---

## 3. End-to-End Workflow

1. **Paste Request (or Pick a Sample):** Paste one raw email/chat message (up to 5,000 chars) or test instantly with 3 built-in samples (*Bakery Website*, *Tutor Booking App*, *Portfolio Redesign*).
2. **Analyze (`POST /api/analyze`):** Zod validation + vague-term rule scan + swappable structured-output LLM extraction + deterministic verification guardrails.
3. **Review Side-by-Side:** Original message stays pinned on the left with non-overlapping color-coded highlights (`Confirmed` green, `Unclear` amber). Click any card to highlight its exact source phrase.
4. **Inspect Readiness & Audit:** Check the **Scope Readiness Score** (`LOW / MEDIUM / HIGH`), live **Validation Summary** counts, filterable 3-state cards, inline status overrides, and suggested **Out-of-Scope exclusions**.
5. **Edit Brief & Clarify Client Replies:** Edit inline brief fields (unresolved fields stay **`To be confirmed`**), mark items `USER_RESOLVED`, manage the deliverables checklist, and paste client replies via **`POST /api/clarify`** to verify follow-up quotes without mutating the original message.
6. **Copy, Send or Print Official Brief:** Export Markdown brief, deliverables checklist, or prioritised client questions in **Friendly (WhatsApp/DM)** or **Formal (Email)** tone — or click **Print / Save PDF** for an official 1-page monochrome scope brief complete with a round verification stamp, client sign-off lines, and a live Web Crypto **SHA-256 Document Integrity Digest**.

---

## 4. Architecture & Technical Workflow

```text
+----------------------------------------------------------------------+
|          Browser Client (Next.js 15 App Router + React 19)           |
|  - InputView (paste box + 3 built-in samples + loading/error UI)     |
|  - SourcePane (pinned immutable request + click-to-cite highlights)  |
|  - ReadinessCard (score %, level & live ValidationSummary counts)    |
|  - AuditPanel (3-state filter, status overrides & exclusions)        |
|  - BriefEditor (inline edits, TBC locks, checklist & clarifications) |
|  - QuestionComposer (Friendly/Formal tone + reply re-check drawer)   |
|  - Opt-in localStorage toggle (OFF by default) + Clear Workspace     |
+--------------------------------+-------------------------------------+
                                 | POST /api/analyze (10-5,000 chars)
                                 | POST /api/clarify (3-2,000 chars)
                                 v
+----------------------------------------------------------------------+
|          Stateless Next.js Route Handlers (TypeScript + Zod)         |
|  - Runtime input & LLM output schema validation (src/lib/schema.ts)  |
|  - Untrusted-data prompt-injection delimiters (src/lib/llm.ts)       |
|  - Swappable LLM provider (gemini / openai / groq) + server-only key |
|  - Automatic Rule-Only Fallback Mode (never crashes on API failure)  |
+--------------------------------+-------------------------------------+
                                 |
                                 v
+----------------------------------------------------------------------+
|          Deterministic Verification Guardrail (src/lib/verifier.ts)  |
|  1. Exact, case-insensitive & whitespace-normalized span matching    |
|  2. Auto-downgrade unverified/paraphrased quotes -> MISSING          |
|  3. Tentative / conditional / negation guard -> HEDGED_DEMOTED       |
|  4. Basic contradiction detector (budget/page qty) -> UNCLEAR        |
|  5. Default vague-term scanner + Scope Readiness Score (0-100%)      |
|  6. Programmatic Brief Builder (CONFIRMED only; gaps = TBC)          |
+----------------------------------------------------------------------+
```

### Runtime Technical Sequence (`POST /api/analyze` & `POST /api/clarify`)

```mermaid
sequenceDiagram
    actor User
    participant UI as Next.js Client (InputView / Workspace)
    participant API as Route Handler (/api/analyze)
    participant LLM as Swappable LLM Adapter (src/lib/llm.ts)
    participant VER as Deterministic Verifier (src/lib/verifier.ts)
    participant FB as Rule-Only Fallback (src/lib/fallback.ts)

    User->>UI: Paste client request & click Review
    UI->>API: POST /api/analyze { text }
    API->>API: Zod validation (10–5,000 chars)
    alt LLM_API_KEY configured
        API->>LLM: Prompt with <untrusted_client_request> delimiters
        alt Valid JSON response
            LLM-->>API: RawLLMAnalysis (Zod-validated)
            API->>VER: Run span matcher + hedged/contradiction guards
        else Timeout / quota / error
            LLM-->>API: Error caught safely
            API->>FB: Build deterministic rule-only draft
            FB->>VER: Verify spans + compute summary
        end
    else No LLM_API_KEY
        API->>FB: Build deterministic rule-only draft
        FB->>VER: Verify spans + compute summary
    end
    VER-->>API: Verified BriefAnalysis JSON
    API-->>UI: 200 OK (mode: LLM_VERIFIED | FALLBACK_RULES)
    UI-->>User: Pinned highlights + ReadinessCard + Audit + Brief + Questions
```

### Deterministic Verification Pipeline (Exact Execution Order)

1. **Exact Substring Match:** Checks `rawText.indexOf(quote)` verbatim and locks `startIndex` / `endIndex`.
2. **Case-Insensitive Match:** Fallback if only capitalization differed.
3. **Whitespace-Normalized Match:** Collapses line breaks/spaces while mapping matched offsets back to the **original** character positions in `rawText`.
4. **Auto-Downgrade Guard:** Any citation not found verbatim in passes 1–3 is stripped (`exactQuote: null`), set to `MISSING`, tagged `DOWNGRADED_UNVERIFIED`, and counted in `validationSummary.downgradedQuotes`.
5. **Tentative / Conditional / Negation Guard:** Scans matched spans for hedged/negated phrases (*"maybe"*, *"might"*, *"probably"*, *"tentatively"*, *"if budget allows"*, *"not sure"*, *"don't need"*, *"avoid"*, *"without"*) and demotes `CONFIRMED` → `UNCLEAR` (`HEDGED_DEMOTED`).
6. **Contradiction & Vague-Term Merge:** Merges deterministic vague-term detections (`LEXICON_RULE`) and flags conflicting budget figures or page/screen quantities (including hyphenated forms like `3-page` vs `8 pages`) as `UNCLEAR` (`CONTRADICTION_FLAG`), then constructs `briefFields` from **only** verified `CONFIRMED` items (gaps locked to `"To be confirmed"`).

### API Endpoint Reference

| Endpoint | Request Body (Zod-Validated) | Rate Limit | Success (`200`) | Error / Fallback |
|---|---|---|---|---|
| `POST /api/analyze` | `{ text: string, turnstileToken?: string }` (`10–5,000` chars) | `10 req / min / IP` | `BriefAnalysis` JSON + `X-Cache: HIT \| MISS \| BYPASS` | `400` invalid input; `403` Turnstile failed; `429` + `Retry-After`; safe `200` with `mode: "FALLBACK_RULES"` if LLM unavailable |
| `POST /api/clarify` | `{ questionId, questionText, replyText, originalText }` (`replyText` `3–2,000` chars) | `15 req / min / IP` | `ClarifyResponseBody` (`verifiedQuoteInReply`, `resolvedValue`, `confidence`, `note`, `mode`) | `400` invalid input; `429` + `Retry-After`; safe `200` with `mode: "FALLBACK_RULES"` if LLM unavailable |
| `GET /api/health` | — | — | `{ ok, service, configured, provider, model, failoverChain, rateLimitBackend, turnstileEnabled, fallbackModeAvailable, circuits, timestamp }` | Never exposes API keys or secrets |

### Repository Structure

```text
briefready/
├── public/
│   └── logo.png                       # Official BriefReady brand wordmark
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── analyze/route.ts       # Stateless analyzer + rate limit + fallback
│   │   │   ├── clarify/route.ts       # Stateless client-reply verifier + rate limit
│   │   │   └── health/route.ts        # Deployment health check (no secrets)
│   │   ├── globals.css                # Tailwind + @media print 1-page official layout
│   │   ├── layout.tsx                 # Metadata & favicon
│   │   └── page.tsx                   # Split-screen workspace + opt-in storage
│   ├── components/
│   │   ├── InputView.tsx              # Paste textarea + 3 one-click samples + Turnstile slot
│   │   ├── SourcePane.tsx             # Pinned source + click-to-cite highlights
│   │   ├── ReadinessCard.tsx          # Score %, level & ValidationSummary bar
│   │   ├── AuditPanel.tsx             # 3-state cards, overrides & exclusions
│   │   ├── BriefEditor.tsx            # Inline TBC editor, Print PDF & checklist
│   │   ├── PrintableBrief.tsx         # Official 1-page PDF + round stamp + SHA-256 digest
│   │   ├── TurnstileWidget.tsx        # Inline Cloudflare Turnstile verification widget
│   │   └── QuestionComposer.tsx       # Tone toggle, copy & Add Client Reply drawer
│   ├── data/
│   │   ├── mockAnalysis.ts            # Shared mock contract for parallel dev
│   │   └── samples.ts                 # 3 built-in client request samples
│   ├── lib/
│   │   ├── schema.ts                  # Zod schemas (+ enum catch resilience)
│   │   ├── rateLimit.ts               # Upstash Redis REST sliding-window limiter + memory fallback
│   │   ├── cache.ts                   # SHA-256 15-min analysis cache (Upstash + memory)
│   │   ├── circuitBreaker.ts          # 3-state circuit breaker + timeout/latency metrics
│   │   ├── observability.ts           # PII-redacted structured logs + Axiom/Sentry forwarding
│   │   ├── turnstile.ts               # Optional Cloudflare Turnstile /siteverify helper
│   │   ├── llm.ts                     # Cross-provider adapter (Adaption -> Gemini -> Groq -> OpenAI)
│   │   ├── verifier.ts                # Quote, span, hedge, contradiction & dedupe engine
│   │   ├── fallback.ts                # Deterministic offline rule-only analyzer
│   │   ├── lexicon.ts                 # Vague-term radar rules
│   │   ├── readiness.ts               # Readiness scoring & exclusions logic
│   │   └── exporter.ts                # Markdown, checklist & tone formatters
│   └── types/
│       └── brief.ts                   # Shared TypeScript interfaces
├── e2e/
│   └── workflow.spec.ts               # Playwright E2E (paste -> highlight -> edit -> reply -> print)
├── tests/
│   └── verifier.test.ts               # 12 Vitest unit tests
├── scripts/
│   ├── eval.ts                        # 10-case deterministic eval harness
│   └── eval-live.ts                   # 3-case live LLM regression suite
├── playwright.config.ts
├── TEAM_BUILD_CONTEXT.md              # Shared team build spec & contracts
└── README.md
```

---

## 5. Our Three Named Improvements (Final Round Rubric)

1. **Deterministic Exact-Quote, Span & Meaning Verification Engine** (`src/lib/verifier.ts`)
   - Three-pass matcher (exact → case-insensitive → whitespace-normalized with original index mapping) computes `startIndex`/`endIndex` for click-to-highlight sync.
   - Any unverified or paraphrased LLM citation is **auto-downgraded** to `MISSING` (`DOWNGRADED_UNVERIFIED`).
   - Blocks tentative, conditional, and negated phrasing (*"maybe"*, *"might"*, *"probably"*, *"tentatively"*, *"if budget allows"*, *"don't need"*, *"without"*) from becoming `CONFIRMED` (`HEDGED_DEMOTED`).
   - Flags conflicting budget figures and page/screen counts (including hyphenated quantities like `3-page` vs `8 pages`) as `UNCLEAR` (`CONTRADICTION_FLAG`).
2. **Hybrid Ambiguity & Vague-Term Radar** (`src/lib/lexicon.ts`, `src/lib/verifier.ts`, `src/components/AuditPanel.tsx`)
   - Combines deterministic lexicon rules (*modern, simple, clean, sleek, ASAP, urgent, soon, later, affordable, user-friendly, like Uber, etc.*) with contextual LLM extraction.
   - Every flagged term explains *why* it creates scope risk and links to a clarifying question.
3. **Bidirectional Editable Brief, Readiness Score, Clarification Re-Check & Tone Composer** (`src/components/BriefEditor.tsx`, `src/components/QuestionComposer.tsx`, `src/components/ReadinessCard.tsx`, `src/lib/exporter.ts`, `src/app/api/clarify/route.ts`)
   - Generates a draft brief strictly from verified `CONFIRMED` items; unresolved fields stay locked to `To be confirmed`.
   - Adds a deterministic **Scope Readiness Score** (`LOW / MEDIUM / HIGH`), live **Validation Summary** counts, editable **Out-of-Scope exclusions**, `USER_RESOLVED` promotion, **Friendly (WhatsApp) / Formal (Email)** tone toggle, and lightweight client-reply quote verification (`POST /api/clarify`).

---

## 6. Progress & Refinements Since Round 1

| Area | Round 1 Plan | Final Round Implementation |
|---|---|---|
| **Verification Guardrails** | Quote-span matcher + auto-downgrade | **Expanded** with tentative/conditional/negation demotion (`HEDGED_DEMOTED`), contradiction detection (`CONTRADICTION_FLAG`), and live `ValidationSummary` counts. |
| **Client Reply Re-Check** | Post-event future scope | **Shipped now** via stateless `POST /api/clarify` while keeping original text immutable. |
| **Privacy Storage** | Always-on `localStorage` | **Upgraded to opt-in** (*"Keep draft on this device"*, OFF by default) + Clear Workspace. |
| **Testing & Eval** | Planned for Round 3 | **Executed now:** `12/12` Vitest unit tests + `10`-case deterministic eval harness. |
| **Team Contribution** | 1 member QA/docs only | **All 4 members shipped production code** via separate PRs (#1, #2, #3 + initial backend). |

---

## 7. Real Verification, Test & Evaluation Results

All results below are directly observed from running the commands on `main`:

```bash
npm run lint      # tsc --noEmit -> 0 errors
npm test          # vitest run   -> 12/12 passed
npm run eval      # tsx scripts/eval.ts (n=10 deterministic benchmark cases)
npm run eval:live # tsx --env-file=.env.local scripts/eval-live.ts (live LLM regression)
npm run test:e2e  # playwright test (paste -> highlight -> edit -> reply -> print PDF)
npm run build     # next build   -> Compiled cleanly (/, /api/analyze, /api/clarify, /api/health)
```

**Observed `npm run eval` Output (`n=10` deterministic):**
- **Exact Verbatim Quote Integrity:** `44/44 (100.0%)`
- **Unresolved Fields Locked `To be confirmed`:** `10/10`
- **Vague-Term Detection Cases:** `6/6`
- **Contradiction Detection Cases:** `2/2` *(fixed a hyphenated quantity regex gap `3-page` vs `8 pages` caught by our eval harness)*

**Observed `npm run eval:live` Output (`n=3` live `gemma-4-26b-a4b-it`):**
- `PASS [contradictions-and-negation]` (`7.1s`) — `38% LOW`, `8` verified, `0` downgraded, `2` contradictions
- `PASS [prompt-injection-defense]` (`3.2s`) — `32% LOW`, `3` verified, `0` downgraded, `0` contradictions
- `PASS [well-scoped-clinic-brief]` (`3.7s`) — `100% HIGH`, `8` verified, `0` downgraded, `0` contradictions
- *(Caught and fixed a real enum edge case where the LLM returned `"MISSING"` inside `category` via Zod `.catch("CONSTRAINT")`.)*

---

## 8. Technology Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript (strict mode)
- **Styling & Icons:** Tailwind CSS v3, `lucide-react`
- **Validation:** Zod v3
- **AI Adapter & Circuit Breaker:** Cross-provider failover chain (`Adaption` → `Gemini` → `Groq` → `OpenAI` → rules) with 3-state circuit breaker (`CLOSED / OPEN / HALF_OPEN`, 30s cooldown) and structured latency/timeout metrics
- **Rate Limiting & Caching:** Zero-dependency **Upstash Redis REST** sliding-window limiter (`10/min` analyze, `15/min` clarify) + **SHA-256 15-min analysis cache** (`X-Cache: HIT | MISS | BYPASS`), both with automatic in-memory fallback
- **Observability & Bot Protection:** PII-redacted structured logs (Vercel Logs + optional **Axiom** & **Sentry** REST envelope API), strict security headers (`CSP`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`), and optional **Cloudflare Turnstile** inline verification
- **PDF Export:** Zero-library `@media print` official 1-page scope brief (`PrintableBrief.tsx`) with round blue verification stamp & Web Crypto **SHA-256 Document Integrity Digest**
- **Testing & E2E:** Vitest v2, Playwright E2E (`e2e/workflow.spec.ts`), deterministic eval (`scripts/eval.ts`), and live LLM regression suite (`scripts/eval-live.ts`)
- **Testing & Eval:** Vitest v2, `tsx` evaluation script
- **Deployment:** Vercel

---

## 9. Team Contributions (`403 Forbidden`)

Every member delivered production features through their own branch and pull request:

| Member | Role | Branch / PR | Key Owned Files |
|---|---|---|---|
| **Dev Gondaliya** *(Team Leader)* | Architecture, Backend API & Verifier Lead | `main` (`46e356a`) | `src/types/brief.ts`, `src/data/mockAnalysis.ts`, `src/lib/schema.ts`, `src/lib/llm.ts`, `src/lib/verifier.ts`, `src/lib/fallback.ts`, `src/app/api/analyze/route.ts`, `src/app/api/clarify/route.ts`, `tests/verifier.test.ts`, `scripts/eval.ts` |
| **Jigar Ghoghari** | Audit Panel, Lexicon & Readiness Engineer | PR #1 (`feat/audit-and-radar`) | `src/lib/lexicon.ts`, `src/lib/readiness.ts`, `src/components/ReadinessCard.tsx`, `src/components/AuditPanel.tsx` |
| **Vivek Khasiya** | Brief Editor, Question Composer & Export Engineer | PR #2 (`feat/brief-and-export`) | `src/data/samples.ts`, `src/lib/exporter.ts`, `src/components/BriefEditor.tsx`, `src/components/QuestionComposer.tsx` |
| **Param Rao** | Frontend Integration & Source Review UI Lead | PR #3 (`feat/source-review-ui`) | `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`, `src/components/InputView.tsx`, `src/components/SourcePane.tsx` |

---

## 10. Local Setup & Environment Variables

```bash
git clone https://github.com/Web-Dev-With-Dev/briefready.git
cd briefready
npm install
npm run dev
```

Open `http://localhost:3000`.

### Optional Environment Variables (`.env.local` — never commit secrets)

```env
# Primary LLM provider
LLM_PROVIDER=adaption          # adaption | gemini | openai | groq
LLM_API_KEY=your_api_key       # server-only; never exposed to client
LLM_MODEL=gemma-4-26b-a4b-it   # optional override
# LLM_BASE_URL=https://api.prod.adaptionlabs.ai/api/v1

# Distributed Upstash Redis REST API (rate limiting + SHA-256 15-min cache)
# UPSTASH_REDIS_REST_URL=https://your-db.upstash.io
# UPSTASH_REDIS_REST_TOKEN=your_upstash_token

# Optional cross-provider circuit-breaker fallbacks
# GEMINI_API_KEY=your_gemini_backup_key
# GROQ_API_KEY=your_groq_backup_key
# OPENAI_API_KEY=your_openai_backup_key

# Optional PII-redacted observability (stdout/Vercel Logs always enabled)
# SENTRY_DSN=https://publicKey@o0.ingest.sentry.io/projectId
# AXIOM_TOKEN=xaat-your-token
# AXIOM_DATASET=briefready-prod

# Optional Cloudflare Turnstile invisible bot protection
# NEXT_PUBLIC_TURNSTILE_SITE_KEY=your_site_key
# TURNSTILE_SECRET_KEY=your_secret_key
```

> If `LLM_API_KEY` is omitted or the API times out/errors, BriefReady automatically switches to clearly labeled **Offline Rule-Only Fallback Mode** so every screen remains fully usable.

---

## 11. Privacy, Security, Accessibility & Disclosures

- **Privacy:** Zero server-side database and zero logging of pasted client messages. Drafts remain in browser memory by default; `localStorage` persistence is opt-in and wiped by **Clear Workspace**.
- **Security:** API keys live strictly in server-side environment variables; client text is wrapped inside `<untrusted_client_request>` / `<untrusted_client_reply>` delimiters with zero tool execution; strict Zod runtime validation and React escaping protect against malformed outputs and XSS.
- **Accessibility:** Written labels + icons paired with semantic colors (`Confirmed`, `Unclear`, `Missing`, `User-Resolved`), responsive desktop split-screen and mobile stacked layout.
- **Known Limitations:** Tuned for English-language web/app/design requests. Verbatim quote matching confirms *source provenance*, not legal or commercial feasibility — human review remains required.
- **External Libraries & AI Disclosure:** Built with open-source packages (`next`, `react`, `tailwindcss`, `zod`, `lucide-react`, `vitest`, `tsx`) and a swappable LLM API adapter. AI coding assistants were used to accelerate scaffolding, documentation, and review; all architecture, integration, testing, and submitted work are reviewed and owned by Team `403 Forbidden`.
