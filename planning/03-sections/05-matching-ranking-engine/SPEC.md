# Section 05 — Two-Stage Matching & Rarity-Weighted Ranking Engine (`SPEC.md`)

> **Routes & APIs:** `/app/people`, `POST /api/matches/recompute`, `GET /api/matches`  
> **Primary Goal:** Rank Indian startup founders for a specific candidate using an **explainable, research-backed Two-Stage Hybrid Retrieval + IDF Rarity-Weighted Re-Ranking** pipeline (zero paid embeddings, `< 50 ms` recompute).

---

## 1. What `mpped.com` Did in This Section (Verified REA)

From `whats-new-october-2026.html`, `whats-new-november-2026.html`, and `412029218287825e.css`:
1. **Ranked Directory Table (`/app/people`):** Columns `Rank`, `Person`, `Role`, `Firm`, `Location`, `Connection` (+ count pill `+2`). Active row `#e9edff` with `3px solid #0032ff` left bar.
2. **Rarity Weighting (Nov 2026):** Shared **non-English languages** and **nationality/global school ties** count as connections, with **rarer ties weighted higher** than common ones.
3. **Quality Fixes (Oct 2026):**
   - University alias normalization (different names for the same school).
   - **Routine skills stopped counting** as connection reasons (e.g., generic Excel/Python/SQL).
   - **Executives hidden by default.**
   - **`Top N` selects only from uncontacted people**; selections persist across filter changes.
4. **Right Profile Context Sidebar:** Alumni cap badge (`"This person also went to IIT Bombay"`), primary connection pill (`• Avishkar Hyperloop [+2]`), grouped **Experience** vertical timeline, and **Education** cards.

---

## 2. What We Build for Indian Startups & Founders

### 2.1 Stage 1 — Fast Recall & Suppression Funnel (LinkedIn Galene / Google Two-Stage Pattern)
1. **Hard Suppression Filters (SQL):**
   - Exclude `MatchResult.isPastChat = true` ("Add past chats" deduplication).
   - Exclude founders whose `Startup.cooldownUntil > now()` (14-day co-founder domain cooldown).
   - Exclude `EmailBlocklist` / `OPTED_OUT` / `BOUNCED` targets.
   - Default filter hides `GROWTH` decacorn executives (`isExecutiveDefaultHidden = true`) unless toggled.
2. **Tri-Signal Stage-1 Recall (Top 100 Candidates):**
   - **Dense Vector Recall:** Cosine similarity between `UserProfile.embedding384` and `Founder.embedding384` using **`Xenova/bge-small-en-v1.5`** (384-d, 33.4M params, 512 tokens, MTEB ~62.17; `2309.07597`). Scored in Node.js V8 in `< 1 ms` for 1,000 rows (`Float[]` in PostgreSQL 18).
   - **Lexical / BM25 + `pg_trgm` Recall:** Tokenized overlap across normalized colleges, past companies, niche tech stack, projects, and `Startup.summary`.
   - **Deterministic Attribute Overlap:** Exact canonical set intersection $A(U) \cap A(F)$ after excluding routine skills (`Python`, `React`, `SQL`, `AWS`, `Excel`).

### 2.2 Stage 2 — Explainable Hybrid Re-Ranking (RRF + IDF Rarity + Stage Reply Prior)
Combining Cormack et al. (2009) **Reciprocal Rank Fusion ($k=60$)**, Robertson-Zaragoza (2009) **BM25/IDF**, and `ConFit`/`PJB` diagnostic transparency (`2605.09760`, `2603.17386`):

1. **Corpus-Level IDF Rarity Score ($S_{\text{rare}}$):**
   $$\text{IDF}(a) = \ln\left(\frac{N - n(a) + 0.5}{n(a) + 0.5} + 1\right)$$
   $$S_{\text{rare}}(U, F) = \sum_{a \in A(U) \cap A(F)} w_{\text{type}}(a) \cdot \text{IDF}(a)$$
   With calibrated attribute type weights (`past_company = 1.5`, `alma_mater = 1.4`, `high_school_club = 1.4`, `language = 1.3`, `niche_tech = 1.2`, `domain = 1.0`, `city = 0.6`).
   *Result:* Sharing `Avishkar Hyperloop` or `Razorpay` or `Tamil` outscores sharing `Bengaluru` or `React` by 5–10x.
