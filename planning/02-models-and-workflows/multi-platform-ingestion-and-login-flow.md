# Multi-Platform Indian Startup Ingestion (12 Platforms) & Login-to-Resume Flow

> **Scope:** Expands our curated 66-startup seed cohort into a **12-platform, zero-paid-API (`₹0 / $0`), ToS-compliant Indian startup sourcing engine** paired seamlessly with the **mpped.com Auth.js v5 Login -> PDF Resume Upload -> Live Extraction -> Weighted Pool Ranking** user journey.  
> **Research Basis:** Grounded in [`research/05-10-plus-platforms-sourcing/`](file:///C:/Task_Intern/mapped/research/05-10-plus-platforms-sourcing/README.md) (`README.md`, `platforms-1-to-6`, `platforms-7-to-12`, `login-to-resume-dynamic-matching.md`).

---

## 1. End-to-End Architecture Flow (Login -> Resume -> 12-Platform Ranking)

```mermaid
sequenceDiagram
    actor U as Candidate / Evaluator
    participant MW as Auth.js v5 + Middleware
    participant PR as /app/profiler (3-Step UI)
    participant RS as POST /api/profile/resume
    participant AI as Ollama qwen2.5:7b + BGE-small
    participant ING as 12-Platform Ingestors (Cron / Sync)
    participant DB as PostgreSQL 18.1 (Canonical Pool)
    participant MR as POST /api/matches/recompute

    ING->>DB: Sync YC OSS, Surge/Atoms/Antler JSON, YourStory/Inc42 RSS, PH RSS, GitHub, HN Algolia, DPIIT + User CSVs
    ING->>DB: 4-Stage Canonical Dedup (Root Domain citext -> pg_trgm>=0.85 -> Registry IDs -> Founder)

    U->>MW: Sign in (/login: scrypt Credentials, OAuth, or 1-Click Demo Guest)
    MW->>DB: Inspect UserProfile.onboardingCompleted
    alt First-Time / Onboarding Incomplete
        MW-->>U: Redirect -> /app/profiler
        U->>PR: Step 0: Upload Resume PDF (<= 5 MB)
        PR->>RS: POST /api/profile/resume (runtime='nodejs', CSRF checked)
        RS->>RS: Magic bytes + unpdf + PII scrub (Aadhaar/PAN/phone)
        RS->>AI: Grammar-constrained JSON + substring audit + Indian Canonical Dict
        RS-->>PR: Live "What Mapped read" chips (routine skills flagged)
        U->>PR: Step 1 (City/High School/Languages) & Step 2 (Clubs/OSS/Activities)
        PR->>AI: Compute 3-facet 384-d Xenova/bge-small-en-v1.5 vectors
        PR->>MR: Trigger POST /api/matches/recompute (ProfilePreparingCube 6%->100%)
    else Returning User (onboardingCompleted = true)
        MW-->>U: Redirect -> /app/analytics (or returnTo)
    end
    MR->>DB: Filter (isOptedOut=false, !isPastChat, cooldownUntil expired, !isExecutiveHidden)
    MR->>MR: Hybrid RRF (k=60) + IDF Rarity + Platform Hiring Intent + Stage Propensity
    MR-->>DB: Upsert MatchResult + matchedSignalsJson
    MR-->>U: Render /app/people ranked table & /app/inbox [ai.connection]
```

---

## 2. The 12 Verified Zero-Key Platforms & Ingestion Adapters

Every adapter respects `robots.txt` (`robots-parser`), sends an honest User-Agent (`MappedOpenIndiaBot/1.0`), enforces `>= 1,000 ms` host pacing, avoids all CAPTCHA/login-wall bypasses, and complies with **DPDP Act 2023 Section 3(c)(ii)** (only founder/company data voluntarily made public).

| # | Platform | Exact Endpoint / Public Source | Ingestion Adapter (`scripts/ingest/` or UI) | Signals Added to `Startup` / `Founder` |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **Y Combinator (`yc-oss/api`)** | `https://yc-oss.github.io/api/companies/all.json` (+ `hiring.json`, `changes/latest.json`) | `scripts/ingest/yc-india.ts` — daily fetch filtered client-side for `India` (`regions`, `country='IN'`, `locations`) | `ycSlug`, `batch`, `team_size`, `is_hiring`, `github_url`, `founders[]` |
| **2** | **Peak XV Surge** | `https://surge.peakxv.com/companies` *(legacy `surgeahead.com` redirects)* | Curated versioned JSON (`data/cohorts/peakxv-surge.json`) + cross-enrichment via GitHub/HN | Cohort `Surge 01–12+`, Seed lineage, verified founder bios |
| **3** | **Accel Atoms** | `https://atoms.accel.com` | Semi-annual curated JSON (`data/cohorts/accel-atoms.json`: Bharat, AI + Google AIFF, Atoms X + Prosus) | `PRE_SEED` stage, thematic track hook for `[ai.connection]` |
| **4** | **Antler India** | `https://www.antler.co/india` & `/portfolio` | `robots.txt`-checked public portfolio sync / quarterly snapshot (`data/cohorts/antler-india.json`) | Day-Zero / Pre-Seed founders in Bengaluru, NCR, Mumbai, Jaipur |
| **5** | **YourStory / Tech30** | `https://yourstory.com/feed` (RSS XML) + Tech30 cohort lists | `scripts/ingest/indian-media-rss.ts` (`fast-xml-parser` + local Ollama/regex NER) | Recent funding/launch signal, DeepTech Tech30 badge, `sourceUrl` |
| **6** | **Inc42 (30 Startups to Watch)** | `https://inc42.com/feed/` (RSS XML) & `/tag/30-startups-to-watch/` | `scripts/ingest/indian-media-rss.ts` (strictly public RSS; never touches paywalled Inc42+ DataLabs) | Rolling monthly Seed discoveries, city, sector, `sourceUrl` |
| **7** | **Wellfound (AngelList)** | `https://wellfound.com` (`robots.txt` strict) | **User-Initiated Import Only** (`POST /api/startups/import` CSV/URL shortlist) + first-party `/careers` check | Active hiring roles (`Founding Engineer`, `Intern`) without bot bypass |
| **8** | **Product Hunt (India & AI)** | `https://www.producthunt.com/feed` (`?category=artificial-intelligence`, `developer-tools`, `fintech`, `saas`) + optional GraphQL v2 | `scripts/ingest/product-hunt-rss.ts` (zero-key Atom/RSS daily poll, domain cross-matched to India pool) | `"Launched on Product Hunt (<date>)"` freshness signal + makers |
| **9** | **GitHub India OSS** | `https://api.github.com/search/users?q=location:India+(CTO+OR+founder)`, `/orgs/{org}/repos` | `scripts/ingest/github-india-oss.ts` (`60 req/hr` zero-key or `5,000 req/hr` optional free PAT) | Live `techStack[]` (Rust, Go, ClickHouse, WebRTC), `pushed_at` velocity, public profile email/blog |
| **10** | **Hacker News (Algolia HN API)** | `https://hn.algolia.com/api/v1/search_by_date` (`Who is hiring` & `"Launch HN"`) | `scripts/ingest/hn-algolia.ts` (100% free zero-key JSON + pipe-delimited `|` header parser) | `hnThreadId`, explicit role/location/remote-India, stack & `mailto:` instructions |
| **11** | **Startup India (DPIIT) & Tracxn Public** | OGD `data.gov.in` / Dataful DPIIT CSV/Parquet mirrors + public Tracxn summary verification | `scripts/ingest/dpiit-ogd.ts` (bulk Open Gov CSV; never scrapes behind Tracxn paywall) | `dippNumber`, `cinOrLlpin`, Tier-2/3 incorporation city, `deepTechFlag` |
| **12** | **Peerlist (+ Cutshort / Instahyre)** | `https://peerlist.io/launch`, `/{username}`, `cutshort.io`, `instahyre.com` *(Note: `toplyne.io` shut down — excluded)* | User-assisted Launchpad/Profile URL import cross-enriched via GitHub REST API + CSV job import | Verified maker proof-of-work, Pune/BLR/NCR indie founders, active hiring flags |

---

## 3. Cross-Platform Entity Resolution & Merge Precedence

Ingesting across 12 platforms surfaces the same startup multiple times (e.g., *Bolna AI* on YC India, Product Hunt, GitHub OSS, and Inc42). Before inserting into PostgreSQL 18.1:

1. **4-Stage Canonical Deduplication:**
   - **Stage A — Root Domain (`Startup.domain` `citext` unique):** Normalize `https://www.bolna.ai/careers` -> `bolna.ai`. Shared hosts (`github.com`, `notion.site`, `linkedin.com`, `vercel.app`, `substack.com`, `peerlist.io`) are ignored as domain keys and drop to Stage B.
   - **Stage B — Fuzzy Name + Normalized HQ City (`pg_trgm`):** Strip legal suffixes (`Pvt Ltd`, `Private Limited`, `Technologies`, `Labs`, `India`, `Inc`) via `unaccent(lower(name))`. Merge when `similarity(normA, normB) >= 0.85` AND normalized city matches.
   - **Stage C — Registry / External Keys:** Match on `dippNumber`, `ycSlug`, `githubOrg`, or `hnThreadId`.
   - **Stage D — Founder Identity:** Match within `startupId` via `pg_trgm(fullName) >= 0.88`, `githubHandle`, or `linkedinUrl`.
2. **Field-Level Precedence Rules:**
   - **Entity / City / Incorporation:** `DPIIT > YC OSS > Surge/Atoms/Antler > Media (YourStory/Inc42)` (lower fills `null` only).
   - **Tech Stack (`techStack[]`):** `GitHub OSS > HN Who is Hiring > Peerlist > YC/Media` (union merge).
   - **Hiring Signals (`hiringSignals[]`):** `HN (<30d) > YC is_hiring > User CSV (Wellfound/Cutshort) > Media` (union merge with `lastSignalAt`).
   - **Lineage (`educationTags[]`, `pastCompanyTags[]`):** `Accelerators > Peerlist/GitHub > Media` (union merge + Indian Canonical Dictionary).
   - **Source Badges (`sourceBadges[]`):** Union of all contributing platforms so `/app/people` displays multi-source provenance (e.g., `YC F25 · GitHub OSS · HN`).

---

## 4. Auth.js v5 (`next-auth@5`) + Demo Evaluator Bypass

### 4.1 Auth Stack & `mpped.com` Parity
- **Dependencies:** `next-auth@5` + `@auth/prisma-adapter` + Node native `node:crypto` (`scryptSync` + 16-byte random salt + `timingSafeEqual`).
- **Routes:** `/login`, `/register` (`password minLength: 12`), `/forgot-password`, `GET /api/auth/session` (`401` -> `/login?returnTo=...`), CSRF protection (`x-csrf-token`).
- **100% Zero-Key Default:** Email/password Credentials work fully offline against PostgreSQL 18.1; Google & Microsoft Entra ID OAuth buttons activate conditionally only when `AUTH_GOOGLE_ID` / `AUTH_MICROSOFT_ENTRA_ID_ID` are set.
- **1-Click Demo Evaluator Bypass (`POST /api/auth/demo-session`):**
  - Prominent button on `/` and `/login`: **"Continue as Demo Evaluator (No Signup Required)"**.
  - Issues an HTTP-only Auth.js session bound to a sandboxed demo user with a **3-Persona Switcher** on `/app/profiler`:
    1. *Aarav Sharma* — IIT Bombay CSE, ex-Razorpay intern, `Rust`/`WebRTC`, Hindi/Marathi, Jaipur/Mumbai.
    2. *Diya Nair* — BITS Pilani Econ+CS, FinTech Club, `TypeScript`/`ClickHouse`, Malayalam, Kochi.
    3. *Rohan Verma* — NIT Warangal ECE, GSoC, `Embedded C`/`RISC-V`/`ROS`, Jaipur.

### 4.2 Middleware Post-Login Gate (`src/middleware.ts`)
1. Unauthenticated access to `/app/*` -> redirect `/login?returnTo=<pathname>`.
2. Authenticated access where `userProfile.onboardingCompleted === false` and path `!== '/app/profiler'` -> redirect `/app/profiler` so every newly signed-in candidate uploads/runs their resume before seeing rankings.
3. Returning user (`onboardingCompleted === true`) -> `/login` lands on `/app/analytics` (or `returnTo`), while `/app/profiler` remains available for live resume re-upload & instant re-ranking.

---

## 5. Resume-to-12-Platform Weighted Retrieval Triggers

When Step 2 of `/app/profiler` completes (`POST /api/profile/resume` -> `POST /api/matches/recompute`):

1. **Routine-Skill Filter (`mpped.com` Oct 2026 Parity):** Common baseline skills (`Python`, `JavaScript`, `TypeScript`, `React`, `SQL`, `Java`, `C++`, `AWS`, `Git`, `Excel`) are indexed for technical fit **only** and explicitly blocked from forming `[ai.connection]` hooks unless tied to a rare OSS project or competition (`GSoC`, `ICPC`, `SIH`, `Avishkar Hyperloop`).
2. **Signal-to-Platform Routing:**
   - **Alma Mater (`inst:*`) & Past Co (`co:*`)** -> matches strongly across Platforms 1–4 (`YC`, `Surge`, `Atoms`, `Antler`) and `HN Launch`.
   - **Non-Routine Stack (`Rust`, `ClickHouse`, `WebRTC`, `RISC-V`, `CUDA`)** -> joins against Platform 9 (`GitHub India OSS` repo languages/topics), Platform 10 (`HN Who is Hiring` pipe headers), and Platform 12 (`Peerlist`).
   - **Hometown, High School & Non-English Languages** -> joins against all 12 platforms (`city:*`, `lang:*`, `hs:*`) with elevated IDF rarity.
   - **Freshness Boost (`hiringIntentScore`, capped at `0.20` weight):** `HN Who is Hiring <30d` (`1.0`), `YC is_hiring` (`0.85`), `GitHub push <30d` (`0.75`), `Product Hunt / Peerlist / Inc42 <60d` (`0.70`).
3. **Final Multi-Platform Composite Score:**
   $$\text{Score}(u, f) = 0.40 \cdot S_{\text{semantic}}(u, f) + 0.30 \cdot S_{\text{rarityOverlap}}(u, f) + 0.20 \cdot S_{\text{hiringIntent}}(f) + 0.10 \cdot S_{\text{stagePropensity}}(f)$$
   fused via **Reciprocal Rank Fusion (`RRF`, $k = 60$)** across dense 3-facet `bge-small-en-v1.5` similarity, PostgreSQL `pg_trgm` lexical rank, and canonical IDF overlap rank.

Visual diagram: [`05-12-platform-login-resume-flow.png`](file:///C:/Task_Intern/mapped/planning/05-visuals-and-assets/05-12-platform-login-resume-flow.png)
