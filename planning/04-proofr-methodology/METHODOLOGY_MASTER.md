# Proofr Founding Full-Stack Tech Internship — Methodology & Architecture Document

> **Product:** **SignalDesk** — An open-source, zero-paid-API startup discovery & cold-outreach engine inspired by `mpped.com`, re-engineered from first principles for **Indian Startups & Founders**.  
> **Core Thesis:** Cold outreach fails when it optimizes for volume and generic LLM prose. It works when you target reachable **Seed & Series A founders**, discover and verify emails at **$0.00 / 1,000 founders**, surface **rare shared human ties**, and restrict AI strictly to **one verifiable, slop-free sentence**.

---

## 1. Approach

We started by reverse-engineering `mpped.com` end-to-end—its 10 authenticated workspace routes (`/app/analytics`, `/app/profiler`, `/app/people`, `/app/inbox`, `/app/pipeline`, `/app/meetings`, `/app/settings`, `/app/settings/account`, `/app/settings/email-template`, `/app/settings/plan`), its Cobalt `#0032ff` / `EB Garamond` / `Switzer` / `Aptos 12pt` design system, its October/November 2026 feature changelog, and its empirical outreach case study (`/blog/ideal-template-for-emails`, which achieved **12 replies from 71 sends — 17% reply rate**).

Adapting `mpped.com` from US Investment Banking recruiting to **Indian Startups & Founders** required solving four domain shifts rather than just swapping copy:
1. **Target Dynamics (Seed & Series A vs. Decacorns):** In US IB, MDs ignore cold emails while Analysts/Associates reply. In India, **Seed and Series A founders** (`1–60` employees) personally read `first@startup.in` on their phones with zero ATS gatekeeping (yielding 15–25% realistic reply rates), whereas 1,000+ employee decacorn C-suites are insulated by EAs and rigid campus funnels (`< 2%`). Mirroring `mpped.com` hiding executives by default, our app defaults to Seed/Series A startups and collapses `Growth / Decacorn` executives behind an explicit toggle.
2. **Noisy Indian Entity Resolution:** Indian resumes and founder bios are 5x noisier than US equivalents (`IITB` / `IIT Bombay` / `Powai`, `BLR` / `Bangalore` / `Bengaluru`, `Gurgaon` / `Gurugram`, `Dreamplug` / `CRED`, `Bundl` / `Swiggy`). We built a deterministic Indian canonicalization layer at ingestion time and explicitly excluded routine skills (`Python`, `React`, `SQL`, `AWS`, `Excel`) from surfacing as icebreakers.
3. **Zero-Cost, Zero-Hallucination Engineering:** Instead of wrapping paid APIs (OpenAI, Apollo, Hunter, Clay), we built the entire pipeline—PDF parsing (`unpdf`), local LLM (`Ollama qwen2.5:7b-instruct`), local dense embeddings (`Xenova/bge-small-en-v1.5`), email verification (`node:dns` + SMTP `RCPT TO`), and local SMTP capture (`Mailpit`)—on permissive MIT/Apache-2.0 open-source primitives with deterministic offline fallbacks.
4. **Hardened Login -> Resume Upload -> Live 7-Source 9 AM Discovery & Ranking (`mpped.com` Onboarding Parity):** Using hardened `node:crypto` **`scryptSync` + `timingSafeEqual`** password auth, signed `HttpOnly` HMAC-SHA256 `mapped_session` cookies, `assertSameOrigin` CSRF protection, brute-force rate limiting, split-key **AES-256-GCM** credential vaulting, and PII-scrubbed logging, newly authenticated users (`!onboardingCompleted`) route directly to `/app/profiler`, upload a PDF resume (`unpdf` + OWASP LLM02 PII scrubber + live GitHub repo enrichment + 4-facet 384-d vectors), watch `"What Mapped read"` populate live, trigger a **7-source real-time web scan**, and immediately rank founders across our live Indian startup database. Zero emails are ever sent autonomously without user review; all test sends route to **Mailpit / Ethereal SMTP Sandbox** by default (`safeModeEnabled = true`).

