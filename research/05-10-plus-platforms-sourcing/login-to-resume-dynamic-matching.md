# Login -> Resume Upload -> Live Extraction -> Multi-Platform Pool Ranking

This document specifies the exact end-to-end flow observed on `mpped.com`—where signing in immediately gates/routes the candidate through **resume upload**, extracts structured facts live, and **populates & ranks tailored people across all 12 Indian startup platforms**—adapted to our zero-paid-key Next.js 15 + PostgreSQL 18.1 + Ollama + `@huggingface/transformers` stack.

---

## 1. End-to-End Architecture Flow

```mermaid
sequenceDiagram
    actor U as Candidate / Evaluator
    participant A as Auth.js v5 + Middleware
    participant P as /app/profiler (3-Step UI)
    participant E as /api/profile/resume (Node)
    participant O as Ollama qwen2.5:7b + BGE-small
    participant DB as PostgreSQL 18.1 (12-Platform Pool)
    participant M as /api/matches/recompute

    U->>A: Sign in (/login: Credentials, OAuth, or 1-Click Demo Guest)
    A->>DB: Check UserProfile.onboardingCompleted
    alt First-Time Login (onboardingCompleted = false)
        A-->>U: Redirect to /app/profiler
        U->>P: Step 0: Drop PDF Resume (<= 5 MB)
        P->>E: POST /api/profile/resume (multipart + CSRF)
        E->>E: Magic bytes check + unpdf + PII scrub (PAN/Aadhaar/phone)
        E->>O: Grammar-constrained JSON parse (or regex fallback)
        E->>E: Substring grounding + India Canonical Dictionary
        E-->>P: Stream / Return parsed facts -> Update "What Mapped read" rail
        U->>P: Step 1 (City/School/Languages) & Step 2 (Clubs/OSS/Activities)
        P->>O: Compute 384-d Xenova/bge-small-en-v1.5 embeddings (3 facets)
        P->>M: POST /api/matches/recompute (ProfilePreparingCube 6%->100%)
    else Returning User (onboardingCompleted = true)
        A-->>U: Redirect to /app/analytics (or /app/people)
    end
    M->>DB: Query Startup + Founder pool (all 12 platforms, past-chats excluded)
    M->>M: Stage-1 Filter -> Stage-2 RRF (k=60) + IDF Rarity + Platform Hiring Boost
    M-->>DB: Upsert MatchResult + matchedSignalsJson
    M-->>U: Hydrate /app/people ranked table + /app/inbox grounded [ai.connection]
```

---

## 2. Authentication Layer: Auth.js v5 (`next-auth@5`) + Demo Guest Bypass

### 2.1 Why Auth.js v5 (`next-auth@5`) with Prisma Adapter
- **Matches `mpped.com` Parity:** `/login` and `/register` expose email/password (`minLength: 12` per `mpped.com` REA), Google OAuth, and Microsoft Entra ID OAuth, protected by CSRF validation and `returnTo` redirects (`401` on `/api/auth/session` -> `/login?returnTo=...`).
- **Zero-Paid-Key Local Operation:**
  - **Credentials Provider (Always On, `$0` Offline):** Hashes passwords with Node.js native `node:crypto` `scryptSync` + per-user 16-byte random salt (`timingSafeEqual` verify), backed by PostgreSQL 18.1 via `@auth/prisma-adapter`.
  - **Optional OAuth Providers:** Google & Microsoft/GitHub buttons render only when `AUTH_GOOGLE_ID` / `AUTH_MICROSOFT_ENTRA_ID_ID` are configured in `.env`, keeping local evaluation 100% functional without cloud keys.

