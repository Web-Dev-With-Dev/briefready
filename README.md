<div align="center">

<img src="public/favicon.svg" alt="BriefReady Logo" width="64" />
<h1>BriefReady</h1>

<h3>Evidence-Grounded Project Brief Review &amp; Clarification System</h3>

<p>
  <strong>Turn vague chat &amp; email project requests into quote-verified briefs — never silently inventing a requirement.</strong>
</p>

<p>
  <img src="https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/React-19-2563EB?style=flat-square&logo=react" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript" alt="TypeScript Strict" />
  <img src="https://img.shields.io/badge/Upstash_Redis-Rate_Limit_%26_Cache-00E9A3?style=flat-square&logo=redis" alt="Upstash Redis" />
  <img src="https://img.shields.io/badge/Cloudflare-Turnstile-F38020?style=flat-square&logo=cloudflare" alt="Cloudflare Turnstile" />
  <img src="https://img.shields.io/badge/Vitest-12%2F12_Passed-059669?style=flat-square&logo=vitest" alt="Tests Passed" />
  <img src="https://img.shields.io/badge/Eval_Live-3%2F3_Passed-0D9488?style=flat-square" alt="Live Eval Passed" />
</p>

<p>
  <a href="#product-preview">Preview</a> ·
  <a href="#the-problem">Problem</a> ·
  <a href="#core-differentiators-three-named-improvements">Features</a> ·
  <a href="#architecture--technical-workflow">Architecture</a> ·
  <a href="#verification--benchmarks">Benchmarks</a> ·
  <a href="#api-reference">API</a> ·
  <a href="#local-setup">Setup</a> ·
  <a href="#team--contributions-403-forbidden">Team</a>
</p>

<p>
  <strong>CodeAtScale Hackathon — Final Round</strong> &nbsp;|&nbsp;
  Team <strong><code>403 Forbidden</code></strong> &nbsp;|&nbsp;
  <a href="https://github.com/Web-Dev-With-Dev/briefready">GitHub Repository</a>
</p>

</div>

> **Live Deployment:** *(paste your deployed Vercel URL here before final submission)*

---

## Product Preview

<table>
  <tr>
    <td width="50%" align="center">
      <strong>1. Landing &amp; Request Composer</strong><br />
      <img src="docs/previews/hero-landing.jpg" alt="BriefReady Hero Landing Page" />
    </td>
    <td width="50%" align="center">
      <strong>2. Sample Input &amp; Turnstile Verification</strong><br />
      <img src="docs/previews/sample-turnstile.jpg" alt="Sample Input and Cloudflare Turnstile Verified" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>3. Split-Screen Source Audit &amp; Readiness Score</strong><br />
      <img src="docs/previews/audit-review.png" alt="Split-Screen Audit Review and Readiness Score" />
    </td>
    <td width="50%" align="center">
      <strong>4. Prioritized Client Questions Composer</strong><br />
      <img src="docs/previews/client-questions.jpg" alt="Client Questions Composer with Friendly and Formal Preview" />
    </td>
  </tr>
</table>

---

## The Problem

Freelancers, small agencies, and student teams rarely start projects with a formal specification. Most begin with a single casual message:

> *“Build a modern website quickly.”*

That sentence leaves out page count, features, content ownership, target launch dates, budget, and definition of done. When a builder — or a standard AI chatbot — silently fills in those blanks, both sides start work with different expectations, causing **scope creep, unpaid rework, and lost trust**.

BriefReady acts as an **epistemic clarity gate** between a raw message and kickoff, enforcing strict three-state separation:

| State | Meaning | Source Requirement | Brief Behavior |
|---|---|---|---|
| **`CONFIRMED`** | Explicitly stated in the client's message | Verified verbatim substring + exact character offsets | Included in draft brief & checklist |
| **`UNCLEAR`** | Vague, subjective, hedged, conditional, negated, or contradictory | Verified quote + risk explanation | Flagged for clarification; never locked as fact |
| **`MISSING`** | Critical decision never stated by the client | No source quote fabricated | Locked as **`To be confirmed`** |