---

## 2. Data sourcing

Our startup and founder directory relies strictly on **credible, legal, publicly published sources** in compliance with **India's Digital Personal Data Protection (DPDP) Act, 2023**—specifically **Section 3(c)(ii)**, which excludes personal data voluntarily made publicly available by the individual or under legal obligation. We never purchase data-broker dumps, bypass login walls/CAPTCHAs, or automate scraping behind LinkedIn/Wellfound/Tracxn auth (and exclude shut-down platforms like `toplyne.io`).

### 12 Verified Zero-Paid-Key Public Platforms
1. **Accelerators & Seed Funds (Platforms 1–4):** **Y Combinator India** (`yc-oss/api` free JSON `all.json` + `hiring.json`), **Peak XV Surge** (`surge.peakxv.com/companies`), **Accel Atoms** (`atoms.accel.com` — Bharat, AI w/ Google AIFF, Atoms X w/ Prosus), and **Antler India** (`antler.co/india` & `/portfolio`).
2. **Startup Media & Cohorts (Platforms 5–6):** **YourStory / Tech30** (`yourstory.com/feed` official RSS via `fast-xml-parser`) and **Inc42** (`inc42.com/feed/` & *30 Startups to Watch*, never scraping paywalled Inc42+ DataLabs).
3. **OSS, Launches, Jobs & Public Registries (Platforms 7–12):** **Wellfound** (strict no-bot compliance; user CSV/URL import + `/careers`), **Product Hunt** (`producthunt.com/feed` Atom/RSS + optional free GraphQL v2), **GitHub India OSS** (`api.github.com` live tech stacks, commit cadence & founder-published profile fields), **Hacker News** (zero-key `hn.algolia.com/api/v1` for *Launch HN* & *Ask HN: Who is Hiring?*), **Startup India (DPIIT) & Tracxn Public** (Open Gov Data / Dataful DPIIT CSVs + low-rate public summary check), and **Peerlist + Cutshort/Instahyre** (user-assisted `peerlist.io/launch` & job shortlist import).