### 2.2 1-Click Demo Guest Evaluator Bypass (Critical for Proofr Reviewers)
Evaluators testing an open-source submission should never get stuck creating accounts or hunting for a PDF resume:
- On `/login` and `/` (`"Try it out ->"`), provide a prominent secondary CTA: **"Continue as Demo Evaluator (No Signup Required)"** (`POST /api/auth/demo-session`).
- Sets a signed HTTP-only Auth.js session for a seeded demo candidate (with a toggleable **Sample Persona Picker** on `/app/profiler`):
  1. **Demo Persona A:** *Aarav Sharma — IIT Bombay B.Tech CSE, ex-Razorpay Backend Intern, WebRTC/Rust voice project, Hindi/Marathi, Mumbai hometown.*
  2. **Demo Persona B:** *Diya Nair — BITS Pilani Economics + CS, FinTech Club, TypeScript/Next.js/ClickHouse, Malayalam/English, Kochi.*
  3. **Demo Persona C:** *Rohan Verma — NIT Warangal ECE, GSoC contributor, Embedded C/RISC-V/ROS, Jaipur.*
- Evaluators can either click **"Use Sample Resume"** to watch the live extraction + 12-platform re-ranking run in `< 3 seconds`, OR drop their own real PDF resume to see the ranking dynamically re-sort in real time.

### 2.3 Post-Login Gate (`middleware.ts` / Server Layout Guard)
- If `!session` on `/app/*` -> redirect `/login?returnTo=<path>`.
- If `session` exists AND `!userProfile.onboardingCompleted` AND path is not `/app/profiler` -> redirect to `/app/profiler` so every newly logged-in user immediately lands on the resume-to-ranking flow (mirroring `mpped.com`).
- If `userProfile.onboardingCompleted === true` -> `/login` redirects to `/app/analytics` (or `returnTo`), while `/app/profiler` stays accessible anytime to re-upload a resume and trigger instant re-ranking.

---

## 3. Live Resume Extraction Pipeline (`POST /api/profile/resume`)

Aligned with `planning/01-architecture/api-contracts.md` and `planning/03-sections/02-profiler-resume-parser/SPEC.md`:

1. **Upload & Validation (`runtime = 'nodejs'`):**
   - Accepts `multipart/form-data` (`<= 5 MB`), checks `%PDF-` magic bytes, extracts text via `unpdf` (`pdf-parse` fallback). Rejects image-only scanned PDFs (`< 50` chars) with `400 BAD_REQUEST` and an inline `"Paste resume text instead"` fallback.
2. **OWASP LLM02 PII Scrubbing:**
   - Redacts Indian Aadhaar (`\b\d{4}\s?\d{4}\s?\d{4}\b`), PAN (`\b[A-Z]{5}[0-9]{4}[A-Z]\b`), and raw phone numbers before saving `resumeRawText` or passing text to Ollama.
3. **Structured Fact Extraction (`Ollama qwen2.5:7b-instruct` + Deterministic Fallback):**
   - Uses Ollama's grammar-constrained `format` JSON Schema (`temperature: 0`) to extract:
     - `fullName`, `headline`, `colleges[]`, `degrees[]`, `graduationYear`, `pastCompanies[]`, `skills[]`, `projects[]` (`title`, `summary`, `stack[]`, `githubOrLiveUrl`), `clubsAndHackathons[]`, `languages[]`, `targetRoles[]`.
   - **Substring Grounding Audit:** Every extracted college, company, and project title must appear (case/punctuation-normalized) in `resumeRawText`—preventing parser hallucination.
   - **Offline Fallback (`< 15 ms`):** If Ollama is offline, our Indian Canonical Dictionary regex/Aho-Corasick matcher populates the exact same JSON schema.
4. **Live `"What Mapped read"` Rail & Entity Normalization:**
   - As Step 0 finishes (`< 2s`–`5s`), the right-hand `"What Mapped read"` card populates editable chips grouped into:
     - `From your resume`: `College` (`IITB` -> `inst:iit_bombay`), `Degree`, `Past Orgs` (`Bundl` -> `co:swiggy`), `Projects`, `Tech Stack` (marking routine skills like `Python`/`React`/`SQL` as `isRoutineSkill: true` so they only score technical fit, never icebreakers!).
     - `From your answers` (Steps 1–2): `Home City` (`Bangalore` -> `city:bengaluru`), `High School`, `Nationality`, `Non-English Languages`, `Clubs / Hackathons / OSS`.
