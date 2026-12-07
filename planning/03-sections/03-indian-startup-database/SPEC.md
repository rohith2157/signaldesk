# Section 03 — Indian Startup & Founder Database (`SPEC.md`)

> **Routes Covered:** `/app/people` (Directory Browse/Filter), `/api/startups`, `/api/startups/import`, `prisma/seed.ts`  
> **Primary Goal:** Replace `mpped.com`'s 20,000+ US investment banker directory with a **legal, respectful, high-signal Indian Startup & Founder Database** seeded with **66+ verified Indian startups (85+ with reserve)** across **Seed, Series A, and Growth** stages, complete with alumni, past companies, tech stack, hiring signals, and founder archetype tags.

---

## 1. What `mpped.com` Did in This Section (Verified REA)

From `whats-new-october-2026.html`, `whats-new-november-2026.html`, `412029218287825e.css`, and `faq.html`:
1. **Cleaned Firm / Role / Location Metadata:** Normalized firm names, groups (`FIG`, `TMT`), locations, and schools so search and filters matched consistently.
2. **Executives Hidden by Default:** Hid senior Managing Directors / executives by default so students target reachable Analysts/Associates/VPs first, with an explicit toggle to show executives.
3. **Profile Context Depth:** Every target record carried full **Experience timeline** (multi-role tenure at the same firm grouped visually), **Education cards** (university + high school + degree + activities), and **Languages / Nationality** metadata.
4. **Add Past Chats Deduplication:** Imported `name, firm, linkedin_url` CSVs or pasted lists to hide/mark previously contacted people as `Completed` across the directory.

---

## 2. What We Build for Indian Startups & Founders (12-Platform Sourcing Engine)

1. **Respectful, Legal Public Data Sourcing (DPDP Act 2023 Sec 3(c)(ii) + `robots.txt` Compliant):**
   - Strictly ingests **voluntarily public directory data, official RSS/JSON APIs, and user-initiated imports** across **12 verified platforms**—never purchasing data-broker lists, never automating login-wall/CAPTCHA bypasses, and excluding shut-down sources (`toplyne.io`):
     1. **Y Combinator India (`yc-oss/api`):** Free public JSON (`https://yc-oss.github.io/api/companies/all.json` + `hiring.json` + `changes/latest.json`), client-filtered for `India` (`website`, `batch`, `team_size`, `is_hiring`, `tags`, `github_url`, `founders[]`).
     2. **Peak XV Surge (`surge.peakxv.com/companies`):** Cohorts 01–12+ curated JSON + `robots.txt`-checked metadata (`<= 1 req/s`).
     3. **Accel Atoms (`atoms.accel.com`):** Pre-seed Bharat, AI (Google AIFF), and Atoms X (Prosus) cohorts JSON import.
     4. **Antler India (`antler.co/india` & `/portfolio`):** 80–115+ Day-Zero/AI startups curated JSON + GitHub/Peerlist enrichment.
     5. **YourStory / Tech30 (`yourstory.com/feed`):** Official RSS XML feed (`fast-xml-parser`) + annual Tech30 DeepTech cohorts.
     6. **Inc42 Startup Tracker (`inc42.com/feed/` & `/tag/30-startups-to-watch/`):** Official RSS XML feed + local entity extraction (never touches paywalled Inc42+ DataLabs).
     7. **Wellfound (AngelList):** Strict no-bot policy; user-initiated CSV/URL shortlist import + cross-linked first-party `/careers` pages.
     8. **Product Hunt India & AI (`producthunt.com/feed`):** Zero-key Atom/RSS feed (`?category=artificial-intelligence`) + optional free non-commercial GraphQL v2.
     9. **GitHub India OSS Orgs & Builders (`api.github.com`):** Official REST API (`/search/users?q=location:India+(CTO+OR+founder)`, `/orgs/{org}/repos`) for live `techStack[]`, commit freshness, and DPDP-compliant user-published profile fields.
     10. **Hacker News (Algolia HN API — `hn.algolia.com/api/v1`):** Zero-key public JSON (`Launch HN` + `Ask HN: Who is hiring?` pipe-header parser) filtered for Indian hubs & remote roles.
     11. **Startup India (DPIIT) & Tracxn Public:** Open Gov Data (`data.gov.in`) / Dataful DPIIT CSV/Parquet mirrors (`DIPP`, `CIN/LLPIN`, city, DeepTech flag) + low-rate public Tracxn summary metadata verification only.
     12. **Peerlist (+ Cutshort / Instahyre):** `peerlist.io/launch` & `/username` user-assisted URL/CSV import cross-enriched via GitHub + Cutshort/Instahyre user-import hiring signals (`robots.txt`/`llms.txt` respected).
   - Every HTTP fetcher enforces `robots-parser`, sends an honest User-Agent (`MappedOpenIndiaBot/1.0`), caches responses locally, caps at `<= 1 req/sec` per host, and records `sourceBadges[]` + `sourceUrlsJson` provenance.
