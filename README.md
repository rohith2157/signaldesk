# SignalDesk — High-Intent Indian Startup Discovery & Grounded Outreach

**An open-source, zero-paid-API startup discovery & grounded cold-emailing platform inspired by [`mpped.com`](https://mpped.com) and built from first principles for Indian Startups & Founders.**

SignalDesk turns a candidate's PDF resume into a ranked list of reachable **Indian Seed & Series A founders**, discovers and verifies founder emails at **$0.00 / 1,000 founders**, surfaces **rare shared human ties** (universities, past startups, niche engineering stacks, hackathons), and provides an **Instant Mode + Async Ollama** grounded drafting queue alongside a **real-time Gmail-style Mailpit-synced Inbox** (`All Mail`, `Founder Replies`, `Sent`, `Compose`, `Reply`, `Forward`, RFC 2822 Day-7 follow-ups, and attachment downloads).

- **Live Deployment:** [`signaldesk-brown.vercel.app`](https://signaldesk-brown.vercel.app) (`sin1` Singapore edge + Neon PostgreSQL)
- **One-Command Local Setup:** [`setup/`](./setup/SETUP_GUIDE.md) (`setup/setup.ps1` on Windows · `setup/setup.sh` on macOS/Linux)
- **Architecture & Evaluation Bundle:** [`submission/`](./submission/README.md) · [`BENCHMARK_REPORT.md`](./BENCHMARK_REPORT.md)

---

## Repository Structure

```text
signaldesk/
├── setup/                        # Automated local setup scripts (setup.ps1, setup.sh) + SETUP_GUIDE.md
├── prisma/                       # PostgreSQL 18.1 schema (pg_trgm, unaccent, citext) + SQL migrations
├── scripts/
│   ├── seed-india.ts             # Seeds 50 real Indian startups, 64 founders, 80 canonical entities
│   ├── benchmark-resumes.ts      # 4-run two-resume + stranger-control & Mailpit audit suite
│   └── edge-audit.ts             # 32-assertion edge & guardrail verification suite
├── src/
│   ├── app/                      # Next.js 15 App Router pages + 22+ typed API routes
│   │   ├── app/                  # Workspace: profiler, people, inbox, pipeline, meetings, analytics, settings
│   │   └── api/                  # auth, profile/resume, matches, drafts, email-verify, mailpit, meetings, discover
│   ├── components/
│   │   ├── landing/              # CloudSky, LandingNavbar, GooeyNav, CardDeal, SpinRingStats, ArcLeadList, EnvelopeFooter, LandingQuickCommand
│   │   └── ...                   # LiveMailboxPane, InboxWorkspaceClient, PeopleDirectoryClient, LeadDrawer
│   ├── lib/                      # embeddings (bge-small ONNX), matcher, email-verifier, mailer, ai/
│   └── worker/                   # FOR UPDATE SKIP LOCKED background queue + IST jittered scheduler
├── submission/                   # Proofr assignment answers, methodology docs & Google Docs HTML export
├── research/                     # alphaXiv papers, OSS comparisons, MNC infra & India sourcing notes
├── planning/                     # Architecture specs, 10-section designs, Proofr methodology & diagrams
├── BENCHMARK_REPORT.md           # Observed multi-run verification report
├── vercel.json                   # Vercel sin1 Singapore deployment + daily live discovery cron
└── docker-compose.yml            # Local PostgreSQL 18 + Mailpit SMTP/Web sandbox
```

---

## Why SignalDesk? (Adapting `mpped.com` to India)

`mpped.com` was built for US Investment Banking recruiting, where MDs ignore cold emails and Analysts/Associates reply. Adapting it to the **Indian startup ecosystem** required four domain-specific engineering shifts:

1. **Seed & Series A Founder Targeting (`1–60` employees):** In India, Seed and Series A founders read `first@startup.in` directly on their phones with zero ATS gatekeeping. Growth/Decacorn executives (`1,000+` employees) are collapsed behind a **"Hide Senior Execs"** toggle by default.
2. **Indian Entity Canonicalization:** Indian resumes and founder bios contain high-variance aliases (`IITB` / `IIT Bombay` / `Powai`, `BLR` / `Bangalore` / `Bengaluru`, `Gurgaon` / `Gurugram`, `Dreamplug` / `CRED`, `Bundl` / `Swiggy`). A deterministic `canonical_entities` layer (`pg_trgm` GIN-indexed) normalizes entities at ingestion while excluding generic skills (`Python`, `React`, `SQL`, `AWS`) from surfacing as icebreakers.
3. **Bilateral Rarity-Weighted + 3-Facet Dense Retrieval:** Combines **IDF rarity-weighted canonical ties** (`CATEGORY_WEIGHTS * ln(1 + N / (1 + df))`) with **3-facet 384-d `Xenova/bge-small-en-v1.5` cosine similarity** (`0.5 * technical + 0.3 * domain + 0.2 * personal`) and **hiring intent signals** (`isHiringSignal`, `seniorityTier === 1`, `emailConfidence >= 90`).
4. **Zero-Hallucination `[ai.connection]` & Safe-Send:** Restricts AI to **one verifiable, 15–28 word peer-engineer bridge sentence** audited against a `FActScore`-style proper-noun whitelist and an `Anti-Slop` regex linter (zero `!`, zero em-dashes `—`, zero LLM clichés), with deterministic fallback and **Mailpit Safe-Send** (`127.0.0.1:1025`) enabled by default.

---

## Zero-Paid-API Open-Source Stack

Every component runs locally on permissive open-source licenses (**MIT / Apache-2.0 / CC0-1.0**) with **zero paid API keys**:

| Subsystem | Open-Source Tool / Model | Role in SignalDesk |
| :--- | :--- | :--- |
| **Web Framework & API** | **Next.js 15** (App Router, TypeScript, Tailwind CSS v4) | Landing, `/app/profiler`, `/app/people`, `/app/inbox`, `/app/pipeline`, `/app/meetings`, `/app/analytics`, `/app/settings`, and typed `/api/*` routes |
| **Database & Search** | **PostgreSQL 18.1** + **Prisma ORM** + `pg_trgm` / `unaccent` / `citext` | 11+ relational models, GIN trigram entity resolution, `Float[]` 384-d vector storage |
| **PDF Resume Parsing** | **`unpdf`** (`runtime = 'nodejs'`) | Pure Node ESM PDF text extraction + OWASP LLM02 PII scrubber (redacts mobile/PAN/Aadhaar before LLM calls) |
| **Local Dense Embeddings** | **`@huggingface/transformers`** (`Xenova/bge-small-en-v1.5`, `q8`) | 384-d local ONNX embeddings across 3 facets (technical, domain, personal) with zero external API calls |
| **Local LLM + Instant Mode** | **Ollama `qwen2.5:3b-instruct`** (`format: "json"`, `temp: 0–0.2`) + deterministic instant fallback | Instant Mode (`<1.7s` resume parse, `<120ms` draft queue) + on-demand **Enhance with AI** button inside Inbox |
| **60 FPS Founder Table** | **`@tanstack/react-table`** + **`@tanstack/react-virtual`** | Virtualized ranked founder directory (`display: flex` + `translateY`) with instant filtering & profile drawer |
| **Async Draft & Outbox Worker** | **PostgreSQL `FOR UPDATE SKIP LOCKED`** (`src/worker/scheduler.ts`) | Concurrency-safe background worker claiming `QUEUED_FOR_AI` jobs, streaming SSE progress to `/app/inbox`, and dispatching IST-jittered outbox + Day 7/14/21 threaded follow-ups |
| **Gmail-Style Live Safe Sandbox** | **Mailpit** (`127.0.0.1:1025` SMTP / `127.0.0.1:8025` Web UI) + `nodemailer` | Captures all test sends locally and syncs **All Mail / Sent / Founder Replies** in real time every 3s directly inside `/app/inbox` (`Compose`, `Reply`, `Forward`, attachment download, and `Simulate Founder Reply`) |

---

## Email-Finding & `$0.00 / 1,000 Founders` Verification

SignalDesk replaces commercial enrichment/verification APIs ($3.90–$185+/1,000 founders) with a **5-stage local waterfall** (`src/lib/email-verifier.ts`):

1. **Stage 0 — Public GitHub Commit Patch & Team Pages:** Checks 2-step GitHub `PushEvent` -> `payload.head` -> `/repos/{owner}/{repo}/commits/{head}.patch` (filtering `noreply` addresses) and public founder profiles first.
2. **Stage 1 — Local Hygiene (`<1 ms`):** Validates RFC 5322 syntax and rejects burner domains via `disposable-email-domains` (`CC0-1.0`).
3. **Stage 2 — DNS MX Lookup (Port 53):** Resolves MX records via `node:dns/promises` (`resolveMx`) sorted by lowest priority.
4. **Stage 3 — Indian Founder Pattern Generation:** Generates stage-ordered founder permutations against `Startup.domain` (`{first}@{domain}`, `{first}.{last}@{domain}`, `{f}{last}@{domain}`, `{first}{l}@{domain}`).
5. **Stage 4/5 — TCP Port 25 Probe with Honest Fallback:** Attempts a `1,500ms` TCP `:25` `EHLO` / `MAIL FROM` / `RCPT TO` probe (never `DATA`), caching catch-all domains. On consumer ISPs or cloud VMs where outbound Port 25 is firewalled, it degrades honestly to `MX_VERIFIED_PATTERN` instead of faking green checkmarks.

**Cost per 1,000 Founders:** **$0.00** locally (vs. $3.90–$12.90 for MillionVerifier/ZeroBounce/Hunter and $49–$185+ for Apollo/Clay).

---

## Quickstart Setup

### Option A — Automated One-Command Setup (Recommended)

See [`setup/SETUP_GUIDE.md`](./setup/SETUP_GUIDE.md) for full details and troubleshooting.

**Windows (PowerShell):**
```powershell
powershell -ExecutionPolicy Bypass -File .\setup\setup.ps1
```

**macOS / Linux (Bash):**
```bash
chmod +x ./setup/setup.sh && ./setup/setup.sh
```

The script verifies Node.js/pnpm, generates `.env` with a fresh `SESSION_SECRET`, runs `pnpm install`, starts Docker services (`PostgreSQL 18` + `Mailpit`) if local ports aren't already listening, runs `pnpm run db:setup`, and executes `pnpm run typecheck` + `edge-audit`.

### Option B — Manual Step-by-Step Setup

#### Prerequisites
- **Node.js** `>= 20` (`22+` recommended) & **pnpm** `>= 9`
- **PostgreSQL 18.1** (local installation or Docker)
- **Docker** (optional, for running PostgreSQL + Mailpit via `docker-compose.yml`) or local `mailpit.exe`
- **Ollama** (optional, for local `qwen2.5:3b-instruct` synthesis; app works 100% in deterministic mode without it)

#### 1. Install Dependencies & Configure Environment
```powershell
pnpm install
Copy-Item .env.example .env
# Update DATABASE_URL in .env if your local PostgreSQL credentials differ
```

### 2. Start PostgreSQL 18 & Mailpit
Using Docker Compose:
```powershell
docker compose up -d
```
*(Or start your local PostgreSQL 18 service on port `5432`, ensure database `mapped_india` exists, and run `mailpit` on SMTP `127.0.0.1:1025` / Web UI `127.0.0.1:8025`.)*

### 3. Optional: Pull Local Ollama Model
```powershell
ollama pull qwen2.5:3b-instruct
```

### 4. Push Schema & Seed Indian Startup Corpus
```powershell
pnpm run db:setup
```
This runs `prisma db push` (enabling `pg_trgm`, `unaccent`, `citext`, and `canonical_entities`) and executes `scripts/seed-india.ts` to populate curated Indian startups & founders, live `yc-oss/api` India companies, HN Algolia signals, default email templates, and the Demo Evaluator user.

### 5. Run Web App + Async Worker
```powershell
pnpm run dev
```
- **App:** `http://localhost:3000` (use **Continue as Demo Evaluator** on `/login` or register a new account)
- **Mailpit Web Inbox:** `http://127.0.0.1:8025`

---

## Verified 4-Run Benchmark Results (Real Indian Startup Corpus + Live Ollama)

All 4 benchmark runs (plus a 3rd "Stranger Resume" FinTech control test), `npx tsc --noEmit` (exit `0`), `pnpm build` (exit `0`), and Mailpit Safe-Send / Day-7 RFC 2822 threading verification passed using **100% real Indian startups and founders** (zero synthetic project-cloned entities) and **live `qwen2.5:3b-instruct` local neural inference**. See [`BENCHMARK_REPORT.md`](./BENCHMARK_REPORT.md) for the complete log.

### Seeded Corpus & Runtime Telemetry
- **PostgreSQL 18.1 (`mapped_india`):** `50` real Indian startups (`34` curated bilateral + `16` live `yc-oss/api`), `64` real founders, `80` canonical entities, `6` email templates.
- **Embeddings (`Xenova/bge-small-en-v1.5`, `q8`, 384-d ONNX):** `1729.71 ms` cold warmup, `137.04 ms` warm 3-facet embedding.

### Run 1 — Cold Deterministic Baseline (`OLLAMA_DISABLED=true`)

| Metric | Maheshwaram Rohith (`106,967 B` PDF) | Kandoji Dheeraj (`35,250 B` PDF) |
| :--- | ---: | ---: |
| **PDF Parse (`unpdf`)** | `211.84 ms` (`4,764` chars) | `54.44 ms` (`4,252` chars) |
| **Fact & Entity Extraction** | `43.65 ms` (`20` entities) | `6.76 ms` (`19` entities) |
| **3-Facet `bge-small-en-v1.5` Embed** | `561.03 ms` | `643.31 ms` |
| **Bilateral Ranking (`64` founders)** | `874.64 ms` | `776.62 ms` |
| **Top-3 Matched Founders** | #1 **Rukmangada Kandyala** (`Testsigma`, `0.8471`, 8 ties), #2 **Chaitanya Chokkareddy** (`Ozonetel`, `0.8058`, 7 ties), #3 **Pratheep Velicherla** (`Testsigma`, `0.7985`, 5 ties) | #1 **Chaitanya Chokkareddy** (`Ozonetel`, `0.7836`, 5 ties), #2 **Karan Vaidya** (`Composio`, `0.7767`, 5 ties), #3 **Rukmangada Kandyala** (`Testsigma`, `0.7639`, 5 ties) |
| **Top-5 Draft Avg (`DETERMINISTIC_FALLBACK`)** | `3.85 ms` | `2.36 ms` |
| **FActScore & Anti-Slop Pass (`slopScore === 0`)** | **100% (5/5)** | **100% (5/5)** |

- **3rd Stranger Control Resume (Aarav Mehta — IIT Bombay / Mumbai / UPI & FinTech / Go & Rust):** Top-3 ranked #1 **Sahil Kini** (`Setu`, FinTech, `0.7787`), #2 **Kaivalya Vohra** (`Zepto`, Mumbai Consumer, `0.7608`), #3 **Sheetal Lalwani** (`Juspay`, FinTech, `0.7497`) — confirming domain/city ranking shifts dynamically without hardcoding.

### Run 2 — Live Ollama (`qwen2.5:3b-instruct`) & Zero-Hallucination Audit
- **Live Local LLM Generation:** `http://127.0.0.1:11434/api/tags` returned HTTP `200` with `qwen2.5:3b-instruct` (`2.1 GB`, Q4_K_M GGUF loaded).
  - **Rohith:** `5/5` Top-5 drafts generated via live `qwen2.5:3b-instruct` (`avg 30,157.81 ms` CPU), `0` fallbacks, **100% FActScore & Anti-Slop**.
  - **Dheeraj:** `4/5` Top-5 drafts generated via live `qwen2.5:3b-instruct` (`avg 34,636.48 ms` CPU, `1` fallback after a safety retry), **100% FActScore & Anti-Slop**.
  - **PDF Extractor:** `45s` CPU timeout triggered fail-closed `DETERMINISTIC_FALLBACK` cleanly (`45,037.52 ms` Rohith / `45,032.17 ms` Dheeraj).
- **Adversarial Audit:** Rejected hallucinated `Stanford University` (`slopScore: 0.35`, `passed: false`), rejected banned slop (`slopScore: 1`, `passed: false`), and redacted PII (`[REDACTED_PHONE]`, `[REDACTED_PAN]`, `[REDACTED_AADHAAR]`).

### Run 3 — Scale & Concurrency Stress Test
- **`FOR UPDATE SKIP LOCKED` Worker:** `20/20` queued drafts (`10` Rohith + `10` Dheeraj) claimed and completed by `4` parallel workers (`6/5/5/4` split) in **`662.56 ms`** (`30.19 drafts/sec`, **`0` duplicate claims**).
- **1,050+ Scale Query (`/app/people`):** `1,050` ranked `MatchResult` rows returned in **`422.35 ms` cold / `390.12 ms` warm**.

### Run 4 — Live Server + Mailpit Safe-Send & Day-7 Threading
- **Mailpit Safe-Send & RFC 2822 Threading (`5` verified messages):** Verified `X-Mapped-Safe-Mode: ["true"]`, `X-Mapped-Original-To`, `Aptos 12pt` HTML, stripped review highlight spans, real PDF attachment on initial sends (`<99385c41-b493-448b-9c3d-f0a0c8efab07@signaldesk.in>`, `<38aa3bfe-5c5a-4cb2-8fc2-f780c2efa04a@mapped.in>`, `<c311a637-0ab1-45e8-b150-3d73c632885e@mapped.in>`), and Day-7 `In-Reply-To` / `References` follow-ups (`<f2e81f28-deab-4f0e-82db-70bed9377eba@mapped.in>`, `<5a7e14cb-f4d3-4d52-9286-421732474699@mapped.in>`) with **`0` attachments**.