5. **3-Facet Local Vectorization (`Xenova/bge-small-en-v1.5`, 384-d):**
   - Computes and stores L2-normalized embeddings in PostgreSQL (`Float[]`):
     - `backgroundEmbedding`: Colleges, degrees, past companies, hometown, languages, clubs.
     - `projectEmbedding`: Project summaries, non-routine tech stack, GitHub/OSS work.
     - `combinedEmbedding`: Full candidate profile summary + target roles.

---

## 4. How Resume Facts Trigger Weighted Retrieval Across All 12 Platforms

Once Step 2 completes (or any resume/profile edit is saved), `POST /api/matches/recompute` runs while the UI displays `ProfilePreparingCube` (`6% -> 34% -> 62% -> 90% -> 100%`):

### 4.1 Platform-to-Resume Signal Mapping Matrix

| Resume / Profiler Anchor | Platforms Triggered Most Strongly | Exact Retrieval & Matching Mechanism | Routine-Skill Guard |
| :--- | :--- | :--- | :--- |
| **College & Alumni Alias**<br>*(e.g., `IIT Bombay`, `BITS Pilani`, `NIT Trichy`, `IIIT-H`, `DTU`)* | **1 (YC)**, **2 (Surge)**, **3 (Atoms)**, **4 (Antler)**, **10 (HN Launch)** | Canonical `inst:*` token lookup against `Founder.almaMaters[]`; weighted by **IDF rarity** ($1 / \log(1 + \text{freq})$) so niche/shared campus ties (`IIT Roorkee`, `NIT Warangal`, `BITS Goa`) outrank mega-pools | Never filtered; highest-trust human tie |
| **Past Company / Tech Mafia**<br>*(e.g., `Razorpay`, `Freshworks`, `Flipkart`, `Swiggy`, `ISRO`, `Nutanix`)* | **1 (YC)**, **2 (Surge)**, **4 (Antler)**, **6 (Inc42)** | Canonical `co:*` overlap against `Founder.pastCompanies[]` (`Atomicwork` ex-Freshworks/Nutanix, `Appsmith` ex-Razorpay, `EtherealX` ex-ISRO) | Never filtered; strong domain lineage signal |
| **Non-Routine Stack & OSS**<br>*(e.g., `Rust`, `ClickHouse`, `WebRTC`, `RISC-V`, `Triton`, `Haskell`, `ROS`)* | **9 (GitHub OSS)**, **10 (HN Who is Hiring)**, **12 (Peerlist)**, **1 (YC)** | Matches candidate `projects[].stack` against `Startup.techStack[]` (sourced from GitHub `/orgs/{org}/repos` languages/topics & HN hiring headers) + cosine similarity on `projectEmbedding` | **Strict Oct 2026 Rule:** `Python`, `JavaScript`, `React`, `SQL`, `Excel` NEVER generate `[ai.connection]` badges—only rare/specific stack or shipped project domain overlap |
| **Domain / Sector & Role Intent**<br>*(e.g., `Voice AI`, `Embedded FinTech`, `RISC-V`, `Founding Engineer`)* | **1 (YC)**, **3 (Atoms AI/X)**, **5 (Tech30)**, **6 (Inc42)**, **8 (Product Hunt)** | Cosine similarity (`combinedEmbedding` vs startup `summaryEmbedding`) + `Startup.sector` / `hiringSignals` boost | Combined with Stage Propensity (`PRE_SEED`/`SEED`/`SERIES_A` default) |
| **Hometown, High School & Languages**<br>*(e.g., `Jaipur`, `DPS R.K. Puram`, `Tamil`, `Marathi`, `Hindi`)* | **All 12 Platforms** (especially **1, 2, 4, 11 DPIIT**, **12 Peerlist**) | Canonical `city:*` & `lang:*` & `hs:*` overlap against `Founder.homeCity`, `Founder.languages[]`, `Founder.highSchool` (Nov 2026 parity) | Never matches generic `"English"` alone; shared regional Indian languages count |
| **Live Launch / Hiring Freshness**<br>*(last 30–90 days)* | **8 (Product Hunt)**, **9 (GitHub)**, **10 (HN)**, **6 (Inc42)**, **12 (Peerlist Launch)** | Time-decayed `hiringIntentScore`: `HN Who is Hiring (<30d)` (`+1.0`), `YC is_hiring` (`+0.85`), `GitHub push (<30d)` (`+0.75`), `PH/Peerlist/Inc42 (<60d)` (`+0.70`) | Capped at `0.20` total rank weight so freshness never overrides relevance |