2. **Curated Seed Cohort (66 Core Startups, 85+ With Reserve) Across 5 Verticals:**
   - **AI, Voice & Developer Infrastructure (16):** Adalat AI, Rowboat Labs, Bolna AI, Smallest.ai, Navana.AI, Inferless, Dodge AI, K-Dense, Simplismart, Murf.ai, Composio, Portkey, TrueFoundry, Neysa, Sarvam AI, Soket AI.
   - **FinTech & Embedded Finance (16):** Dodo Payments, Covrzy, Kodo, Yenmo, xPay, Paasa, FinBox, Bureau, Karbon Card, FamPay, Plum, Jar, Smallcase, Setu, Juspay, Razorpay.
   - **B2B SaaS & DevTools (14):** StepChange, SigNoz, Rocketlane, Appsmith, Atomicwork, Scrut Automation, Sprinto, Hasura, Atlan, Leena AI, DevRev, Darwinbox, Clear, Postman.
   - **Consumer, D2C & EdTech (10):** Gladful, HouseEazy, Elivaas, Supertails, Mokobara, Ultrahuman, Bhanzu, Country Delight, Licious, Zepto.
   - **DeepTech, SpaceTech & EV (10):** Mindgrove Technologies, EtherealX, GalaxEye Space, Praan, Dognosis, CynLr, Detect Technologies, Agnikul Cosmos, Pixxel, Exponent Energy.
3. **Seed/Series A First — Decacorn Executives Hidden by Default:**
   - Mirrors `mpped.com`'s *"executives hidden by default"* behavior via **stage & executive gating**: `PRE_SEED`, `SEED`, and `SERIES_A` startups (1–60 employees, where founders read `first@startup.in` personally -> 15–25% reply rate) are shown by default; `GROWTH` / 1,000+ employee decacorn C-suite (`isExecutiveDefaultHidden: true`) are collapsed behind a `"Show Growth / Decacorn Founders"` filter toggle.
4. **5 Indian Founder Archetypes & Rich Profile JSON:**
   - Tags every `Founder` with one of 5 archetypes: `CAMPUS_DEEPTECH`, `UNICORN_MAFIA`, `YC_GLOBAL_SAAS`, `BHARAT_TIER2`, `INSTITUTIONAL_VETERAN`.
   - Stores `experienceJson`, `educationJson`, `almaMaters[]`, `pastCompanies[]`, `languages[]`, `homeCity`, `interestsTags[]`, and `embedding384` for fast hybrid retrieval and rich right-sidebar rendering.