2. **Weighted RRF + Enterprise Prior Fusion:**
   $$\text{RRF}_{k=60}(U, F) = \frac{0.40}{60 + r_{\text{dense}}} + \frac{0.25}{60 + r_{\text{bm25}}} + \frac{0.35}{60 + r_{\text{rare}}}$$
   $$\text{FinalScore}(U, F) = 0.45 \cdot \widetilde{\text{RRF}}_{k=60} + 0.35 \cdot \widetilde{S}_{\text{rare}} + 0.12 \cdot \text{StageReplyPrior}(F) + 0.08 \cdot \text{FreshnessHiring}(F)$$
   Where `StageReplyPrior` boosts `PRE_SEED` / `SEED` (`1.0`) and `SERIES_A` (`0.85`) over `GROWTH` (`0.25`) because Seed/Series A founders read their own inbox and reply 5–10x more often.
3. **Diagnostic `matchedSignalsJson` Output (PJB Pattern):**
   Every `MatchResult` persists exact evidence spans (`{ type, token, rarityWeight, userEvidence, founderEvidence }`), directly feeding both the UI pills (`• IIT Madras [+2]`) and the `[ai.connection]` Allowed Grounding Context!
4. **Optional Top-15 Local LLM Reasoner (`ConFit v3` Pattern):**
   When Ollama is running and user requests deep re-rank explanations, `qwen2.5:7b-instruct` generates 1-line role-fit diagnostics for the Top 15 matches only.

### 2.3 `/app/people` Directory UX Parity
- Filter bar: `Stage` (Seed & Series A default), `Sector` (`AI/Infra`, `FinTech`, `SaaS`, `Consumer`, `DeepTech`), `City` (`Bengaluru`, `Delhi NCR`, `Mumbai`, `Chennai`, `Hyderabad`, `Jaipur`), `Program` (`YC`, `Surge`, `Accel Atoms`, `Antler`), `Show Growth Executives` toggle, and fuzzy search (`Fuse.js` + `pg_trgm`).
- Persistent multi-select checkboxes across filter changes + **`Select Top N (Uncontacted)`** quick-action (`Top 10`, `Top 25`, `Top 50`) + `"Generate Batch Drafts ->"` CTA.

---

## 3. Codebase Placement & Implementation Blueprint

| File Path | Responsibility | Key Details |
| :--- | :--- | :--- |
| `src/lib/matching/rarityWeights.ts` | Corpus IDF calculator & attribute weight table | Computes `IDF(a)` across all `Founder` rows; excludes routine skills blocklist |
| `src/lib/matching/hybridRanker.ts` | Stage-1 filter + Stage-2 RRF/Rarity/Stage scoring | Pure TypeScript V8 cosine + BM25 + RRF(`k=60`) + `StageReplyPrior` |
| `src/lib/matching/explainMatch.ts` | Generates `matchedSignalsJson` evidence objects | Produces ranked connection chips + `[ai.connection]` evidence payload |
| `src/app/api/matches/recompute/route.ts` | Recomputes & upserts `MatchResult` rows | Preserves existing `pipelineStage` & `isPastChat` flags |
| `src/app/app/people/page.tsx` | Ranked directory table + right profile sidebar | Cobalt `#0032ff` active border, `tabular-nums`, `Select Top N Uncontacted` |

---

## 4. Acceptance Criteria & Brownie-Point Upgrades

### Acceptance Criteria
- [ ] Recomputing rankings across 66+ startups / 120+ founders completes in `< 100 ms` with zero external API calls.
- [ ] A candidate sharing `IIT Madras` + `Tamil` + `Rust` ranks higher than a candidate sharing only `Bengaluru` + `Python`.
- [ ] `Python`, `SQL`, and `React` never appear as the primary `Connection` pill in `/app/people`.
- [ ] `Select Top N` skips any founder already in `SENT`, `REPLIED`, `MEETING_BOOKED`, or `isPastChat = true`.

### "Get Selected at Any Cost" Brownie-Point Upgrades
1. **Interactive "Why #1?" Score Breakdown Popover:** Clicking the numeric score (`89.2`) on any founder row opens a transparent mini-waterfall showing `Dense Semantic (0.86)` + `IDF Rarity (0.94: IIT Bombay)` + `Hiring Intent (0.90)` + `Seed Reply Prior (1.0)` — proving our matching is explainable, not black-box magic!
2. **Non-English Language & Hometown Boost Toggle:** Highlights rare Indian regional ties (`Jaipur`, `Kochi`, `Marathi`, `Telugu`) per `mpped.com` Nov 2026 release.
3. **Offline Deterministic Parity:** If ONNX weights are absent, degrades seamlessly to BM25 + `Fuse.js` + IDF Rarity (`0.40 BM25 + 0.40 Rarity + 0.20 Stage/Hiring`) with zero errors.