### 4.2 Two-Stage Hybrid Ranking Formula (Aligned with `api-contracts.md`)
1. **Stage 1 — Pre-Filter & Guardrails:**
   - Filter `Startup` & `Founder` pool where `isOptedOut = false`, `emailStatus != 'INVALID'`, `MatchResult.isPastChat != true`, `Startup.cooldownUntil` is expired/null, and `Founder.isExecutiveHidden = false` (Growth/Decacorn C-suite hidden by default per `mpped.com` Oct 2026).
   - Apply user filters (`stages`, `cities`, `sectors`, `platforms`).
2. **Stage 2 — Composite Score & Explainable Badges:**
   $$\text{Score}(u, f) = 0.40 \cdot S_{\text{semantic}}(u, f) + 0.30 \cdot S_{\text{rarityOverlap}}(u, f) + 0.20 \cdot S_{\text{hiringIntent}}(f) + 0.10 \cdot S_{\text{stagePropensity}}(f)$$
   - Merged with **Reciprocal Rank Fusion (`RRF`, $k=60$)** across dense vector rank + PostgreSQL `pg_trgm` lexical rank + exact canonical overlap rank.
   - Emits `matchedSignalsJson` so `/app/people` renders exact `mpped.com` badges (`"IIT Bombay (+2)"`, `"Ex-Razorpay"`, `"Hiring via HN · WebRTC"`) and passes the **#1 rarest verified signal** into `/app/inbox`'s `[ai.connection]` slot.

### 4.3 Concrete Worked Trace: One Resume Across the 12-Platform Pool
- **Input Resume (Uploaded after Login):** *Aarav Sharma — B.Tech CSE, IIT Bombay (2026), ex-Razorpay Intern, built open-source WebRTC voice-latency router (`Rust`, `WebRTC`), Hometown: Jaipur, Languages: Hindi, English.*
- **Immediate Multi-Platform Matches Ranked Top 4 on `/app/people`:**
  1. **Rank #1 (`0.93`): Composio** *(Sourced via Platform 1 YC + Platform 9 GitHub OSS)* — **Soham Ganatra (Co-Founder, IIT Bombay CSE)** -> Matched Signals: `IIT Bombay (+2)` (`ALMA_MATER`, rarity `0.94`) + `GitHub OSS active (<7d)` + `Series A/Seed Eng Hiring`.
  2. **Rank #2 (`0.91`): Bolna AI** *(Sourced via Platform 1 YC F25 + Platform 9 GitHub OSS + Platform 8 Product Hunt)* — **Prateek Sachan (Co-Founder)** -> Matched Signals: `WebRTC + Voice AI Stack` (`NON_ROUTINE_STACK`, rarity `0.91`) + `YC is_hiring: true` + `Open-source repo overlap`.
  3. **Rank #3 (`0.88`): Appsmith** *(Sourced via Platform 2 Peak XV Surge + Platform 9 GitHub OSS + Platform 10 HN)* — **Abhishek Nayak (Co-Founder)** -> Matched Signals: `Ex-Razorpay Lineage` (`PAST_COMPANY`, rarity `0.89`) + `HN / OSS Hiring`.
  4. **Rank #4 (`0.85`): Dodo Payments** *(Sourced via Platform 4 Antler India + Platform 12 Peerlist)* — **Rishabh Goel (Co-Founder, Jaipur)** -> Matched Signals: `Jaipur Hometown` (`HOME_CITY`, rarity `0.86`) + `FinTech Payments (Ex-Razorpay fit)` + `Seed Founder`.
- **Result:** Within seconds of logging in and uploading a PDF, the candidate sees a transparent, multi-platform ranked table and pre-grounded `[ai.connection]` drafts ready for review in `/app/inbox`.