5. **4-Stage Cross-Platform Deduplication & Field-Level Source Precedence:**
   - When a startup appears across multiple platforms (e.g., *Bolna AI* in YC India, Product Hunt, GitHub OSS, and Inc42), the ingestion pipeline deduplicates deterministically:
     1. **Primary Key:** Normalized root domain (`Startup.domain` `citext` unique; strips `www.`/`app.`/`careers.`, treats `github.com`/`notion.site`/`peerlist.io` as non-canonical).
     2. **Secondary Key:** `unaccent(lower(name))` stripped of `Pvt Ltd`/`Technologies`/`Labs` with PostgreSQL `pg_trgm` `similarity >= 0.85` + normalized HQ city.
     3. **Tertiary Key:** Official IDs (`dippNumber`/`cin`, `ycSlug`, `githubOrg`, `hnThreadId`).
     4. **Founder Merge:** Within `startupId`, merge on `pg_trgm >= 0.88`, `githubHandle`, or `linkedinSlug`.
   - **Source Precedence:** Legal Entity/City (`DPIIT > YC > Surge/Atoms/Antler > Media`); Tech Stack (`GitHub OSS > HN > Peerlist > YC` union merge); Hiring Signals (`HN Who is Hiring > YC is_hiring > Wellfound/Cutshort import` union merge); Lineage (`Accelerators > Peerlist/GitHub > Media`); `sourceBadges[]` accumulates all contributing platforms (e.g., `YC F25 · GitHub OSS · HN`).
   - Supports idempotent CSV/JSON batch import via `POST /api/startups/import` and `"Add past chats"` CSV upload (`name, firm, linkedin_url`).

---

## 3. Codebase Placement & Implementation Blueprint

| File Path | Responsibility | Key Details |
| :--- | :--- | :--- |
| `prisma/schema.prisma` | `Startup` & `Founder` models + `pg_trgm` GIN indexes | `StartupStage`, `StartupSector`, `FounderArchetype`, `domain @unique` |
| `prisma/seed.ts` | Idempotent seed script for 66+ startups & 120+ founders | Normalizes entities & pre-computes `Xenova/bge-small-en-v1.5` 384-d vectors |
| `src/data/indian-startups-cohort.json` | Structured verified dataset of 66+ Indian startups | Includes `sourceUrl`, `programBadge`, `techStack`, `hiringSignals`, `founders[]` |
| `src/lib/ingestion/normalizeStartup.ts` | Fellegi-Sunter-inspired entity resolution & alias mapper | Blocks on root domain (`citext`), fuzzy-matches names via `pg_trgm` / Jaro-Winkler |
| `src/app/api/startups/route.ts` | Paginated directory query endpoint | Filters by `stage`, `sector`, `city`, `programBadge`, `includeGrowthExecs`, `q` |
| `src/app/api/startups/import/route.ts` | JSON/CSV cohort importer | Zod-validated batch upsert + automatic canonicalization & embedding |

---

## 4. Acceptance Criteria & Brownie-Point Upgrades

### Acceptance Criteria
- [ ] `npx prisma db seed` idempotently seeds all **66+ startups** and **120+ founders** with zero duplicate domains and precomputed 384-d embeddings.
- [ ] Searching `"Bangalore"`, `"BLR"`, or `"Koramangala"` returns all `city:bengaluru` startups; searching `"IITB"` returns `inst:iit_bombay` founders.
- [ ] Default `/app/people` load hides `GROWTH` decacorn executives (`isExecutiveDefaultHidden: true`) unless toggled on, prioritizing `SEED` / `SERIES_A` targets.
- [ ] Every startup row carries a clickable public `sourceUrl` provenance link (YC, Surge, Accel, Antler, Tech30, etc.).

### "Get Selected at Any Cost" Brownie-Point Upgrades
1. **Program & "Mafia" Lineage Badges:** Visual chips on founder cards (`YC F25`, `Surge 09`, `Accel Atoms AI`, `Ex-Razorpay Mafia`, `IITM Incubated`) that immediately explain *why* a startup is high-signal.
2. **Co-Founder Domain Cooldown Guardrail:** Prevents pitching two co-founders at the same startup within a 14-day window (`Startup.cooldownUntil`), matching enterprise SDR best practices.
3. **Interactive CSV Cohort Importer UI:** In `/app/settings`, users can drop any custom Indian startup CSV (`company, domain, founder_name, sector, city`) and watch live entity resolution + embedding generation.
