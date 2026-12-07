# SignalDesk — Proofr Tech Internship Methodology & Architecture Document

**Author:** Maheshwaram Rohith  
**Portfolio:** [https://rohithprofile.github.io/](https://rohithprofile.github.io/)  
**Live Deployment:** [https://signaldesk-brown.vercel.app](https://signaldesk-brown.vercel.app)  
**Source Repository:** [https://github.com/rohith2157/signaldesk](https://github.com/rohith2157/signaldesk)  
**Verified Against Codebase:** `C:\Task_Intern\mapped` (`BENCHMARK_REPORT.md`, `prisma/schema.prisma`, `src/lib/*`, `src/worker/scheduler.ts`, `vercel.json`)

---

## Executive Summary

**SignalDesk** is an open-source, zero-paid-API startup discovery, bilateral matching, and grounded cold-outreach engine inspired by `mpped.com` and re-engineered from first principles for the **Indian Seed & Series A startup ecosystem**.

Generic cold-email tools fail because they optimize for volume and unaudited LLM prose. SignalDesk instead targets reachable early-stage decision-makers, verifies founder email patterns at **$0.00 / 1,000 founders**, computes explainable bilateral affinity from **3-facet 384-d semantic vectors + IDF-weighted canonical rarity**, and constrains generative AI to **one verifiable 15–28 word `[ai.connection]` bridge sentence** guarded by a deterministic **FActScore Lite** entity audit, an **Anti-Slop** regex linter, and **Cloud Safe-Send** isolation.

### Verified System Snapshot (`BENCHMARK_REPORT.md` & `scripts/edge-audit.ts`)

| Engineering Gate | Verification Command / Target | Observed Result |
| :--- | :--- | :--- |
| **TypeScript Static Check** | `npx tsc --noEmit` | **PASS** (`0` errors) |
| **Production Build** | `pnpm build` (`prisma generate && next build`) | **PASS** (`17` pages, `22` API routes, `34.9 kB` middleware) |
| **Edge Case & Guardrail Suite** | `scripts/edge-audit.ts` | **PASS** (`32 / 32` assertions) |
| **Browser E2E Audit** | Chrome Headless (`1440×900` CDP across 9 views) | **PASS** (`0` console errors, `0` exceptions, `0` HTTP `>= 500`, `0` horizontal overflow) |
| **Database Seed Corpus** | PostgreSQL 18.1 (`mapped_india`) | `50` real Indian startups, `64` real founders, `80` canonical entities, `6` templates |
| **Grounding & Anti-Slop Pass Rate** | Run 1 & Run 2 (`BENCHMARK_REPORT.md`) | **100.0%** (`10 / 10` Top-5 drafts, `slopScore === 0`) |
| **Worker Queue Concurrency** | `4` racing `FOR UPDATE SKIP LOCKED` workers | `20 / 20` drafts in `662.56 ms` (`30.19 drafts/sec`, `0` duplicate claims) |
| **1,050+ Row Scale Query** | `/app/people` Prisma query (`totalScore DESC`) | `422.35 ms` cold / `390.12 ms` warm |

---

## 1. System Overview & Core Architecture

Adapting `mpped.com` from US Investment Banking recruiting to Indian tech startups required four architectural shifts implemented directly in the SignalDesk codebase:

1. **Seed & Series A Decision-Maker Focus:** Late-stage decacorns filter applicants through ATS queues (`< 2%` cold reply rates), whereas Indian Seed and Series A founders (`11–250` headcount) actively read `first@domain` emails. Growth/C-suite executives (`seniorityTier >= 3` or `isExecutiveHidden = true`) are collapsed behind a **"Hide Senior Execs"** toggle by default in `PeopleDirectoryClient.tsx`.
2. **Indian Entity Canonicalization (`src/lib/canonical-entities.ts`):** Indian resumes and founder profiles contain high-variance aliases (`Anurag University` / `CVSR`, `IIT Bombay` / `IITB` / `Powai`, `Bengaluru` / `Bangalore` / `BLR`, `CRED` / `Dreamplug`, `Swiggy` / `Bundl`). An `80`-entry `CANONICAL_SEED` dictionary normalizes these across 13 `EntityCategory` classes while excluding 20 generic `ROUTINE_SKILLS` (`Python`, `React`, `SQL`, `AWS`, `Docker`, etc.) from inflating scores or appearing as icebreakers.
3. **Zero-Paid-API Local Stack (`package.json`):** Built exclusively on permissive open-source primitives—Next.js 15 App Router, React 19, TypeScript 5.9, Tailwind CSS v4, PostgreSQL 18 (`pg_trgm`, `unaccent`, `citext`) + Prisma 6.19, `unpdf` 3.0, `@huggingface/transformers` 4.3 (`Xenova/bge-small-en-v1.5` `q8` ONNX), Ollama (`qwen2.5:3b-instruct`), `disposable-email-domains`, `nodemailer`, `@tiptap/react`, `@tanstack/react-table` + `@tanstack/react-virtual`, and `@dnd-kit/core`.
4. **End-to-End Authenticated Workspace:** Hardened `node:crypto` `scryptSync` + `timingSafeEqual` authentication and HMAC-SHA256 `HttpOnly` `mapped_session` cookies (`src/lib/auth.ts`) route new users through `/app/profiler` -> `/app/people` -> `/app/inbox` -> `/app/pipeline` -> `/app/meetings` -> `/app/analytics` -> `/app/settings`.

---

## 2. Startup Database Curation Methodology

### 2.1 Seeded Baseline: 50 Real Indian Startups & 64 Founders

SignalDesk contains **zero synthetic or project-cloned startups**. As verified in `src/lib/startup-sync.ts` and `BENCHMARK_REPORT.md`, `scripts/seed-india.ts` populates `50` real Indian startups and `64` real founders:
- **34 Curated Bilateral Startups (`48` named founders):** Hand-curated with rich `educationTags`, `pastCompanyTags`, `domainTags`, `languages`, `homeCity`, `publicHookFacts`, and `techStack` vectors.
- **16 Live `yc-oss/api` India Companies (`16` founding-team records):** Fetched dynamically from `https://yc-oss.github.io/api/companies/all.json` (`7,000 ms` timeout), filtered for `India`, `Bengaluru`, `Bangalore`, `Mumbai`, `Hyderabad`, `Delhi`, and `Gurugram`, and deduplicated against the curated set by canonical root domain (`Startup.domain`).

#### Distribution of the 34 Curated Indian Startups (`src/lib/startup-sync.ts`)

| Dimension | Breakdown Across Curated Corpus (`n = 34`) |
| :--- | :--- |
| **By Stage** | **Series A:** `11` (`HyperVerge`, `Dyte`, `Testsigma`, `Sarvam AI`, `Setu`, `Appsmith`, `Neysa`, `100ms`, `Krutrim`, `DevRev`, `Ozonetel`) · **Seed:** `8` (`Keploy`, `Composio`, `Portkey`, `VideoSDK`, `Bolna AI`, `Smallest.ai`, `Dodo Payments`, `Kodo`) · **Series B+:** `8` (`PlayShifu`, `Juspay`, `Yellow.ai`, `Hasura`, `Sprinto`, `Ultrahuman`, `Smallcase`, `Pixis`) · **Growth (collapsed by default):** `7` (`Groww`, `Zepto`, `Razorpay`, `Postman`, `BrowserStack`, `Ather Energy`, `Darwinbox`) |
| **By Sector** | **AI/Infra:** `11` · **DevTools:** `8` · **FinTech:** `7` · **SaaS:** `4` · **DeepTech:** `3` · **Consumer:** `1` |
| **By City** | **Bengaluru:** `26` · **Mumbai:** `4` · **Hyderabad:** `2` · **Delhi NCR:** `1` · **Pune:** `1` |
| **Provenance Badges** (`sourceBadges[]`) | `INC42` (`26`), `YOURSTORY` (`20`), `YC_INDIA` (`7` curated + `16` live), `GITHUB_OSS` (`7`), `HN_ALGOLIA` (`3`), `PEAK_XV_SURGE` (`2`), `ACCEL_ATOMS` (`2`), `ANTLER_INDIA` (`1`), `PEERLIST` (`1`), `YC_INDIA_PEER` (`1`), `SWECHA_VISWAM` (`1`) |

### 2.2 Selection Rubric & Legal Guardrails

- **Public-Only Provenance (DPDP Act 2023 Sec. 3(c)(ii)):** Records are sourced strictly from public accelerator directories (`yc-oss/api`, Peak XV Surge, Accel Atoms, Antler India), public GitHub OSS organizations, Peerlist/HN launches, and public editorial trackers (Inc42, YourStory). Every `Startup` row persists `sourceName`, `sourceBadges[]`, `sourceUrl`, `sourceUrlsJson`, and `verifiedAt`.
- **Decision-Maker Seniority Tiering:** Every `Founder` row carries `seniorityTier` (`1` = Co-Founder/CEO/CTO/Founding Eng, `2` = VP/Head, `3` = Growth C-Suite) and `isExecutiveHidden` so early-stage builders surface ahead of insulated executives.
- **Root-Domain Deduplication:** `Startup.domain` is indexed as `@unique @db.Citext`, preventing duplicate entries when a company appears across multiple cohorts (e.g., `Composio` in `GITHUB_OSS`, `HN_ALGOLIA`, and `YOURSTORY`).

### 2.3 Runtime HN / GitHub Live Discovery (`src/lib/live-discovery.ts`)

When a candidate uploads a resume (`POST /api/profile/resume`), `discoverLiveStartupsForCandidate` executes two non-blocking real-time discovery queries in parallel (`Promise.allSettled`, `1,500 ms` `AbortSignal.timeout` per request, `<= 2.6 s` total budget) using the candidate's extracted `city` and highest-signal `nicheTech`/`skills`:
1. **Hacker News Algolia (`hn.algolia.com/api/v1/search_by_date`):** Queries `${topTech} ${city} startup` (`tags=story`, `hitsPerPage=6`), strips `Launch HN:` / `Show HN:` prefixes, and captures thread provenance (`hn.news.ycombinator.com/item?id=...`).
2. **GitHub Search API (`api.github.com/search/repositories`):** Queries `${topTechToken} ${city}` (`sort=updated`, `per_page=5`), extracting repositories that publish an independent product `homepage` domain.

Both adapters enforce a 26-domain `BLOCKED_DISCOVERY_DOMAINS` blocklist (filtering out `github.com`, `linkedin.com`, `youtube.com`, `x.com`, `ycombinator.com`, `vercel.app`, `inc42.com`, `yourstory.com`, `.github.io`, `.blogspot.com`, etc.), deduplicate against existing PostgreSQL `Startup.domain` rows, embed 3-facet 384-d vectors, and persist up to `4` fresh startups tagged `LIVE_WEB` (`LIVE_HN` / `LIVE_GITHUB`) immediately prior to ranking.

---

## 3. Resume Parsing, OWASP PII Scrubbing & Bilateral Matching Engine

### 3.1 PDF Extraction, Spaced-Header Normalization & OWASP LLM02 Scrubbing (`src/lib/ai/extract-profile.ts`)

1. **Binary & Size Validation (`parseResumePdfBuffer`):** Verifies the `%PDF-` magic header, enforces `MAX_RESUME_PDF_BYTES = 5 MB`, extracts text in Node.js via `unpdf` (`getDocumentProxy` + `extractText({ mergePages: true })`), and rejects image-only scans under `MIN_RESUME_TEXT_CHARS = 50`.
2. **Spaced Small-Caps Header Repair (`normalizeSpacedHeaders`):** Reconstructs stylized PDF headings such as `"P R OJ E C TS"` -> `PROJECTS` and `"E D U C AT I O N"` -> `EDUCATION` before deterministic section splitting (`splitSections`) and project/metric extraction (`extractProjectsDeterministic`).
3. **OWASP LLM02 PII Scrubbing (`scrubPiiForLlm`):** Strips `\u0000` null bytes and redacts Indian **PAN** (`[REDACTED_PAN]`), 12-digit **Aadhaar** (`[REDACTED_AADHAAR]`), and `+91` / 10-digit **Indian mobile numbers** (`[REDACTED_PHONE]`) before any LLM inference or database persistence.
4. **Prompt Injection Fencing & Grounded Merge:** `sanitizeUntrustedResume` truncates to `12,000` chars, strips injected XML tags, and wraps resume text in `<untrusted_context>`. When Ollama (`qwen2.5:3b-instruct`, `temperature: 0`, `format: "json"`, `45 s` timeout) returns fields, `isGroundedInText` validates every school, skill, project, club, and hobby against the source text or canonical aliases; if Ollama is offline or times out, deterministic regex + canonical extraction completes in `< 45 ms`.

### 3.2 3-Facet 384-d Vector Pipeline (`src/lib/embeddings.ts`)

Every `UserProfile` and `Founder` stores four 384-dimensional `Float[]` vectors computed concurrently via `embedThreeFacets`:
- **`vecTechnical`:** Niche stack (`nicheTech`) + extracted project one-line summaries (or founder `techStack` + `domainTags`).
- **`vecDomain`:** Target sectors + target roles + degree/headline (or startup `sector` + `subSector` + `description`).
- **`vecPersonal`:** University + hometown + high school + outside-work bio + clubs + hobbies + languages.
- **`vecCombined`:** Full scrubbed resume or full founder/startup corpus.

**Local vs. Serverless Execution:** Locally, `@huggingface/transformers` loads quantized **`Xenova/bge-small-en-v1.5`** (`dtype: "q8"`, `mean` pooling, L2-normalized, cached in `.cache/hf-models`), achieving **`1,729.71 ms` cold warmup** and **`137.04 ms` warm 3-facet embedding**. On Vercel (`VERCEL === "1"`) or when `DISABLE_LOCAL_ONNX === "true"`, `getExtractor()` transparently switches to **`deterministicEmbed384`** — a zero-dependency 384-d L2-normalized dual-FNV-1a feature-hashing vectorizer combining word unigrams (`1.0`), bigrams (`0.75`), and character trigrams (`0.25`).

### 3.3 Exact Ranking Formulas (`src/lib/matcher.ts`)

`computeMatchesForUser` evaluates every non-opted-out founder not present in `PastChatEntry` (`isPastChatMatch`) using four signals and persists both the composite `totalScore` and Reciprocal Rank Fusion `rrfScore`:

1. **Bilateral Rarity-Weighted IDF Affinity (`rarityOverlapScore`):** For each shared canonical entity $k \in E(U) \cap E(F)$ (after filtering out `ROUTINE_SKILLS` via `isRoutineCanonicalKey`), using category weight $w(k)$ (`CATEGORY_WEIGHTS`) and corpus document frequency $\text{df}(k)$ across $N$ active founders:
   $$\text{IDF}(k) = \ln\!\left(1 + \frac{N}{1 + \text{df}(k)}\right), \qquad \text{rawAffinity} = \sum_{k \in E(U) \cap E(F)} w(k) \cdot \text{IDF}(k)$$
   $$\text{rarityOverlapScore} = \min\!\left(1,\; 1 - e^{-\text{rawAffinity} / 14}\right)$$
   *(Direct `HIGH_SCHOOL` string matches receive an explicit `3.5 * ln(1 + N/2)` bonus if not already matched via `CANONICAL_SEED`.)*

2. **3-Facet `dotCosine` Semantic Similarity (`semanticScore`):**
   $$\text{semanticScore} = \text{clamp}_{[0,1]}\!\Big(0.50 \cdot \cos(v_{\text{tech}}^U, v_{\text{tech}}^F) + 0.30 \cdot \cos(v_{\text{dom}}^U, v_{\text{dom}}^F) + 0.20 \cdot \cos(v_{\text{pers}}^U, v_{\text{pers}}^F)\Big)$$

3. **Lexical BM25-Proxy (`bm25Score`):** Computed over `ROUTINE_SKILLS`-filtered tokens $T_U, T_F$:
   $$\text{bm25Score} = \min\!\left(1,\; \frac{|T_U \cap T_F|}{\sqrt{|T_U| \cdot |T_F|}} \cdot 2.2\right)$$

4. **Hiring Intent & Stage Propensity (`hiringIntentScore`, `stagePropensityScore`):**
   - `hiringIntentScore` = $\min(1,\; \mathbf{1}_{\text{isHiringSignal}} \cdot 0.45 + (\text{tier}=1 ? 0.35 : \text{tier}=2 ? 0.15 : 0) + (\text{emailConf} \ge 90 ? 0.20 : \text{emailConf} \ge 75 ? 0.10 : 0))$
   - `stagePropensityScore`: `PRE_SEED = 1.0`, `SEED = 1.0`, `SERIES_A = 0.85`, `BOOTSTRAPPED = 0.80`, `SERIES_B_PLUS = 0.50`, `GROWTH = 0.25`.

5. **Composite Ranking & RRF ($k=60$):**
   $$\text{totalScore} = 0.40 \cdot \text{rarityOverlapScore} + 0.35 \cdot \text{semanticScore} + 0.15 \cdot \text{hiringIntentScore} + 0.10 \cdot \text{stagePropensityScore}$$
   $$\text{rrfScore} = 61 \cdot \left(\frac{0.40}{60 + r_{\text{dense}}} + \frac{0.35}{60 + r_{\text{rare}}} + \frac{0.25}{60 + r_{\text{bm25}}}\right)$$
   Results are sorted deterministically by `totalScore DESC`, tie-broken by `rarityOverlapScore DESC` then `semanticScore DESC`.

### 3.4 Verified Two-Resume & Stranger-Resume Benchmark (`BENCHMARK_REPORT.md`)

| Candidate Profile | PDF Parse + Extract | 3-Facet Embed + Rank (64 Founders) | Top-3 Ranked Real Indian Founders (`totalScore`) |
| :--- | :---: | :---: | :--- |
| **Maheshwaram Rohith** (`106,967 B` PDF, `20` entities) | `211.84 ms` + `43.65 ms` | `561.03 ms` + `874.64 ms` | **#1 Rukmangada Kandyala** · Testsigma (`0.8471`, 8 ties) · **#2 Chaitanya Chokkareddy** · Ozonetel (`0.8058`, 7 ties) · **#3 Pratheep Velicherla** · Testsigma (`0.7985`, 5 ties) |
| **Kandoji Dheeraj** (`35,250 B` PDF, `19` entities) | `54.44 ms` + `6.76 ms` | `643.31 ms` + `776.62 ms` | **#1 Chaitanya Chokkareddy** · Ozonetel (`0.7836`, 5 ties) · **#2 Karan Vaidya** · Composio (`0.7767`, 5 ties) · **#3 Rukmangada Kandyala** · Testsigma (`0.7639`, 5 ties) |
| **Aarav Mehta** *(Stranger Control: IIT Bombay / Mumbai / FinTech & Rust)* | — (`348` chars) | Sub-second rank | **#1 Sahil Kini** · Setu (`0.7787`) · **#2 Kaivalya Vohra** · Zepto (`0.7608`) · **#3 Sheetal Lalwani** · Juspay (`0.7497`) |

---

## 4. $0.00 / 1,000 Founder Email Discovery & Verification Waterfall

Instead of paying commercial enrichment/verification vendors, SignalDesk executes a **5-stage local waterfall** in `src/lib/email-verifier.ts` (exposed via `POST /api/email-verify`, returning `costUsd: 0.0`):

1. **Stage 0 — GitHub Commit Patch Lookup (`lookupGithubCommitEmail`, parallelized with Stage 2):** Queries `api.github.com/users/{handle}/events/public?per_page=10` (`1,200 ms` timeout) for a `PushEvent`, fetches `/repos/{repo}/commits/{head}.patch` (`1,200 ms` timeout), and parses the `From:` author email while rejecting `noreply.github.com`, `noreply`, and disposable domains.
2. **Stage 1 — Disposable Domain & Role Account Filter (`< 1 ms`):** Checks domains against the CC0-1.0 `disposable-email-domains` package (`DISPOSABLE`, `confidence: 5`) and flags generic role prefixes (`info@`, `support@`, `hello@`, `careers@`, `jobs@`, `hr@`, etc.).
3. **Stage 2 — DNS MX Resolution (`resolveMxWithTimeout`, Port 53):** Executes `node:dns/promises` `resolveMx(domain)` (`1,200 ms` live timeout), sorts by lowest MX priority, and classifies the mail provider (`Google Workspace`, `Zoho Mail`, `Microsoft 365`, `ImprovMX`, `Proton Mail`, `Amazon SES`). Missing MX records return `INVALID_DOMAIN` (`confidence: 15`).
4. **Stage 3 — Stage-Ordered Indian Founder Pattern Ranker (`generateFounderEmailCandidates`):** For Seed/Series A (`isEarlyStage !== false`), prioritizes `{first}@{domain}` ahead of `{first}.{last}@`, `{f}{last}@`, `{f}.{last}@`, and `{first}{l}@`; for later-stage companies, prioritizes `{first}.{last}@{domain}` first.
5. **Stage 4/5 — TCP Port 25 `RCPT TO` + Catch-All Probe (`probeSmtpRcptTo`, `800 ms` + `700 ms`):** Opens a raw `node:net` socket on Port `25` (`HELO signaldesk.local` -> `MAIL FROM:<probe@signaldesk.local>` -> `RCPT TO:<email>` -> `QUIT`, never sending `DATA`).
   - `250`/`251` accepted -> runs a dummy catch-all probe (`nonexistent-probe-${ts}@${domain}`, `700 ms`): non-catch-all returns **`SMTP_VERIFIED`** (`confidence: 95`, or `98` with GitHub commit), catch-all returns **`CATCH_ALL`** (`confidence: 78`).
   - `550` rejected -> **`INVALID`** (`confidence: 25`).
   - **Port 25 Cloud Block Honesty & `MX_VERIFIED_PATTERN` Fallback:** Consumer ISPs and cloud platforms (Vercel, AWS, Azure, GCP) firewall outbound TCP Port 25. Rather than fabricating false-positive verification badges, SignalDesk records the timeout/block honestly in `trace[]` and falls back to **`MX_VERIFIED_PATTERN`** (`confidence`: `90` for curated public emails, `86` for Google Workspace/Zoho Mail MX-verified domains, `80` for other valid MX hosts, `95` if GitHub commit verified), while caching `mxHost`, `isCatchAllDomain`, and `mxCheckedAt` on `Startup`.

### Per-1,000 Founder Cost Analysis & Production Scaling Tradeoffs

| Method / Vendor | Cost / 1,000 Founders | Technical Reality & Tradeoffs |
| :--- | :---: | :--- |
| **SignalDesk Local OSS Waterfall** (`email-verifier.ts`) | **$0.00 / 1,000** | Zero API fees; full GitHub commit patch, disposable filter, DNS MX, and pattern ranking everywhere; live `RCPT TO` where Port 25 is open; honest `MX_VERIFIED_PATTERN` fallback on Port-25-blocked clouds. |
| **Production Port-25 VPS Sidecar** *(Scaling Upgrade)* | **~$0.50 – $6.00 / 1,000** | Moving `probeSmtpRcptTo` onto a Port-25-open VPS (e.g., Hetzner CX22/CX23 `€3.79–4.51/mo`, Contabo `$5.28–6/mo`, or OCI Always Free with clean rDNS/PTR) upgrades `MX_VERIFIED_PATTERN` leads to live `RCPT TO` without commercial per-lead credits. |
| **Commercial Verification APIs** | **$3.90 – $12.90 / 1,000** | MillionVerifier (`$3.90/1k`), Reacher SaaS (`~$7.50/1k`), NeverBounce (`$8.00/1k`), ZeroBounce (`$8.00–$12.90/1k`), Hunter (`$11.00/1k`). |
| **Commercial Enrichment Waterfalls** | **$16.60 – $185+ / 1,000** | Prospeo (`$16.60–$39/1k`), Apollo (`~$49–$100/1k` equiv.), Clay (`$75–$185+/1k` across plan + enrichment credits). |

---

## 5. FActScore Grounded Outreach, Anti-Slop Linting & Cloud Safe-Send Isolation

### 5.1 Bounded `[ai.connection]` & Dual-Mode Synthesis (`src/lib/ai/draft-generator.ts`)

1. **85% Deterministic Human Scaffold + 1 Bounded AI Slot:** `EmailTemplate` compiles `{{vars}}` and `{{#if}}...{{else}}...{{/if}}` conditionals into a concise peer-engineer email, reserving AI strictly for a single `15–28` word `[ai.connection]` bridge sentence.
2. **Instant Mode vs. Live Ollama (`qwen2.5:3b-instruct`):** By default (`POST /api/drafts/generate`), drafts compile deterministically in `< 100 ms` (`3.85 ms` Rohith / `2.36 ms` Dheeraj avg) so `/app/inbox` opens immediately ready. Users can trigger live local Ollama (`qwen2.5:3b-instruct`, `format: "json"`, `temperature: 0.2`, `keep_alive: "15m"`, `45 s` timeout) on-demand or via `useOllama: true`, with **1 automatic audit-guided retry** (`PREVIOUS ATTEMPT FAILED AUDIT`) and fail-closed fallback to `buildDeterministicBridge`.
3. **Sliding Usage Quotas:** `checkUsageQuota` enforces `QUOTA_7_DAYS = 250` and `QUOTA_30_DAYS = 1000` via append-only `UsageLedger` rows.

### 5.2 FActScore Lite & Anti-Slop Linter (`auditConnectionSentence`)

Every generated `[ai.connection]` sentence must pass `auditConnectionSentence(sentence, groundingCorpus)` before entering `READY_FOR_REVIEW` (otherwise marked `REJECTED_HALLUCINATION`):
- **Length & Punctuation Discipline:** Strictly `11–36` words, **zero** exclamation marks (`!`), and **zero** em-dashes (`—`).
- **28-Phrase Anti-Slop Ban (`BANNED_PHRASES` / `SLOP_REGEX`):** Rejects `delve`, `delving`, `synergy`, `hope this email finds you`, `i hope all is well`, `passionate`, `world-class`, `game-changer`, `rockstar`, `ninja`, `tapestry`, `beacon`, `testament`, `unleash`, `supercharge`, `revolutionize`, `paradigm shift`, `cutting-edge`, `best-in-class`, `seamlessly`, `thrilled to`, `excited to`, `touching base`, `circling back`, `pick your brain`, `i loved your recent post`, and `leverage`, plus fabricated relationship phrases (`worked together`, `mutual friend`, `met you at`).
- **FActScore Lite Entity & Metric Whitelist:** `extractProperNounsAndMetrics` extracts all multi-word capitalized spans, acronyms, camelCase tech terms, currencies (`$`/`₹`), percentages, timings, and years, verifying every single token against `groundingCorpus` expanded with `CANONICAL_SEED` aliases (`slopScore = min(1, slopReasons * 0.25 + unverifiedEntities * 0.35)`).
- **Verified Adversarial Results (`BENCHMARK_REPORT.md`):** Rejected `"As a fellow Stanford University builder, I saw Keploy cut latency by 94% on Kubernetes clusters."` (`passed: false`, `unverifiedEntities: ["Stanford University"]`, `slopScore: 0.35`), rejected banned slop (`slopScore: 1.0`), and achieved **`100%` pass (`10/10`, `slopScore: 0`)** across both candidate resumes on live `qwen2.5:3b-instruct` (`9/10` neural + `1` fail-closed fallback).

### 5.3 Cloud Safe-Send Isolation, Highlight Stripping & RFC 2822 Cadence (`src/lib/mail/mailer.ts`, `src/app/api/mailpit/route.ts`, `src/worker/scheduler.ts`)

- **Review-to-Send Sanitization (`stripReviewHighlightSpans`):** Inside the Tiptap editor, `[ai.connection]` is wrapped in a Cobalt review span (`data-ai-connection="true"`). Before transport, `sendEmailSafe` strips all review highlight markup while preserving clean **`Aptos 12pt`** (`Aptos,Calibri,sans-serif`) HTML, injects RFC 8058 `List-Unsubscribe` / `List-Unsubscribe-Post` headers (`/api/unsubscribe/[token]`), and attaches the candidate PDF resume **only** on `INITIAL` (`followUpStep === 0`).
- **Two-Layer Safe-Send Isolation:** With `SAFE_SEND_MODE !== "false"` and `user.safeModeEnabled = true` by default:
  1. **Local Development (Mailpit):** Nodemailer delivers to `127.0.0.1:1025` SMTP with `X-Mapped-Safe-Mode: true` and `X-Mapped-Original-To`, inspectable in Mailpit (`:8025`) and mirrored in `/app/inbox`.
  2. **Cloud Deployment (`VERCEL === "1"` or local Mailpit offline):** `sendEmailSafe` never attempts unauthorized external delivery or errors on `127.0.0.1:1025`. Instead, it returns `channel: "safe-sandbox"` (`X-SignalDesk-Delivery: cloud-safe-sandbox`), and `/api/mailpit` renders a full PostgreSQL-backed Cloud Safe-Send Sandbox inside `/app/inbox` (`All Mail`, `Founder Replies`, `Sent`, `Compose`, `Reply`, `Forward`, attachment preview, and `Simulate Founder Reply`).
- **Async `FOR UPDATE SKIP LOCKED` Queue & Day 7/14/21 Threading:** `src/worker/scheduler.ts` claims `QUEUED_FOR_AI` and due `OUTBOX_SCHEDULED` jobs atomically (`FOR UPDATE SKIP LOCKED`), schedules sends inside **09:30–17:30 IST (Mon–Sat)** with **90–240 s randomized jitter**, chains Day 7/14/21 follow-ups using RFC 2822 `In-Reply-To` and `References` with **`0` attachments**, and automatically halts on `SuppressedEmail`, `isOptedOut`, `bounceCircuitPaused`, `isPastChat`, or `REPLIED` / `MEETING_BOOKED`.

---

## 6. Latency Optimization & Engineering Decisions

| Optimization Domain | Implementation in Codebase | Measured / Architectural Impact |
| :--- | :--- | :--- |
| **Vercel `sin1` & DB Co-location** | `vercel.json` pins `"regions": ["sin1"]` (Singapore) with `maxDuration: 30` on `/api/profile/resume` and `/api/startups/sync` | Co-locates Next.js serverless compute in Singapore adjacent to Neon PostgreSQL (`sin1`) and Indian users, avoiding cross-ocean `iad1` DB RTT spikes. |
| **Serverless Bundle & Dual-Path Embeddings** | `next.config.ts` `outputFileTracingExcludes` strips `.cache/**`, `onnxruntime-node`, `@huggingface/transformers`, and `*.wasm`; `embeddings.ts` uses `deterministicEmbed384` on `VERCEL === "1"` and `bge-small-en-v1.5` `q8` ONNX locally | Keeps serverless functions fast and lightweight on Vercel while preserving local neural embeddings (`137.04 ms` warm 3-facet) on developer hardware. |
| **Single-Transaction Batched DB Updates** | `src/lib/matcher.ts` (`computeMatchesForUser`) fetches 5 tables concurrently (`Promise.all`), then executes `updateMany` + `createMany({ skipDuplicates: true })` + one bulk `UPDATE "MatchResult" ... FROM (VALUES ...)` raw SQL statement inside a single `prisma.$transaction` | Eliminates N+1 per-founder `UPDATE` round-trips, keeping 64-founder bilateral ranking under `875 ms` (`874.64 ms` Rohith / `776.62 ms` Dheeraj) and `1,050`-row `/app/people` reads at `390.12 ms` warm. |
| **Lean Session Hydration & Health Cache** | `src/lib/auth.ts` `SESSION_PROFILE_OMIT` omits the 4 × 384-d float vectors (`1,536` floats) from `getSessionUser`; `/api/health` caches probe state for `15 s` | Prevents megabyte-scale vector serialization on authenticated route transitions and API handlers. |
| **Instant Mode + SSE Streaming** | `/api/drafts/generate` drains `FOR UPDATE SKIP LOCKED` deterministically in `< 100 ms` by default; `/api/drafts/stream` polls queue progress at `600 ms` SSE intervals | Eliminates multi-minute cold waits (`30–35 s` per draft on CPU Ollama), letting candidates inspect drafts immediately and enhance selectively. |
| **O(1) GPU-Composited UI & Virtualized Directory** | `CardDeal.tsx` (`translate3d`, `rotateX/Y/Z`, `will-change-transform`, `IntersectionObserver` sleep/wake gating), `SpinRingStats.tsx` (`preserve-3d`), `EnvelopeFooter.tsx` (`240–300 ms` `cubic-bezier(0.23,1,0.32,1)`, `grid-template-rows`), `globals.css` (`prefers-reduced-motion`), and `@tanstack/react-virtual` in `PeopleDirectoryClient.tsx` | Guarantees 60 FPS scroll/table rendering across `1,050+` founder rows with zero layout-thrashing animations and full accessibility support. |
