# Section 02 — Profiler & PDF Resume Parser (`SPEC.md`)

> **Route Covered:** `/app/profiler` (and onboarding step inside `/app` if profile incomplete)  
> **API Endpoint:** `POST /api/profile/resume`, `GET/PATCH /api/profile`  
> **Primary Goal:** Reproduce `mpped.com`'s 3-step onboarding & live **"What Mapped read"** rail, tuned to extract Indian academic institutions, startups/tech mafias, cities, languages, and projects from PDF resumes with **zero paid LLM APIs**.

---

## 1. What `mpped.com` Did in This Section (Verified REA)

From `412029218287825e.css`, `page-e01fc130fb1a9561.js`, and `whats-new-october-2026.html` / `whats-new-november-2026.html`:
1. **3-Step Guided Profiler (`/app/profiler`):**
   - **Step 0 — Resume Upload:** `"Hey, upload your resume."` PDF dropzone (`<= 5 MB`), showing file thumbnail + page count.
   - **Step 1 — Geography, High School & Nationality (Nov 2026):** `"Where did you grow up, and where did you go to high school?"` (`City, state / country`, `High school` with worldwide disambiguation, plus `Nationality` field added Nov 2026 for global diaspora matching).
   - **Step 2 — Open-Ended Activities & Interests:** `"What do you spend real time on outside school or work?"` with live inline keyword highlighting as the user types.
2. **Live `"What Mapped read"` Extraction Rail:**
   - Displays structured tags grouped into `From your resume` (`School`, `Major`, `Organization`, `Languages`) and `From your answers` (`Hometown`, `High school`, `Activities`, `Community`, `Interests`).
   - Users can review/edit extracted facts so bad PDF parses never leak into emails.
3. **Animated `ProfilePreparingCube`:**
   - While parsing and computing initial rankings, displays an interactive 3x3 sliding tile cube + Cobalt `#0032ff` progress bar (`6% -> 34% -> 62% -> 90% -> 100%`) and cycling status messages.

---

## 2. What We Build for Indian Startups & Founders

1. **Deterministic PDF Text Extraction (`unpdf` + `pdf-parse` fallback):**
   - Validates PDF magic bytes (`%PDF-`) and `<= 5 MB` limit; rejects scanned image-only PDFs (`< 50` chars extracted) with a crisp prompt to export a text-selectable PDF or paste text.
   - Runs strictly on Node.js (`export const runtime = 'nodejs'`).
2. **Two-Tier Structured Fact Extraction (Ollama + Deterministic Regex Fallback):**
   - **Primary (`Ollama qwen2.5:7b-instruct`):** Invoked at `temperature: 0` with Ollama's native `format` JSON Schema parameter (grammar-constrained decoding, no markdown fence drift) extracting:
     `{ fullName, headline, colleges[], degrees[], pastCompanies[], skills[], projects[], languages[], clubsAndCompetitions[], targetRoles[] }`.
   - **Substring Grounding Audit:** Every extracted college, past company, skill, and project title is checked against `resumeRawText` (normalized case/whitespace) before persistence so the parser itself cannot hallucinate credentials.
   - **Zero-Failure Offline Fallback:** If Ollama is stopped/unavailable, a fast deterministic extractor using our **Indian Canonical Dictionary** (`IITB`/`IIT Bombay`, `BITS`, `NIT`, `IIIT-H`, `Flipkart`, `Razorpay`, `Swiggy`, `GSoC`, `ICPC`, `SIH`, plus 120+ tech stack tokens) populates `factsJson` in `< 15 ms`.
