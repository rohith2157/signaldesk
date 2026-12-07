# Mapped India — Master Engineering & Execution Blueprint

> **Mission:** Build a faithful, production-grade replica of [`mpped.com`](file:///C:/Task_Intern/mapped/research/04-mpped-rea-and-india-data/mpped-complete-rea-audit.md) adapted for **Indian Startups & Founders** for the **Proofr Founding Full-Stack Tech Internship** (Submission Deadline: **December 7, 2026 at 6:00 PM IST**).  
> **Non-Negotiable Constraints:** **100% Open-Source / Free (`$0.00` marginal cost)** • **Zero Paid API Keys** • **Local PostgreSQL 18.1 + Prisma ORM** • **Next.js 15 App Router** • **Local Ollama + Transformers.js** • **Mailpit Safe SMTP Sandbox**.

---

## 1. Executive Architecture Summary

| Layer | Technology & Verified License | Role & Grounded Basis |
| :--- | :--- | :--- |
| **Web & UI Framework** | `next@15`, React 19, `tailwindcss` (MIT), `lucide-react` (ISC), `@tiptap/starter-kit` (MIT core), `@dnd-kit/core` (MIT) | Reproduces all 10 `/app/*` routes + Landing V2 (`#0032ff` Cobalt, `EB Garamond`, `Switzer`, `Aptos 12pt`) recovered from `mpped.com` REA. |
| **Database & Search** | Local **PostgreSQL 18.1** (`localhost:5432`) + **Prisma ORM** (Apache-2.0) + native `pg_trgm`, `unaccent`, `citext` | Zero Windows extension friction (`pgvector` absent in Windows PG 18.1 installer; exact V8 `Float[]` cosine runs `<2 ms` for 1,000+ founders alongside SQL GIN/`pg_trgm`). |
| **PDF Resume Parser** | `unjs/unpdf` (MIT; fallback `mehmet-kozan/pdf-parse` MIT) + `qwen2.5:7b-instruct` (`format` JSON schema) | Runs in Node.js 24 (`runtime = 'nodejs'`) with OWASP LLM02 PII scrubbing & regex/alias dictionary fallback when offline. |
| **Matching & Ranking** | `Xenova/bge-small-en-v1.5` (`@huggingface/transformers`, MIT, 384-d, ~62.17 MTEB) + `fuse.js` (Apache-2.0) + RRF ($k=60$) + IDF Rarity | Grounded in `2309.07597` (BGE), `2004.12832` (ColBERT MaxSim), `2401.16349` / `2502.12361` / `2605.09760` (ConFit v1–v3), `2603.17386` (PJB), Cormack (2009), Robertson & Zaragoza (2009). |
| **Grounded Drafting** | Local **Ollama** (`qwen2.5:7b-instruct` primary / `qwen3.5:4b` laptop / `llama3.2:3b` verifier) + 4-layer audit | Grounded in `2305.14251` (FActScore), `2404.10774` (MiniCheck), `2309.11495` (CoVe), `2501.03200` (FACTS Grounding), `2304.11406` (LaMP), `2407.11016` (LongLaMP), `2602.17340` (PersonaMail), `2606.12073` (Anti-Slop). |
| **Email Finding & Mail** | Node `node:dns` + `node:net` (MIT `AfterShip/email-verifier` pipeline) + `disposable-email-domains` (CC0-1.0) + `nodemailer` (MIT-0) + **Mailpit** (MIT) | `$0.00 / 1,000 founders` vs `$3.90–$185+/1k` commercial SaaS; honest `CATCH_ALL` & `MX_VALID_SMTP_BLOCKED` states; Mailpit `:1025/:8025` default safe sink; Day 7/14/21 follow-ups. |
| **Indian Startup Data** | **12-Platform Legal Engine** (YC `yc-oss/api`, Peak XV Surge, Accel Atoms, Antler India, YourStory/Tech30 RSS, Inc42 RSS, Wellfound import, Product Hunt RSS, GitHub India OSS, HN Algolia API, DPIIT OGD/Dataful + Tracxn public, Peerlist/Cutshort/Instahyre) | Prioritizes **Seed & Series A** founders (`15–25%` reply rate vs `<2%` decacorns); 4-stage deduplication + canonical normalization across Indian colleges, cities, and startup mafias; `robots.txt` + DPDP Sec 3(c)(ii) compliant. |

Visual overview: [`01-system-architecture.png`](file:///C:/Task_Intern/mapped/planning/05-visuals-and-assets/01-system-architecture.png) | [`02-matching-and-grounding-pipeline.png`](file:///C:/Task_Intern/mapped/planning/05-visuals-and-assets/02-matching-and-grounding-pipeline.png) | [`03-email-finding-waterfall.png`](file:///C:/Task_Intern/mapped/planning/05-visuals-and-assets/03-email-finding-waterfall.png) | [`04-mapped-ui-blueprint.png`](file:///C:/Task_Intern/mapped/planning/05-visuals-and-assets/04-mapped-ui-blueprint.png) | [`05-12-platform-login-resume-flow.png`](file:///C:/Task_Intern/mapped/planning/05-visuals-and-assets/05-12-platform-login-resume-flow.png)

---

## 2. Execution Timeline Before Dec 7, 2026 — 6:00 PM IST

Starting **Saturday, Dec 5, 2026 (23:45 IST)** through **Monday, Dec 7, 2026 (18:00 IST)** (~42 hours total, structured for high-velocity solo/swarm execution with a 4-hour verification & recording buffer):

| Phase | IST Time Window | Concrete Deliverables | Verification Gate |
| :--- | :--- | :--- | :--- |
| **Phase 0: Research & Blueprint** | Dec 5, 23:30 – Dec 6, 00:30 | Complete 4-track research (`research/01..04`), architecture, Prisma schema, API contracts, 9 section specs, Proofr Methodology, and 4 architecture/UI PNGs. | `VERIFICATION_REPORT.md` passes 100% file & citation audit. |
| **Phase 1: Repo, DB & Seed** | Dec 6, 08:00 – 11:30 | Scaffold Next.js 15 app, `docker-compose.yml` (Mailpit `:1025/:8025`), local PostgreSQL 18.1 DB + `pg_trgm`/`unaccent`/`citext`, `prisma migrate dev`, seed **66+ Indian startups & founders** + default `EmailTemplate`s, warmup `bge-small-en-v1.5` & `qwen2.5:7b-instruct`. | `GET /api/health` returns `200 OK`; `psql` confirms 66+ `Startup` rows & 384-d embeddings. |
| **Phase 2: Profiler & Matching** | Dec 6, 11:30 – 16:00 | Build `/app/profiler` (3-step flow, `unpdf`, PII scrubber, Ollama JSON + regex fallback, `What Mapped read` live rail, `ProfilePreparingCube`), Indian entity normalizer, and two-stage hybrid ranker (`RRF k=60` + IDF rarity + routine-skill filter) powering `/app/people`. | Upload real PDF resume -> normalized tags + ranked Indian founders in `< 200 ms` with diagnostic match badges. |
| **Phase 3: Email Finder & Grounded Inbox** | Dec 6, 16:00 – 21:00 | Build 5-stage zero-cost email verification waterfall (`dns.resolveMx` + catch-all + `RCPT TO`), 4-layer `[ai.connection]` drafter (`qwen2.5:7b-instruct` + `FActScore`/`CoVe` audit + Anti-Slop linter + deterministic fallback), split-pane `/app/inbox` (`Aptos 12pt`), `/app/settings/email-template`, and Mailpit delivery. | Golden 20-case eval suite passes **0% hallucinated entities** & **0% slop hits**; test email appears in `localhost:8025`. |
| **Phase 4: Pipeline, Meetings, Analytics & Polish** | Dec 7, 08:30 – 13:30 | Build `/app/pipeline` (`@dnd-kit` Kanban + Day 7/14/21 follow-ups), `/app/meetings` (unified detail + thank-you draft), `/app/analytics` (daily heatmap + funnel), `/app/settings` (`Add past chats` CSV import + Safe Mode toggle), and Landing V2 (`/`) with `#0032ff` Cobalt / `EB Garamond` / `Switzer`. | Playwright / browser QA pass across all 10 `/app/*` routes; zero console errors; responsive desktop & mobile. |
| **Phase 5: Proofr Submission & Loom** | Dec 7, 13:30 – 17:30 | Finalize Proofr Google Doc methodology writeup from `planning/04-proofr-methodology/`, record crisp 3-minute end-to-end demo video (PDF -> Match -> Grounded Draft -> Mailpit -> Kanban), push clean Git repo & README, submit before **18:00 IST** (30-min safety margin). | Clean `git status`, fresh clone boot test passes, Loom + Doc + Repo submitted < 17:30 IST. |

---

## 3. Master File Map (`C:\Task_Intern\mapped\`)

### A. Planning Blueprints (`planning/`)
- **Root Index:** [planning/README.md](file:///C:/Task_Intern/mapped/planning/README.md) *(this document)*
- **01 — System Architecture, Database & APIs:**
  - [system-architecture.md](file:///C:/Task_Intern/mapped/planning/01-architecture/system-architecture.md) — Stack topology, Windows PostgreSQL 18 compatibility, OWASP LLM 2025 defenses, module boundaries.
  - [database-prisma-schema.md](file:///C:/Task_Intern/mapped/planning/01-architecture/database-prisma-schema.md) — Complete Prisma schema (`UserProfile`, `Startup`, `Founder`, `MatchResult`, `EmailDraft`, `EmailTemplate`, `OutreachEvent`, `Meeting`, `PastChatEntry`) + PostgreSQL 18 GIN/`pg_trgm` SQL indexes.
  - [api-contracts.md](file:///C:/Task_Intern/mapped/planning/01-architecture/api-contracts.md) — Typed REST Route Handlers (`/api/*`) + Server Actions covering all 10 `/app/*` routes.
- **02 — Models, Setup & End-to-End Workflows:**
  - [model-selection-matrix.md](file:///C:/Task_Intern/mapped/planning/02-models-and-workflows/model-selection-matrix.md) — `qwen2.5:7b-instruct`, `qwen3.5:4b/9b`, `llama3.2:3b`, `Xenova/bge-small-en-v1.5`, `nomic-embed-text`, RAM/latency, offline fallbacks.
  - [clone-and-setup-guide.md](file:///C:/Task_Intern/mapped/planning/02-models-and-workflows/clone-and-setup-guide.md) — Verified `pnpm` install commands, GitHub repos to clone, Docker Compose (Mailpit), `.env` zero-key template, PostgreSQL 18 + Ollama setup.
  - [end-to-end-workflows.md](file:///C:/Task_Intern/mapped/planning/02-models-and-workflows/end-to-end-workflows.md) — Step-by-step data flow from 3-step PDF upload -> matching -> `[ai.connection]` grounding -> safe Mailpit send -> Day 7/14/21 follow-ups.
  - [multi-platform-ingestion-and-login-flow.md](file:///C:/Task_Intern/mapped/planning/02-models-and-workflows/multi-platform-ingestion-and-login-flow.md) — 12-platform legal ingestion matrix (`yc-oss/api`, Surge, Atoms, Antler, YourStory/Inc42 RSS, PH, GitHub OSS, HN Algolia, DPIIT, Peerlist), 4-stage deduplication, and Auth.js v5 Login -> Demo Guest -> `/app/profiler` -> Weighted Pool Ranking flow.
- **03 — Feature Section Specs (`planning/03-sections/`):**
  - `01-landing-and-auth/` through `09-beyond-mapped-brownie-points/` (each with `SPEC.md` + `MODELS_AND_TOOLS.md`).
- **04 — Proofr Methodology Rubric (`planning/04-proofr-methodology/`):**
  - `METHODOLOGY_MASTER.md` + `01-approach.md` through `09-beyond-the-product.md` under Proofr's exact 9 headings.
- **05 — Visual Architecture & UI Assets (`planning/05-visuals-and-assets/`):**
  - [ASSETS_INDEX.md](file:///C:/Task_Intern/mapped/planning/05-visuals-and-assets/ASSETS_INDEX.md) + 5 high-resolution PNG/SVG blueprints (`01-system-architecture.png`, `02-matching-and-grounding-pipeline.png`, `03-email-finding-waterfall.png`, `04-mapped-ui-blueprint.png`, `05-12-platform-login-resume-flow.png`).

### B. Grounded Research Corpus (`research/`)
- **01 — alphaXiv / arXiv Papers:** [README.md](file:///C:/Task_Intern/mapped/research/01-alphaxiv-papers/README.md) ([matching-and-retrieval-papers.md](file:///C:/Task_Intern/mapped/research/01-alphaxiv-papers/matching-and-retrieval-papers.md), [grounded-nlg-anti-hallucination.md](file:///C:/Task_Intern/mapped/research/01-alphaxiv-papers/grounded-nlg-anti-hallucination.md), [cold-outreach-personalization-benchmarks.md](file:///C:/Task_Intern/mapped/research/01-alphaxiv-papers/cold-outreach-personalization-benchmarks.md))
- **02 — GitHub OSS & Models:** [README.md](file:///C:/Task_Intern/mapped/research/02-github-opensource/README.md) ([repos-to-clone-and-reuse.md](file:///C:/Task_Intern/mapped/research/02-github-opensource/repos-to-clone-and-reuse.md), [open-source-models-comparison.md](file:///C:/Task_Intern/mapped/research/02-github-opensource/open-source-models-comparison.md), [email-verification-oss.md](file:///C:/Task_Intern/mapped/research/02-github-opensource/email-verification-oss.md))
- **03 — MNC & Enterprise Patterns:** [README.md](file:///C:/Task_Intern/mapped/research/03-mnc-enterprise-patterns/README.md) ([email-deliverability-and-smtp-infra.md](file:///C:/Task_Intern/mapped/research/03-mnc-enterprise-patterns/email-deliverability-and-smtp-infra.md), [ranking-entity-resolution-at-scale.md](file:///C:/Task_Intern/mapped/research/03-mnc-enterprise-patterns/ranking-entity-resolution-at-scale.md), [ai-guardrails-and-evals.md](file:///C:/Task_Intern/mapped/research/03-mnc-enterprise-patterns/ai-guardrails-and-evals.md))
- **04 — `mpped.com` REA & Indian Startups:** [README.md](file:///C:/Task_Intern/mapped/research/04-mpped-rea-and-india-data/README.md) ([mpped-complete-rea-audit.md](file:///C:/Task_Intern/mapped/research/04-mpped-rea-and-india-data/mpped-complete-rea-audit.md), [indian-startup-data-sources.md](file:///C:/Task_Intern/mapped/research/04-mpped-rea-and-india-data/indian-startup-data-sources.md), [founder-persona-taxonomy.md](file:///C:/Task_Intern/mapped/research/04-mpped-rea-and-india-data/founder-persona-taxonomy.md))
- **05 — 12-Platform Sourcing & Login-to-Resume Flow:** [README.md](file:///C:/Task_Intern/mapped/research/05-10-plus-platforms-sourcing/README.md) ([platforms-1-to-6-accelerators-and-media.md](file:///C:/Task_Intern/mapped/research/05-10-plus-platforms-sourcing/platforms-1-to-6-accelerators-and-media.md), [platforms-7-to-12-oss-jobs-and-communities.md](file:///C:/Task_Intern/mapped/research/05-10-plus-platforms-sourcing/platforms-7-to-12-oss-jobs-and-communities.md), [login-to-resume-dynamic-matching.md](file:///C:/Task_Intern/mapped/research/05-10-plus-platforms-sourcing/login-to-resume-dynamic-matching.md))
- **Verification Audit:** `research/VERIFICATION_REPORT.md` (maintained by `visual-verifier`).

---

## 4. Target Application Codebase Layout (`mapped-india/`)

```text
mapped-india/
├── docker-compose.yml               # axllent/mailpit (:1025 SMTP, :8025 Web UI/API)
├── next.config.mjs                  # serverExternalPackages: [@huggingface/transformers, onnxruntime-node, sharp, unpdf]
├── prisma/
│   ├── schema.prisma                # PostgreSQL 18 + pg_trgm, unaccent, citext
│   ├── migrations/0001_init/        # Includes raw GIN/trigram indexes
│   └── seed.ts                      # 66+ Indian startups/founders + default mpped templates
├── scripts/
│   ├── ingest/                      # 12-platform adapters (yc-india, indian-media-rss, github-india-oss, hn-algolia, product-hunt-rss, dpiit-ogd)
│   ├── warmup-embeddings.ts         # Pre-cache Xenova/bge-small-en-v1.5 ONNX weights
│   └── eval-grounding.ts            # 20-case zero-hallucination & anti-slop eval suite
└── src/
    ├── middleware.ts                # Auth.js v5 session check + !onboardingCompleted -> /app/profiler gate
    ├── app/
    │   ├── (marketing)/             # Landing V2 (/), /pricing, /blog, /faq
    │   ├── (auth)/                  # /login (scrypt + OAuth + Demo Guest), /register, /forgot-password
    │   ├── app/
    │   │   ├── analytics/page.tsx   # Activity heatmap + Leads->Sent->Replied funnel
    │   │   ├── profiler/page.tsx    # 3-step setup + "What Mapped read" + ProfilePreparingCube
    │   │   ├── people/page.tsx      # Ranked Indian founders + multi-platform source badges + Top N uncontacted
    │   │   ├── inbox/page.tsx       # Split-pane Aptos 12pt composer + Experience/Education sidebar
    │   │   ├── pipeline/page.tsx    # @dnd-kit Kanban + Day 7/14/21 follow-up status
    │   │   ├── meetings/page.tsx    # Unified meeting detail + notes + thank-you draft
    │   │   └── settings/            # General, Add past chats, #outreach, email-template, plan
    │   └── api/                     # auth/[...nextauth], auth/demo-session, auth/register, health, profile/resume, startups/sync, startups/import, matches, email-finder, drafts, outreach, meetings, analytics, unsubscribe
    ├── actions/                     # Zod-validated Server Actions (pipeline, drafts, settings)
    └── lib/
        ├── pdf/                     # unpdf + PII scrubber + regex fallback
        ├── normalize/               # Indian college/city/company dictionaries + routine-skills blocklist
        ├── embeddings/              # bge-small-en-v1.5 singleton + V8 384-d cosine + 3-facet MaxSim
        ├── matching/                # Two-stage RRF (k=60) + IDF rarity + StageReplyPrior + 14d cooldown
        ├── email-finder/            # Permutation + disposable filter + dns.resolveMx + catch-all + RCPT TO
        ├── ai/                      # Ollama client + 4-layer [ai.connection] grounding & anti-slop linter
        └── mail/                    # Nodemailer (Mailpit default / jittered IST SMTP + RFC 8058 + Day 7/14/21)
```