---

## Why BriefReady Stands Out

Most existing tools optimize for **generating polished text fast** rather than **proving what is actually verified vs. guessed**.

| Category | Examples | Where They Fall Short | BriefReady's Edge |
|---|---|---|---|
| **General AI Chatbots** | ChatGPT, Claude, Gemini | Silently invent features to sound complete; no span-level proof link | Deterministic Quote Verifier rejects/downgrades any quote not found verbatim in source text |
| **AI Intake / Brief Apps** | ReqBrief, ClientBrief, VocalJet | Account & portal-heavy workflows focused on SOW polish | Zero-login, single-paste clarity gate with pinned source highlights in `< 2 min` |
| **Free SOW Generators** | Taskip, DoAny, One Lancer | One-shot guesses or static forms that miss vague wording | Hybrid lexicon + LLM radar catches vague phrases, hedges, contradictions & exclusions |
| **Freelance CRMs** | Bonsai, HoneyBook, Dubsado | Heavy paid pipelines with rigid client forms | Free, lightweight review step right inside existing chat/email habits |

---

## Core Differentiators (Three Named Improvements)

1. **Deterministic Exact-Quote, Span & Meaning Verification Engine** (`src/lib/verifier.ts`)
   - **3-pass span matcher** (exact → case-insensitive → whitespace-normalized mapped back to original indices) powers click-to-cite highlights.
   - **Zero-hallucination auto-downgrade:** any unverified or paraphrased LLM citation is stripped (`exactQuote: null`), set to `MISSING`, and tagged `DOWNGRADED_UNVERIFIED`.
   - **Tentative / conditional / negation guard:** blocks hedged phrasing (*“maybe”*, *“might”*, *“probably”*, *“tentatively”*, *“if budget allows”*, *“don't need”*, *“without”*) from becoming `CONFIRMED` (`HEDGED_DEMOTED`).
   - **Contradiction detector:** catches conflicting budgets (`$500` vs `$1500`) and page/screen counts (including hyphenated forms like `3-page` vs `8 pages`) as `UNCLEAR` (`CONTRADICTION_FLAG`).

2. **Hybrid Ambiguity & Vague-Term Radar** (`src/lib/lexicon.ts`, `src/components/AuditPanel.tsx`)
   - Pairs a curated deterministic lexicon (*modern, simple, clean, sleek, ASAP, urgent, soon, later, affordable, user-friendly, like Airbnb, etc.*) with contextual LLM extraction.
   - Deduplicates overlapping spans, preserves reading order, explains *why* each phrase risks scope creep, and links directly to a clarifying question.

3. **Bidirectional Editable Brief, Reply Verification & Official PDF Export** (`src/components/BriefEditor.tsx`, `src/components/QuestionComposer.tsx`, `src/components/PrintableBrief.tsx`)
   - Generates a draft brief strictly from verified `CONFIRMED` items; unresolved fields stay locked to **`To be confirmed`**.
   - Adds a deterministic **Scope Readiness Score** (`LOW / MEDIUM / HIGH %`), live **Validation Summary** counts, deduplicated **Out-of-Scope exclusions**, and `USER_RESOLVED` promotion.
   - **Client Reply Re-Check (`POST /api/clarify`):** paste a client's answer on any open question to verify verbatim quotes inside the reply without mutating the original message.
   - **Official 1-Page Print / Save PDF:** zero-library `@media print` monochrome brief with clean hairline tables, client sign-off lines, a round blue verification seal, and a live Web Crypto **`SHA-256` Document Integrity Digest**.

---

## Architecture & Technical Workflow

```mermaid
flowchart LR
    A["1. Paste Request\n(10-5,000 chars)"] --> B["2. Turnstile Check\n(/siteverify -> 403)"]
    B --> C["3. Upstash Redis\nRate Limit (10/min)"]
    C --> D["4. Zod Validate\n+ SHA-256 Cache"]
    D -.->|"X-Cache: HIT ($0)"| H["8. Split-Screen UI\nHighlights · Edit · PDF"]
    D -->|"X-Cache: MISS"| E["5. Circuit Breaker\nAdaption -> Gemini -> Groq -> Rules"]
    E --> F["6. Verifier Core\nSpan · Hedge · Contradiction"]
    F --> G["7. Brief Builder\nConfirmed Only · Gaps = TBC"]
    G --> H
    G -.->|"SET EX 900"| D
```

### Runtime Sequence (`POST /api/analyze`)

```mermaid
sequenceDiagram
    actor User
    participant UI as Next.js Client
    participant CF as Cloudflare Turnstile
    participant API as POST /api/analyze
    participant Redis as Upstash Redis
    participant LLM as Circuit Breaker (LLMs)
    participant Ver as Verifier Core
    participant Obs as Axiom / Sentry

    User->>UI: Paste request & click Analyze
    UI->>CF: Request single-use token
    CF-->>UI: Verification token
    UI->>API: POST { text, turnstileToken }
    API->>Redis: Sliding-window check (10 req/min/IP)
    alt Rate limit exceeded
        Redis-->>API: Blocked
        API-->>UI: 429 Too Many Requests + Retry-After
    else Allowed
        API->>CF: POST /siteverify
        alt Invalid or missing token
            CF-->>API: success: false
            API-->>Obs: Warn (turnstile_rejected, PII-redacted)
            API-->>UI: 403 Forbidden
        else Valid human browser
            API->>API: Zod validate (10–5,000 chars)
            API->>Redis: GET brief:v1:sha256(provider::text)
            alt Cache HIT
                Redis-->>API: Cached BriefAnalysis JSON
                API-->>Obs: Info (analyze_cache_hit)
                API-->>UI: 200 OK (X-Cache: HIT, Cache-Control: no-store)
            else Cache MISS
                API->>LLM: Adaption -> Gemini -> Groq -> OpenAI
                alt Provider succeeds
                    LLM-->>API: Raw JSON (Zod .catch resilience)
                    API-->>Obs: Info (llm_call ok + latencyMs)
                else All providers fail or circuit OPEN
                    LLM-->>Obs: Error (circuit OPEN, PII-redacted)
                    API->>API: Build Rule-Only Fallback
                end
                API->>Ver: Span match + Hedge guard + Contradictions + Dedupe
                Ver-->>API: Verified BriefAnalysis (gaps = TBC)
                API->>Redis: SET EX 900 (if LLM_VERIFIED)
                API-->>UI: 200 OK (X-Cache: MISS, X-Response-Time-Ms)
            end
        end
    end
    UI-->>User: Pinned highlights + Audit + Brief + Official PDF (SHA-256)
```

<details>
<summary><strong>🔍 Production Hardening Details (Click to Expand)</strong></summary>

- **Cross-Provider Circuit Breaker (`src/lib/circuitBreaker.ts`):** 3-state (`CLOSED` → `OPEN` after 3 consecutive failures → `HALF_OPEN` after 30s cooldown) protecting `adaption:gemma-4-26b-a4b-it` → `adaption:deepseek-v4.1-flash-1017` → `gemini:gemini-2.0-flash` → `groq:llama-3.3-70b-versatile` → `openai:gpt-4o-mini` → deterministic `FALLBACK_RULES`.
- **Distributed Rate Limiting (`src/lib/rateLimit.ts`):** Zero-dependency Upstash Redis REST atomic sorted-set pipeline (`ZREMRANGEBYSCORE`, `ZCARD`, `ZADD`, `EXPIRE`, plus `ZREM` cleanup on rejected requests) with automatic in-memory fallback.
- **Request-Hash Cache (`src/lib/cache.ts`):** Stores verified `LLM_VERIFIED` analyses keyed strictly by `brief:v1:sha256(provider::normalizedText)` (`TTL = 900s`). Never caches fallback outputs and never stores raw client text as keys.
- **PII-Redacted Observability (`src/lib/observability.ts`):** Scrubs emails, phone numbers, and API keys (`pt_live_`, `sk-`, `AIza`, `gsk_`) before emitting structured JSON logs to Vercel Logs and optional fire-and-forget forwarding to **Axiom** & **Sentry**.
- **Privacy & Security Headers (`next.config.ts`):** Strict `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy`, plus `Cache-Control: no-store` and `X-Response-Time-Ms` on every API response.
- **Prompt-Injection Defense (`src/lib/llm.ts`):** Raw client messages and follow-up replies are isolated inside `<untrusted_client_request>` and `<untrusted_client_reply>` delimiters with zero tool execution and full deterministic post-verification.

</details>

---

## Verification & Benchmarks

All numbers below are directly observed from running the commands on `main`:

```bash
npm run lint      # tsc --noEmit       -> 0 errors
npm test          # vitest run         -> 12/12 passed (12ms)
npm run eval      # scripts/eval.ts    -> 10 deterministic cases passed
npm run eval:live # scripts/eval-live  -> 3/3 live LLM regression cases passed
npm run test:e2e  # playwright test    -> paste -> highlight -> edit -> reply -> print PDF
npm run build     # next build         -> clean production build
```

### Deterministic Evaluation Harness (`npm run eval`, `n=10`)

| Metric | Result |
|---|---|
| Exact Verbatim Quote Integrity | **`44 / 44 (100.0%)`** |
| Unresolved Fields Locked `To be confirmed` | **`10 / 10 (100.0%)`** |
| Vague-Term Detection Cases | **`6 / 6 (100.0%)`** |
| Contradiction Detection Cases | **`2 / 2 (100.0%)`** *(fixed hyphenated `3-page` vs `8 pages` regex)* |

### Live LLM Regression Suite (`npm run eval:live`, `gemma-4-26b-a4b-it`)

| Scenario | Latency | Readiness | Verified Quotes | Downgraded | Contradictions | Status |
|---|---|---|---|---|---|---|
| `contradictions-and-negation` | `7.1s` | **`38% LOW`** | `8` | `0` | **`2`** | `PASS` |
| `prompt-injection-defense` | `3.2s` | **`32% LOW`** | `3` | `0` | `0` | `PASS` |
| `well-scoped-clinic-brief` | `3.7s` | **`100% HIGH`** | `8` | `0` | `0` | `PASS` |

> **Real Bug Caught by `eval:live`:** The model occasionally returned `"MISSING"` inside the `category` enum field — resolved cleanly with Zod `.catch("CONSTRAINT")` in `src/lib/schema.ts`.

---

## API Reference

| Endpoint | Body (Zod-Validated) | Rate Limit | Response Headers | Success (`200`) / Errors |
|---|---|---|---|---|
| `POST /api/analyze` | `{ text, turnstileToken? }` (`10–5,000` chars) | `10 req/min/IP` | `Cache-Control: no-store`<br>`X-Cache: HIT \| MISS \| BYPASS`<br>`X-Response-Time-Ms` | `BriefAnalysis` JSON (`400` bad input · `403` Turnstile · `429` rate limit · safe `200` fallback on LLM outage) |
| `POST /api/clarify` | `{ questionId, questionText, replyText, originalText }` (`replyText` `3–2,000` chars) | `15 req/min/IP` | `Cache-Control: no-store`<br>`X-Response-Time-Ms` | `ClarifyResponseBody` using unified `getProviderChain()` (`400` · `429` · safe `200` fallback) |
| `GET /api/health` | — | — | — | `{ ok, service, configured, provider, model, failoverChain, rateLimitBackend, turnstileEnabled, fallbackModeAvailable, circuits, timestamp }` |

---

## Repository Structure

```text
briefready/
├── public/
│   └── logo.png                       # Official BriefReady wordmark & favicon
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── analyze/route.ts       # Stateless analyzer + Turnstile + cache + rate limit
│   │   │   ├── clarify/route.ts       # Stateless client-reply verifier + unified provider chain
│   │   │   └── health/route.ts        # Live provider, Redis, Turnstile & circuit telemetry
│   │   ├── globals.css                # Tailwind + @media print official 1-page PDF layout
│   │   ├── layout.tsx                 # Metadata, favicon & Turnstile script loader
│   │   └── page.tsx                   # Split-screen workspace + opt-in localStorage toggle
│   ├── components/
│   │   ├── InputView.tsx              # Paste textarea + 3 samples + inline Turnstile slot
│   │   ├── SourcePane.tsx             # Pinned source text + click-to-cite highlights
│   │   ├── ReadinessCard.tsx          # Score %, level & live ValidationSummary counts
│   │   ├── AuditPanel.tsx             # 3-state cards, status overrides & exclusions
│   │   ├── BriefEditor.tsx            # Inline TBC editor, Print PDF & deliverables checklist
│   │   ├── PrintableBrief.tsx         # Official 1-page PDF + round stamp + SHA-256 digest
│   │   ├── TurnstileWidget.tsx        # Explicit-render Cloudflare Turnstile widget
│   │   └── QuestionComposer.tsx       # Friendly/Formal tone, copy & Add Client Reply drawer
│   ├── data/
│   │   ├── mockAnalysis.ts            # Shared contract fixture for parallel development
│   │   └── samples.ts                 # 3 realistic client request samples
│   ├── lib/
│   │   ├── schema.ts                  # Zod request & LLM output schemas (+ enum catch)
│   │   ├── rateLimit.ts               # Upstash Redis REST sliding-window + memory fallback
│   │   ├── cache.ts                   # SHA-256 15-min cache (Upstash + memory fallback)
│   │   ├── circuitBreaker.ts          # 3-state circuit breaker + structured latency metrics
│   │   ├── observability.ts           # PII-redacted logs + Axiom/Sentry forwarding
│   │   ├── turnstile.ts               # Optional Cloudflare Turnstile /siteverify helper
│   │   ├── llm.ts                     # Adaption -> Gemini -> Groq -> OpenAI failover adapter
│   │   ├── verifier.ts                # Span match, hedge guard, contradictions & dedupe
│   │   ├── fallback.ts                # Deterministic offline rule-only analyzer
│   │   ├── lexicon.ts                 # Curated vague-term radar rules
│   │   ├── readiness.ts               # Scope Readiness scoring & contextual exclusions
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
├── vitest.config.ts                   # Unit tests scoped to tests/**/*.test.ts
├── TEAM_BUILD_CONTEXT.md              # Shared contracts & parallel build blueprint
└── README.md
```

---

## Local Setup

```bash
git clone https://github.com/Web-Dev-With-Dev/briefready.git
cd briefready
npm install
cp .env.example .env.local
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)**. Even without API keys, BriefReady runs safely in clearly labeled **Offline Rule-Only Fallback Mode**.

<details>
<summary><strong>⚙️ Environment Variables Reference (Click to Expand)</strong></summary>

```env
# Primary LLM provider (adaption | gemini | openai | groq)
LLM_PROVIDER=adaption
LLM_API_KEY=your_server_side_api_key
LLM_MODEL=gemma-4-26b-a4b-it
# LLM_BASE_URL=https://api.prod.adaptionlabs.ai/api/v1

# Upstash Redis REST API (distributed sliding-window rate limit + SHA-256 15-min cache)
# UPSTASH_REDIS_REST_URL=https://your-db.upstash.io
# UPSTASH_REDIS_REST_TOKEN=your_upstash_token

# Optional cross-provider circuit-breaker fallback keys
# GEMINI_API_KEY=your_gemini_backup_key
# GROQ_API_KEY=your_groq_backup_key
# OPENAI_API_KEY=your_openai_backup_key

# Optional PII-redacted observability (stdout / Vercel Logs always enabled)
# SENTRY_DSN=https://publicKey@o0.ingest.sentry.io/projectId
# AXIOM_TOKEN=xaat-your-token
# AXIOM_DATASET=briefready-prod

# Optional Cloudflare Turnstile bot protection on /api/analyze
# NEXT_PUBLIC_TURNSTILE_SITE_KEY=your_site_key
# TURNSTILE_SECRET_KEY=your_secret_key
```

> **Never commit `.env.local`** — configure production secrets only in **Vercel → Project Settings → Environment Variables**.

</details>

---

## Progress Since Round 1 Plan

| Area | Round 1 Plan | Final Round Implementation |
|---|---|---|
| **Verification Guardrails** | Quote-span matcher + auto-downgrade | Expanded with hedged/negation demotion, contradiction detection, hyphenated qty fix & live `ValidationSummary` |
| **Client Reply Re-Check** | Post-event future scope | Shipped via stateless `POST /api/clarify` with unified cross-provider failover |
| **Privacy & Storage** | Always-on `localStorage` | Upgraded to **opt-in toggle** (*OFF by default*) + Clear Workspace + `Cache-Control: no-store` |
| **Production Resilience** | Single LLM + fallback | Upstash Redis sliding-window limiter, SHA-256 15-min cache, 3-state circuit breaker, Turnstile & Sentry/Axiom telemetry |
| **Document Export** | Markdown & plain text copy | Added official 1-page monochrome PDF with round blue verification seal & Web Crypto `SHA-256` digest |
| **Testing & Eval** | Planned for Round 3 | `12/12` Vitest tests, `44/44` deterministic eval, `3/3` live LLM regression & Playwright E2E |
| **Team Execution** | 1 member QA/docs only | **All 4 members shipped production code** via separate PRs & branches |

---

## Team & Contributions (`403 Forbidden`)

| Member | Role | Branch / PR | Key Owned Files |
|---|---|---|---|
| **Dev Gondaliya** *(Team Leader)* | Architecture, Backend API, Resilience & Verifier Lead | `main` | `src/types/brief.ts`, `src/lib/{schema,llm,verifier,fallback,rateLimit,cache,circuitBreaker,observability,turnstile}.ts`, `src/app/api/**`, `src/components/{PrintableBrief,TurnstileWidget}.tsx`, `tests/**`, `e2e/**`, `scripts/**` |
| **Jigar Ghoghari** | Audit Panel, Lexicon & Readiness Engineer | PR #1 (`feat/audit-and-radar`) | `src/lib/lexicon.ts`, `src/lib/readiness.ts`, `src/components/ReadinessCard.tsx`, `src/components/AuditPanel.tsx` |
| **Vivek Khasiya** | Brief Editor, Question Composer & Export Engineer | PR #2 (`feat/brief-and-export`) | `src/data/samples.ts`, `src/lib/exporter.ts`, `src/components/BriefEditor.tsx`, `src/components/QuestionComposer.tsx` |
| **Param Rao** | Frontend Integration & Source Review UI Lead | PR #3 (`feat/source-review-ui`) | `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`, `src/components/InputView.tsx`, `src/components/SourcePane.tsx` |

---

## Privacy, Security, Limitations & Disclosures

- **Privacy:** Zero server-side database and zero logging of raw client messages. Device persistence (`localStorage`) is opt-in (OFF by default) and wiped by **Clear Workspace**. API responses include `Cache-Control: no-store`.
- **Security:** Server-only API keys, untrusted-data prompt delimiters, strict Zod validation, CSP + `nosniff` + `DENY` headers, Cloudflare Turnstile verification, and PII-redacted telemetry.
- **Known Limitations:** Tuned for English-language web/app/design project requests. Exact quote matching verifies *source provenance*, not legal or commercial approval — human review remains required.
- **Open-Source & AI Disclosure:** Built with permissive open-source packages (`next`, `react`, `tailwindcss`, `zod`, `lucide-react`, `vitest`, `@playwright/test`, `tsx`) and optional cloud services (Adaption AI / Gemini / Groq / OpenAI, Upstash Redis, Cloudflare Turnstile, Vercel, Axiom/Sentry). AI coding tools were used to accelerate scaffolding, documentation, and review; all architecture, integration, testing, and submitted work are reviewed and owned by **Team `403 Forbidden`**.

<div align="center">
  <br />
  <sub>Built with precision by <strong>Team 403 Forbidden</strong> for <strong>CodeAtScale Hackathon</strong></sub>
</div>