3. **Indian Entity Normalization & Routine Skill Filtering:**
   - Normalizes colleges (`IITB` -> `inst:iit_bombay`), cities (`Bangalore`/`BLR` -> `city:bengaluru`, `Gurgaon` -> `city:delhi_ncr`), and companies (`Bundl` -> `co:swiggy`, `Dreamplug` -> `co:cred`).
   - Flags **routine skills** (`Python`, `React`, `SQL`, `Excel`) as `isRoutineSkill: true` so they inform technical fit without falsely surfacing as `[ai.connection]` icebreakers (matching `mpped.com`'s Oct 2026 fix).
4. **3-Facet Local Vector Embeddings (`Xenova/bge-small-en-v1.5`) & Immediate 12-Platform Ranking:**
   - Immediately after saving `UserProfile`, computes three L2-normalized `384-d` embeddings via `@huggingface/transformers` stored as `Float[]` in PostgreSQL:
     - `backgroundEmbedding`: colleges, degrees, past companies, hometown, languages, clubs.
     - `projectEmbedding`: project summaries, non-routine tech stack, GitHub/OSS work.
     - `combinedEmbedding`: full candidate summary + target roles.
   - Finishing Step 2 (or clicking `"Use Sample Resume"`) triggers `POST /api/matches/recompute`, dynamically ranking founders across **all 12 sourced platforms** (YC India, Peak XV Surge, Accel Atoms, Antler India, YourStory Tech30, Inc42, Wellfound import, Product Hunt, GitHub OSS, HN Algolia, DPIIT/Tracxn, Peerlist/Cutshort) while displaying the `ProfilePreparingCube` (`6% -> 34% -> 62% -> 90% -> 100%`).
5. **Indian Profiler Step 1 & 2 Enhancements & 3 Sample Evaluator Personas:**
   - Step 1 captures **Hometown / State** (e.g., `Jaipur, Rajasthan`), **High School** (e.g., `DPS R.K. Puram`), **Spoken Languages** (`Hindi`, `Tamil`, `Telugu`, `Kannada`, `Marathi`, `Bengali` — for Nov 2026 shared non-English language matching!), and **Target Roles** (`Founding Engineer`, `Full-Stack Intern`, `Product Analyst`, `AI/ML Intern`).
   - Step 2 captures **Clubs, Hackathons & Communities** (`E-Cell`, `Avishkar Hyperloop`, `GSoC`, `AI Tinkerers`, `FOSS United`) with live badge extraction.
   - Built-in **3 Sample Evaluator Personas** (*Aarav Sharma — IIT Bombay / ex-Razorpay / WebRTC+Rust*, *Diya Nair — BITS Pilani / FinTech / ClickHouse*, *Rohan Verma — NIT Warangal / GSoC / RISC-V+ROS*) let reviewers test the Login -> Resume -> 12-Platform Ranking pipeline in `< 3 seconds`.

---

## 3. Codebase Placement & Implementation Blueprint

| File Path | Responsibility | Key Details |
| :--- | :--- | :--- |
| `src/app/app/profiler/page.tsx` | 3-step Profiler UI + `"What Mapped read"` rail | Cobalt `#0032ff` progress bar, `ProfilePreparingCube`, editable extracted chips |
| `src/app/api/profile/resume/route.ts` | `POST` PDF upload handler | `runtime = 'nodejs'`, 5 MB check, `unpdf` -> Ollama/Regex -> BGE-small -> Prisma upsert |
| `src/lib/resume/parsePdf.ts` | PDF text extraction wrapper | `unpdf` (`extractText(buf, { mergePages: true })`) with `pdf-parse` fallback |
| `src/lib/resume/extractProfile.ts` | Ollama structured JSON + regex fallback | Strict JSON schema via Ollama `format` + substring grounding check |
| `src/lib/normalization/indiaDictionary.ts` | Canonical Indian college/city/company/skill maps | Maps aliases -> canonical IDs + routine-skills blocklist |
| `src/lib/ai/embeddings.ts` | Singleton Transformers.js pipeline | `Xenova/bge-small-en-v1.5` (384-d), `{ pooling: 'mean', normalize: true }` |

---

## 4. Acceptance Criteria & Brownie-Point Upgrades

### Acceptance Criteria
- [ ] Uploading a real 1-2 page Indian student/engineer PDF resume (`<= 5 MB`) populates **"What Mapped read"** in `< 5s` (with Ollama) or `< 200ms` (deterministic fallback).
- [ ] Alias inputs (`IITB`, `BITS Goa`, `Bangalore`, `Bundl Technologies`) normalize cleanly to canonical IDs while preserving display labels.
- [ ] Scanned/empty PDFs return a clear `400` error message without crashing.
- [ ] Profile edits in `/app/profiler` automatically recompute `embedding384` and trigger `/api/matches/recompute`.

### "Get Selected at Any Cost" Brownie-Point Upgrades
1. **Live PII Safety Scrubbing:** Automatically redacts Indian Aadhaar (12-digit), PAN (`[A-Z]{5}[0-9]{4}[A-Z]`), and raw phone numbers before storing `resumeRawText` or sending text to any LLM prompt (OWASP LLM02).
2. **GitHub / Portfolio Link Extractor:** Parses `github.com/<user>` or `huggingface.co/<user>` URLs from the PDF annotations/text so cold emails can cite 1 real shipped project URL (`Proof of Work` rule).
3. **1-Click Sample Indian Resumes:** Built-in sample PDFs (e.g., *"IIT Bombay CS Junior"*, *"BITS Pilani FinTech Intern"*, *"NIT Warangal Tier-2 Builder"*) so evaluators can test the full pipeline in 2 seconds without hunting for a PDF.