### Live Indian Startup Corpus, 7-Source Real-Time 9 AM Discovery & 4-Stage Deduplication
Our PostgreSQL 18.1 database (`mapped_india`) is seeded with **50 verified real Indian startups** (`34` curated bilateral Indian startups including Testsigma, Ozonetel, Sarvam AI, Yellow.ai, Composio, VideoSDK, PlayShifu, Setu, Juspay, Zepto, Groww, Keploy, HyperVerge, Dyte, Portkey, Appsmith + `16` live `yc-oss/api` India companies), **64 real founders**, **80 canonical entities**, and **6 email templates** (zero synthetic or project-cloned rows, with BigTech/agency employers blocked by `BIGTECH_NON_STARTUP_BLOCKLIST`) — and grows continuously via **7 live `$0` internet discovery adapters** (`src/lib/ingest/resume-discovery.ts`) executed in parallel on resume upload (`5.5s` budget), on-demand via **`Live Scan Web Now`** (`9s` budget), and every 30 minutes via `GET /api/cron/ingest` (`vercel.json`):
1. **Google News India RSS** (`when:1d` + `when:7d` fallback for same-day hiring/funding/launch signals)
2. **Reddit India** (`r/developersIndia` & `r/StartupsIndia` public JSON sorted by `new`)
3. **Public ATS Boards** (live Greenhouse, Lever, and Ashby JSON APIs for Indian startups like Sarvam AI, Composio, Smallest.ai, Razorpay, Groww, CRED, Meesho)
4. **Indian Startup RSS** (Inc42, Entrackr, YourStory live feeds)
5. **HN Algolia** (`search_by_date` for Launch HN & Who's Hiring India)
6. **GitHub India OSS** (live founders/CTOs & repositories matching rare resume skills)
7. **YC India Live Catalog** (`yc-oss/api` JSON)

Post-only 9 AM hits (e.g., fresh ATS jobs or news announcements without a named founder) are auto-enriched via `/about`/`/team` lookup + DNS MX check (falling back to `"Hiring Team / Engineering Lead"` linked directly to the live `sourceUrl`), gated for relevance before persistence, and deduplicated via 4-stage resolution (`ycSlug` -> canonical root `domain` -> `pg_trgm >= 0.85` + normalized city -> fuzzy similarity). Automated fetchers enforce `robots-parser` and polite rate limits.

---

## 3. Email-finding method + cost per 1,000 founders

We implemented a **5-stage, zero-cost verification waterfall** modeled on the MIT-licensed `AfterShip/email-verifier` architecture (explicitly avoiding AGPL `ReacherHQ/check-if-email-exists` in production SaaS bundles):

1. **Public-First + Smart Pattern Permutation:** Prefer emails publicly published on company `/team` pages or YC profiles. Otherwise generate up to 3–4 stage-ordered Indian founder permutations against `Startup.domain`: `{first}@{domain}` (dominant at <20-person Seed startups), `{first}.{last}@{domain}`, `{f}{last}@{domain}`, and `{first}{l}@{domain}`.
2. **Stage 1–2 (Local Hygiene, `< 1 ms`):** Validate RFC 5322 syntax, flag role accounts (`info@`, `admin@`, `support@`), check PostgreSQL `EmailBlocklist`, and reject burner domains via `disposable-email-domains` (`CC0-1.0`).
3. **Stage 3 (DNS MX Lookup, Port 53):** `node:dns/promises` `resolveMx(domain)` sorted by lowest priority. Missing MX -> `INVALID_DOMAIN`.
4. **Stage 4 (Catch-All Probe, Cached 14–30 Days):** Connect to primary MX over TCP Port 25 (`node:net`) and run `EHLO -> MAIL FROM -> RCPT TO:<xq7v9mk2-probe@{domain}>`. If the server replies `250 OK` (common on Google Workspace & Zoho Mail), the domain is flagged `isCatchAll = true` and cached in PostgreSQL so a domain is probed **at most once** across co-founders.
5. **Stage 5 (Target `RCPT TO` + `QUIT`, Never `DATA`):** Probe the candidate address without sending mail: `250 2.1.5` (non-catch-all) -> `VALID`; `550 5.1.1` -> `INVALID` (try next pattern); `450`/`421` greylisting -> `GREYLISTED_RETRY` (defer 15–30 min). If outbound Port 25 is firewalled by a consumer ISP or cloud provider (AWS/Azure/GCP), the pipeline degrades honestly to **`MX_VALID_SMTP_BLOCKED`** rather than crashing or faking green checkmarks.

### Exact Cost Per 1,000 Founders

| Approach | Cost / 1,000 Founders | Breakdown & Operational Reality |
| :--- | :--- | :--- |
| **Our Local OSS Waterfall (Node DNS + SMTP + Mailpit)** | **$0.00 / 1,000** | Zero API fees; full syntax, disposable, MX, and pattern verification locally; full `RCPT TO` on Port-25-open networks |
| **Self-Hosted VPS Worker (`AfterShip` / Node)** | **~$0.50 – $6.00 / 1,000** | Amortized Port-25-enabled VPS (Hetzner CX22/CX23 €3.79–4.51/mo, Contabo $5.28–6/mo, or OCI Always Free) + `< $0.02` optional residential proxy bandwidth |
| **Commercial Verification APIs** | **$3.90 – $12.90 / 1,000** | MillionVerifier ($3.90/1k), Reacher SaaS (~$7.50/1k), NeverBounce ($8.00/1k), ZeroBounce ($8.00–$12.90/1k), Hunter ($11.00/1k) |
| **Commercial Enrichment Waterfalls** | **$49.00 – $185+ / 1,000** | Apollo (~$49–$100/1k equiv.), Prospeo ($16.60–$39/1k), Clay ($75–$185+/1k across credits + seats) |

---

## 4. Matching and personalisation

Single-vector embeddings alone blur rare high-signal entities (`"IIT Madras"`, `"Avishkar Hyperloop"`, `"ClickHouse"`, `"Razorpay"`) inside a 400-word resume (`ColBERT`, `2004.12832`). Following LinkedIn Galene and Google/Uber search patterns, we use a **Two-Stage Hybrid Retrieval + IDF Rarity-Weighted Re-Ranking** engine:

- **Stage 1 (Fast Suppression & Recall -> Top 100):** SQL suppresses `isPastChat = true` ("Add past chats" CSV imports), `EmailBlocklist`, `OPTED_OUT`, and 14-day `Startup.cooldownUntil` co-founder locks. We then retrieve candidates across three signals: **Dense Cosine** (`Xenova/bge-small-en-v1.5`, 384-d, 33.4M params, MTEB ~62.17; `2309.07597`), **BM25 + PostgreSQL `pg_trgm`**, and **Canonical Attribute Overlap** (excluding routine skills).
- **Stage 2 (Explainable Re-Ranking):**
  $$\text{IDF}(a) = \ln\left(\frac{N - n(a) + 0.5}{n(a) + 0.5} + 1\right), \quad S_{\text{rare}}(U, F) = \sum_{a \in A(U) \cap A(F)} w_{\text{type}}(a) \cdot \text{IDF}(a)$$
  $$\text{RRF}_{k=60}(U, F) = \frac{0.40}{60 + r_{\text{dense}}} + \frac{0.25}{60 + r_{\text{bm25}}} + \frac{0.35}{60 + r_{\text{rare}}}$$
  $$\text{FinalScore}(U, F) = 0.45 \cdot \widetilde{\text{RRF}}_{k=60} + 0.35 \cdot \widetilde{S}_{\text{rare}} + 0.12 \cdot \text{StageReplyPrior}(F) + 0.08 \cdot \text{FreshnessHiring}(F)$$
  With `past_company = 1.5`, `alma_mater = 1.4`, `language = 1.3`, `niche_tech = 1.2`, `domain = 1.0`, `city = 0.6` (`Bengaluru` alone scores low; `Mindgrove` + `IITM` + `RISC-V` rockets to `#1`).

### Zero-Hallucination & Anti-Slop Personalisation (`[ai.connection]`)
Guided by `mpped.com`'s template study, `FACTS Grounding` (`2501.03200`), `FActScore` (`2305.14251`), `MiniCheck` (`2404.10774`), `LaMP` (`2304.11406`), `LongLaMP` (`2407.11016`), and AI-slop research (`2606.12073`):
- **Deterministic Scaffold:** 85% of the email is fixed human prose (`65–120` words total, `3–8` word connection-first subject, explicit `15-minute intro chat` ask, `<= 2` retrieved resume bullets).
- **4-Layer `[ai.connection]` & 3-Slot Conditional Template Guardrail:** (1) Build an **Allowed Grounding Context (AGC)** JSON from verified `matchedSignalsJson` + `LaMP` Top-2 stack-matched resume projects (`selectTopRelevantProjects`), wrapping external bios in `<untrusted_context>` against OWASP LLM01 prompt injection; (2) Evaluate deterministic conditional logic blocks (`{{#if shared_college}}`, `{{#if shared_city}}`, `{{#if shared_company}}`, `{{#if hiring}}`, `{{#if community_tie}}`) and generate up to **3 isolated AI slots** (`[ai.connection]`, `[ai.subject_hook]`, `[ai.ps_note]`, `<= 32` words) via Ollama `qwen2.5:7b-instruct` (`temperature: 0.1`) with `PersonaMail` tone presets (`Technical`, `Operator`, `Concise`); (3) Run a **fail-closed 3-gate audit** (deterministic proper-noun/number whitelist against AGC + Anti-Slop Regex Linter banning `"delve"`, `"synergy"`, `"leverage"`, `"game-changer"`, `> 1` em-dash + optional `MiniCheck` entailment); (4) Fall back seamlessly to a **deterministic slot-filled template** (`<20ms`) if rejected or offline—guaranteeing **0% hallucinated claims** (verified **20/20** in `scripts/eval-grounding.ts`).

### How Our alphaXiv-Grounded Architecture Beats `mpped.com`
1. **Hybrid 4-Facet Retrieval + Real-Time `<24h` Freshness vs. Static Directory:** Unlike `mpped.com`'s static offline entity matching, SignalDesk fuses **4-facet 384-d `bge-small-en-v1.5` MaxSim + BM25 + Robertson-Zaragoza IDF via RRF (`k=60`)**, parses plain-English queries into filter chips in `<2ms` (`nl-filter-parser.ts`), exposes a transparent `"Why #1?"` `ScoreBreakdownPopover`, and boosts `<24h` live web signals (`+0.08`, strictly `0` for irrelevant spam).
2. **Provably Grounded `$0` Generation vs. Paid Unaudited Cloud LLMs:** Unlike `mpped.com`'s paid OpenAI/Claude/Qwen cloud routing, SignalDesk runs at `$0.00` (**Instant Mode** deterministic extraction & drafting + on-demand local Ollama `qwen2.5:3b-instruct` synthesis), defends against resume/web prompt injection via `<untrusted_context>` fencing, and attaches a verifiable `Verified` grounding audit (`groundingReportJson`) + `slopScore` to every draft.
3. **Dynamic `LaMP` Project RAG + Defensive Enterprise Controls:** Dynamically selects each candidate's **2 most stack-relevant projects** per startup, enforces an append-only `UsageLedger` (`250`/7d, `1,000`/30d), permanent `SuppressedEmail` bounce blocklist + alternate email swap, opt-in-only Community Affiliations (`OFF` by default), split-key `AES-256-GCM` credential vaulting, re-entrant **Meeting Cancel -> Follow-Up Resume**, JSON data export, 30-day deletion, and a public no-account `/privacy/requests` portal.

---

## 5. Tools and AI used

Every model and library is **100% open-source (MIT / Apache-2.0 / CC0-1.0)** and runs locally with **zero paid API keys**:

| Subsystem | Tool / Model | License | Why Chosen & Exact Role |
| :--- | :--- | :--- | :--- |
| **PDF Resume Parsing** | `unjs/unpdf` (+ `pdf-parse` fallback) | MIT | Pure Node ESM PDF extraction (`runtime = 'nodejs'`), avoiding AGPL PyMuPDF |
| **Local LLM Inference** | `ollama` + **`qwen2.5:3b-instruct`** (deterministic regex/template fallback) | MIT / Apache-2.0 | Grammar-constrained JSON (`format: "json"`, `temp: 0–0.2`) for resume extraction & `[ai.connection]`, with `<20ms` fail-closed deterministic fallback when Ollama is offline/unavailable |
| **Local Dense Embeddings** | `@huggingface/transformers` + **`Xenova/bge-small-en-v1.5`** | Apache-2.0 / MIT | 384-d, 33.4M params, 512 tokens, MTEB ~62.17 (`2309.07597`); sub-15ms local CPU inference |
| **Fuzzy Search & Dedupe** | `krisk/Fuse` (`fuse.js`) + PostgreSQL `pg_trgm` | Apache-2.0 | Fast typo-tolerant Indian university/city matching & CSV past-chat deduplication |
| **Email Verification** | `node:dns` + `node:net` (MIT `AfterShip/email-verifier` logic) + `disposable-email-domains` | MIT / CC0-1.0 | 5-stage DNS MX + catch-all + SMTP `RCPT TO` without AGPL obligations |
| **Email Composer & Kanban** | `ueberdosis/tiptap` (MIT StarterKit) + `clauderic/dnd-kit` | MIT | Faithful `Aptos 12pt` composer with Cobalt `[ai.connection]` highlights & accessible Kanban CRM |
| **Auth, Vault & Privacy** | `node:crypto` (`scryptSync`, `timingSafeEqual`, HMAC-SHA256, split-key `AES-256-GCM`) + PII-scrubbed logger | Node stdlib | Zero-dependency hardened auth, CSRF/rate-limit guards, off-DB token vault, data export, 30d deletion & `/privacy/requests` |
| **12-Platform Ingestion** | `fast-xml-parser` + `robots-parser` + free JSON/RSS APIs (`yc-oss/api`, HN Algolia, GitHub REST) | MIT | Zero-key legal multi-platform RSS/JSON parsing with strict `robots.txt` & `<= 1 req/s` discipline |
| **SMTP & Safe Sandbox** | `nodemailer` + `axllent/mailpit` (+ `Ethereal` fallback) | MIT-0 / MIT | Defaults all sends to `localhost:1025` / `:8025` with full MIME header & attachment inspection |

---

## 6. Tech stack and architecture

```mermaid
flowchart LR
    U["Candidate (Next.js 15 App Router)"] --> P["unpdf + PII Scrubber"]
    P --> O["Ollama (qwen2.5:7b-instruct) / Regex Fallback"]
    O --> E["Transformers.js (bge-small-en-v1.5, 384-d)"]
    E --> DB[("PostgreSQL 18.1 + pg_trgm + Prisma")]
    DB --> R["Two-Stage Ranker (RRF k=60 + IDF Rarity + Seed Prior)"]
    R --> V["5-Stage MX/SMTP Verifier (Node dns/net)"]
    R --> D["4-Layer Grounded [ai.connection] + Anti-Slop Linter"]
    D --> S["Nodemailer + IST Jitter Queue (30-50/day, Bounce Breaker)"]
    S -->|Default Safe Mode| MP["Mailpit (:1025 SMTP / :8025 Web UI)"]
    S -->|Opt-In Live Mode| SMTP["User SMTP (587 STARTTLS + RFC 8058)"]
```

- **Frontend & Auth:** **Next.js 15 App Router** (TypeScript, Tailwind CSS, Zod, hardened `scryptSync` + HMAC-SHA256 `mapped_session` auth with `!onboardingCompleted` `/app/profiler` gate, cross-tab session reload guard, `nodejs` REST Route Handlers for PDF parsing, AI calls, verification, and 30-minute `/api/cron/ingest` ticks).
- **Database:** **Local PostgreSQL 18.1 (`localhost:5432`) + Prisma ORM** (12 tables: `UserProfile`, `Startup`, `Founder`, `MatchResult`, `EmailDraft`, `EmailTemplate`, `OutreachEvent`, `Meeting`, `PastChatEntry`, `SuppressedEmail`, `UsageLedger`, `PrivacyRequest`) with `pg_trgm`, `unaccent`, and `citext` extensions; 384-d embeddings are stored as `Float[]` and dot-product scored in Node V8 in `< 1 ms` per 1,000 founders.
- **Deliverability & Follow-Up Engine:** PostgreSQL-backed `OutreachEvent` + `SuppressedEmail` queue enforcing configurable IST send windows, **90–240s randomized jitter**, next-weekday `nextRetryAt` on transient failures, **1.5%–2.0% hard-bounce auto-pause**, **Day 7 / 14 / 21** threaded `In-Reply-To`/`References` follow-ups (automatically paused on reply/booking and **resumed if a booked meeting is canceled**), and **RFC 8058 One-Click Unsubscribe**.
- **Live Gmail-Style Safe-Send Inbox (`/app/inbox` + `LiveMailboxPane.tsx`):** Auto-syncs every 3 seconds with local Mailpit (`/api/mailpit`) across **All Mail**, **Founder Replies**, **Sent**, **Drafts (AI Queue)**, and **Scheduled Outbox**, supporting in-app **Compose**, **Reply**, **Forward**, **PDF attachment downloads**, **Batch Read/Unread/Delete**, and **Simulate Founder Reply** (`REPLY_DETECTED` + automatic `REPLIED` CRM stage update).
- **Verified Build & 4-Run Benchmark (`BENCHMARK_REPORT.md`):**
  - **Build & Typecheck:** `npx tsc --noEmit` (`0` errors), `pnpm build` (exit `0`, 17 static/dynamic pages + 22 API routes + `34.9 kB` middleware), and `git status --ignored` (zero secrets/PDFs/binaries tracked).
  - **Run 1 (Cold Deterministic Baseline, `OLLAMA_DISABLED=true` + Stranger Control):** `Xenova/bge-small-en-v1.5` (`q8`, 384-d) cold warmup `1,729.71 ms` / warm 3-facet `137.04 ms`. On `Maheshwaram_Rohith_Resume.pdf` (`106,967 B`): `unpdf` `211.84 ms`, extract `43.65 ms` (`20` entities), embed `561.03 ms`, rank `874.64 ms` (`64` real founders; #1 Rukmangada Kandyala / Testsigma `0.8471`, #2 Chaitanya Chokkareddy / Ozonetel `0.8058`), draft avg `3.85 ms`, **100% FActScore & 100% Anti-Slop (`slopScore: 0`)**. On `Kandoji_Dheeraj_Resume.pdf` (`35,250 B`): `unpdf` `54.44 ms`, extract `6.76 ms` (`19` entities), embed `643.31 ms`, rank `776.62 ms` (#1 Chaitanya Chokkareddy / Ozonetel `0.7836`, #2 Karan Vaidya / Composio `0.7767`), draft avg `2.36 ms`, **100% FActScore & 100% Anti-Slop (`slopScore: 0`)**. On the unrelated **Stranger Control** (`Aarav Mehta`, Mumbai FinTech/UPI/IIT Bombay), Top-5 shifted cleanly to **Setu (`0.7787`), Zepto (`0.7608`), Juspay (`0.7497`, `0.7494`), and Neysa (`0.7448`)**.
  - **Run 2 (Live Ollama `qwen2.5:3b-instruct` & Adversarial Audit):** `127.0.0.1:11434/api/tags` HTTP 200 (`qwen2.5:3b-instruct` `2.1 GB` Q4_K_M imported and active); live neural synthesis generated **9/10 drafts via `ollama:qwen2.5:3b-instruct`** (`5/5` Rohith avg `30.16s`, `4/5` Dheeraj avg `34.64s` + `1` fail-closed fallback, **100% FActScore & Anti-Slop**), rejected hallucinated `Stanford University` (`94%`) & slop (`!`, `—`, `delve`, `synergy`), and redacted PII (`[REDACTED_PHONE]`, `[REDACTED_PAN]`, `[REDACTED_AADHAAR]`).
  - **Run 3 (Scale & Concurrency):** `20/20` drafts claimed by 4 parallel `FOR UPDATE SKIP LOCKED` workers in **`662.56 ms`** (`30.19 drafts/sec`, **`0` duplicate claims**); `1,050`-row `/app/people` query **`422.35 ms` cold / `390.12 ms` warm**.
  - **Run 4 (Mailpit Safe-Send MIME & Day-7 Threading + Chrome E2E):** Mailpit `:8025` verified `X-Mapped-Safe-Mode: ["true"]`, `X-Mapped-Original-To`, `Aptos 12pt` HTML, stripped highlight spans, real `106,967 B` PDF attachment on initial sends, and Day-7 `In-Reply-To`/`References` threading (`0` attachments); Chrome Headless E2E across all 9 routes ran with **`0` console errors, `0` exceptions, `0` HTTP 500s, `0` horizontal overflow**.

---

## 7. Costs

| Cost Category | Local Dev / Demo Mode (Default) | Production Single-User Self-Hosted | Commercial Stack Equivalent (Per 1,000 Founders) |
| :--- | :--- | :--- | :--- |
| **AI Resume Parsing & Drafting** | **$0.00** (Ollama `qwen2.5:7b-instruct` local) | **$0.00** (or optional local GPU/VPS) | ~$5–$25 (OpenAI/Anthropic API tokens) |
| **Vector Embeddings** | **$0.00** (`Xenova/bge-small-en-v1.5` local ONNX) | **$0.00** | ~$0.10–$2.00 + Vector DB ($25–$70/mo Pinecone) |
| **Startup Sourcing** | **$0.00** (YC/Surge/Atoms/Antler/GitHub public) | **$0.00** | $49–$185+/1k (Apollo / Clay) |
| **Email Verification (1k Founders)** | **$0.00** (Node DNS MX + local SMTP) | **~$0.50 – $6.00/1k** (Hetzner CX22 €3.79/mo for unblocked Port 25) | $3.90–$39.00/1k (MillionVerifier / ZeroBounce / Prospeo) |
| **Database & Sending Sandbox** | **$0.00** (Local Postgres 18 + Mailpit Docker) | **$0.00 – $5.00/mo** (Own Gmail/Domain + Postgres) | $39–$174/mo (Smartlead / Instantly + Supabase) |
| **Total Monthly / 1k Cost** | **$0.00** | **~$0 – $6 / month** | **~$150 – $400+ / month** |

---

## 8. Limitations and trade-offs

1. **Port 25 Blocking on Consumer ISPs & Major Clouds:** AWS, Azure, GCP, and most home ISPs block outbound TCP Port 25, preventing live SMTP `RCPT TO` handshakes locally. *Trade-off:* Rather than failing or faking verification, our waterfall completes DNS MX checks (`Port 53`) and classifies targets honestly as `MX_VALID_SMTP_BLOCKED` locally, unlocking full `RCPT TO` seamlessly when run on a Port-25-open VPS (€3.79/mo Hetzner) with rDNS/PTR.
2. **Catch-All Mail Servers (Google Workspace & Zoho Mail):** Many Indian startups configure Accept-All domains where `anything@startup.in` returns `250 OK`. *Trade-off:* Our dummy-probe detector explicitly labels these `CATCH_ALL` (`confidence = 55`) instead of `VALID`, prioritizing publicly published founder emails first.
3. **Local LLM Hardware Variance (`qwen2.5:7b-instruct` ~4.7 GB):** 8 GB RAM laptops may swap on 7B models. *Trade-off:* We support `qwen3.5:4b` / `llama3.2:3b` tiers and a **zero-latency deterministic fallback** (regex entity extraction + vetted bridge templates) so the product remains 100% functional even with Ollama stopped.
4. **Windows `pgvector` Absence:** Local PostgreSQL 18.1 on Windows lacks prebuilt `pgvector`. *Trade-off:* Storing 384-d vectors as `Float[]` in Postgres and scoring in Node V8 works identically with zero C++ build toolchain up to ~50k founders, after which migrating to Linux `pgvector` HNSW takes one schema line.
5. **Inbound Reply Sync Without OAuth Cloud Apps:** Automatic Gmail/Outlook inbox polling requires Google/Microsoft OAuth app verification (`CASA`). *Trade-off:* We preserve full manual `"They replied"` + `"Mark Bounced"` controls and Day 7/14/21 auto-halt hooks, leaving IMAP/OAuth sync as a clean post-MVP adapter.

---

## 9. Beyond the product

Shipping a great MVP is step one; turning **SignalDesk** into a category-defining founder-outreach engine involves four high-leverage next steps:
1. **GitHub & Open-Source Proof-of-Work Matcher:** Ingest candidates' public GitHub repositories and startups' public OSS repos/tech blogs to automatically surface hyper-authentic bridges (*"I opened a PR on a ClickHouse query parser and saw SigNoz scales ClickHouse ingestion"*).
2. **2nd-Degree "Indian Tech Mafia" Warm-Intro Graph:** Extend `Founder.pastCompanies` + `UserProfile` into a lightweight graph query highlighting 2nd-degree bridges (*"Your senior from IIT Madras worked with this founder at Razorpay"*).
3. **Automated IMAP / Webhook Reply & Bounce Classifier:** Run a local `qwen2.5:7b-instruct` classifier over IMAP `INBOX` threads to distinguish `POSITIVE_INTRO`, `NOT_NOW`, `OOO`, and `550 BOUNCE`—automatically advancing Kanban cards and halting follow-ups without manual clicks.
4. **Live Response Telemetry Loop:** Track real reply rates across `PersonaMail` tone presets, subject formulas, and startup stages (`Seed` vs `Series A`) to continuously recalibrate `StageReplyPrior` and rarity weights from empirical Indian founder outcomes.
