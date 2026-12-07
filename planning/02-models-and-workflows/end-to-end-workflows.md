# End-to-End Workflows & Data Flows

> This document traces every primary user and background workflow from raw candidate PDF ingestion through hybrid founder matching, grounded `[ai.connection]` drafting, safe Mailpit test-sending, and automated Day 7 / Day 14 / Day 21 follow-ups.

---

## 1. End-to-End Sequence Diagram

```mermaid
sequenceDiagram
    actor Candidate
    participant UI as Next.js 15 UI
    participant API as Next.js Route Handlers
    participant NLP as unpdf + Ollama + BGE-small
    participant DB as PostgreSQL 18 (Prisma)
    participant DNS as DNS MX / SMTP Verifier
    participant Mail as Mailpit (:1025) / Live SMTP

    Candidate->>UI: 1. Upload Resume PDF
    UI->>API: POST /api/profile/resume
    API->>NLP: Extract text (unpdf) -> JSON facts (Ollama) -> 384-d vector
    NLP-->>API: Canonicalized UserProfile + embedding384
    API->>DB: Upsert UserProfile + OutreachEvent(PROFILE_PARSED)

    Candidate->>UI: 2. Compute Indian Startup Matches
    UI->>API: POST /api/matches/recompute
    API->>DB: Fetch UserProfile + Startups + Founders (exclude isPastChat=true)
    API->>API: Stage 1 filter + Stage 2 Hybrid Ranker (Semantic + Rarity + Intent + Stage)
    API->>DB: Upsert MatchResult[] with matchedSignalsJson evidence spans

    Candidate->>UI: 3. Verify Founder Email
    UI->>API: POST /api/email-finder/verify
    API->>DNS: Generate permutations -> resolveMx -> catch-all probe -> RCPT TO
    DNS-->>API: Status (VALID/CATCH_ALL/UNKNOWN) + confidence (0..100)
    API->>DB: Update Founder emailConfidence & OutreachEvent(EMAIL_VERIFIED)

    Candidate->>UI: 4. Generate Grounded Draft
    UI->>API: POST /api/drafts/generate
    API->>NLP: Prompt Ollama ONLY for [ai.connection] using matchedSignalsJson
    NLP-->>API: 1-2 sentence hook
    API->>API: Entity Grounding Audit + Anti-Slop Linter
    API->>DB: Save EmailDraft (hallucinationPassed=true)

    Candidate->>UI: 5. Safe Test-Send & Schedule Cadence
    UI->>API: POST /api/outreach/send
    API->>Mail: Send via Mailpit (:1025) when safeModeEnabled=true
    Mail-->>API: smtpMessageId
    API->>DB: Set MatchResult(TEST_SENT, isPastChat=true) + schedule Day 7/14/21 OutreachEvents
```

---

## 2. Workflow 1: 3-Step `/app/profiler` -> Normalization -> `What Mapped read`

1. **Upload & Validation (Step 1 — `/app/profiler`):** User drops a PDF (`<= 5 MB`) matching `mpped.com`'s 3-step setup (`6% -> 34% -> 62% -> 90% -> 100%` Cobalt `#0032ff` progress bar). `POST /api/profile/resume` verifies `%PDF-` magic bytes and computes SHA-256 (`resumeFileHash`) to skip redundant parsing.
2. **Text Extraction (`unpdf`) & PII Scrubbing:** Extracts clean page-ordered text locally in Node.js 24 (`export const runtime = 'nodejs'`, fallback `pdf-parse`) and scrubs Indian phone numbers/PAN/Aadhaar before prompt logging (OWASP LLM02).
3. **Structured Fact Extraction (Ollama -> Deterministic Fallback):**
   - Sends bounded text to `localhost:11434` (`qwen2.5:7b-instruct`, `format` JSON schema, `temperature: 0`) returning canonical fields while user completes Step 2 (`City, state & high school`, `Nationality`, `Non-English Languages`) and Step 3 (`Activities & Open-Source / Projects` with live keyword highlight).
   - If Ollama is unavailable or times out (`> 12s`), deterministic regex/section-header extractors populate skills, college, and bullet projects cleanly while the **3x3 `ProfilePreparingCube`** animation runs.
4. **Indian Entity Normalization & Live `"What Mapped read"` Rail:** Maps raw strings via canonical dictionaries (`inst:iit_bombay`, `inst:bits_pilani`, `city:bengaluru`, `city:delhi_ncr`, `co:flipkart`, `co:razorpay`, `co:cred`) and displays extracted pills grouped under *From your resume* and *From your answers*.
5. **Local Embedding (`Xenova/bge-small-en-v1.5`):** Generates a normalized 384-d full vector + 3 facet vectors (`bio`, `career`, `stack`) and persists `UserProfile` + `OutreachEvent(PROFILE_PARSED)`.

---

## 3. Workflow 2: Two-Stage Hybrid Matching & Deduplication

Grounded in **LinkedIn Galene / Vespa** two-stage retrieval, **ColBERT** (`2004.12832`), **ConFit v1–v3** (`2401.16349`, `2502.12361`, `2605.09760`), **PJB** (`2603.17386`), **Cormack et al. (2009) RRF**, and **Robertson & Zaragoza (2009) IDF**:

1. **Past-Chats, Executive Hide & 14-Day Domain Cooldown Gate:**
   - Excludes `MatchResult.isPastChat = true` (including contacts imported via `/app/settings` **Add past chats** CSV).
   - Enforces `Startup.cooldownUntil > now()` so two co-founders at the same company are never pitched simultaneously.
   - Hides `Founder.isExecutiveHidden = true` (Growth/Decacorn C-suite) by default, prioritizing **Seed & Series A** founders (`15–25%` reply rate vs `<2%` at decacorns) while preserving selections across `/app/people` filter changes and letting **`Top N`** pick strictly uncontacted targets.
   - Filters out routine skills (`Python`, `React`, `SQL`, `Excel`) from surfacing as `[ai.connection]` hooks (`mpped Oct 2026`), while elevating **non-English languages**, **nationality/country ties**, niche clubs (`Avishkar Hyperloop`), and rare alumni overlaps.
2. **Stage 1 — Fast Deterministic & SQL Candidate Filtering (`< 15 ms`):**
   - Filters `Startup` rows by user preferences (`stage`, `city`, `sector`) and uses PostgreSQL 18 `GIN` + `pg_trgm` indexes on `techStack`, `hiringSignals`, and `educationTags` alongside 384-d `Xenova/bge-small-en-v1.5` cosine + **3-Facet MaxSim** (`bio`, `career`, `stack`) to select the Top-100 candidates.
3. **Stage 2 — Explainable Hybrid Re-Ranking (`< 25 ms`):**
   - **IDF Rarity Weighting:** Prevents generic traits (`React`, `Bengaluru`) from drowning out rare high-trust overlaps (`IIT Guwahati`, `ClickHouse`, `Razorpay`):
     $$\text{IDF}(a) = \ln\left(\frac{N - n(a) + 0.5}{n(a) + 0.5} + 1\right), \quad S_{\text{rare}}(U,F) = \sum_{a \in A(U)\cap A(F)} w_{\text{type}}(a)\cdot \text{IDF}(a)$$
     with social-trust weights: `past_company=1.5`, `alma_mater=1.4`, `niche_tech=1.2`, `domain=1.0`, `city=0.6`.
   - **Scale-Invariant Reciprocal Rank Fusion ($k=60$):**
     $$\text{RRF}_{k=60}(U,F) = \frac{0.40}{60 + r_{\text{dense}}(F)} + \frac{0.25}{60 + r_{\text{bm25}}(F)} + \frac{0.35}{60 + r_{\text{rare}}(F)}$$
   - **Composite Rank Score:**
     $$\text{FinalScore}(u,f) = 0.45 \cdot \widehat{\text{RRF}}_{k=60}(u,f) + 0.35 \cdot \text{RarityOverlap}(u,f) + 0.12 \cdot \text{StageReplyPrior}(f) + 0.08 \cdot \text{FreshnessHiring}(f)$$
     where `StageReplyPrior` prioritizes early teams (**Pre-Seed/Seed `1.0`** > **Series A `0.85`** > **Series B `0.60`** > **Growth `0.35`**).
4. **Diagnostic Evidence Persistence (`PJB` Pattern):** Stores `matchedSignalsJson` (`[Rare Alumni Match]`, `[Tech Stack Overlap]`, `[Hiring Fit]`) so UI badges and downstream AI prompts reference strictly verified DB facts.

---

## 4. Workflow 3: Zero-Cost Email Finding & Verification Waterfall

1. **Candidate Generation:** From `Founder.firstName`, `Founder.lastName`, and `Startup.domain`, generates prioritized corporate permutations (`{first}@{domain}`, `{first}.{last}@{domain}`, `{f}{last}@{domain}`, `{first}{l}@{domain}`).
2. **Pre-SMTP Hygiene:** Rejects known disposable domains (`disposable-email-domains`) and flags generic role mailboxes (`info@`, `careers@`, `hello@`).
3. **DNS MX Lookup:** Uses Node `dns.resolveMx(domain)` to confirm active mail servers (`Google Workspace`, `Microsoft 365`, `Zoho Mail`, etc.) and records `mxHost`.
4. **Catch-All & `RCPT TO` Probe (Rate-Limited):**
   - Opens a raw TCP/SMTP check (`EHLO` -> `MAIL FROM` -> `RCPT TO` with `random-probe-xyz@domain` first to detect catch-all servers, then candidate permutations), never issuing `DATA`.
   - Enforces per-domain throttling (max 1 probe / 2 seconds) and cleanly falls back to `UNKNOWN` (`MX_VERIFIED` confidence) if Port 25 is firewalled locally.

---

## 5. Workflow 4: Grounded Drafting (`[ai.connection]`) & 4-Layer Guardrail Gate

Grounded in **LaMP** (`2304.11406`), **LongLaMP** (`2407.11016`), **PersonaMail** (`2602.17340`), **PersonalLLM** (`2409.20296`), **FActScore** (`2305.14251`), **MiniCheck** (`2404.10774`), **CoVe** (`2309.11495`), **FACTS Grounding** (`2501.03200`), and **Anti-Slop Research** (`2606.12073`):

1. **Layer 1 — Allowed Grounding Context (AGC) + Profile-RAG (`LaMP`):** Retrieves only the **Top-2 matching resume projects/bullets** plus normalized `matchedSignalsJson` inside `<untrusted_context>` delimiters (OWASP LLM01 isolation), plus up to 2 saved user `styleExemplars` (`PersonalLLM`).
2. **Layer 2 — Constrained `[ai.connection]` Prompt (`qwen2.5:7b-instruct`):** Fills `{{user.*}}`, `{{founder.*}}`, and `{{startup.*}}` template tokens deterministically, and prompts Ollama (`temperature: 0.1`, strict JSON `format`) **only** for the `<= 22–35` word `[ai.connection]` slot under explicit `PersonaMail` tone presets (`Founder-Direct`, `Alumni-Warm`, `Operator-Metrics`).
3. **Layer 3 — Entity-Whitelist Audit + Anti-Slop Linter + Optional NLI Critic:**
   - **FActScore / CoVe Entity Audit (`< 1 ms`):** Verifies every proper noun, college, company, funding stage, and numeric metric appears in `AGC` / `UserProfile` / `Founder` / `Startup` DB records.
   - **Anti-Slop Linter (`< 2 ms`):** Enforces `Subject 3–8 words`, `Body 65–120 words` (`LongLaMP`), `<= 1` `!`, `<= 1` `—`, zero attachments on Touch 1, and blocks cliché phrases (`"hope this email finds you well"`, `"delve"`, `"synergy"`, `"leverage"`, `"game-changer"`, `"revolutionize"`).
   - **Optional `MiniCheck` Entailment:** Lightweight `llama3.2:3b` `SUPPORTED | UNSUPPORTED` check when latency allows.
4. **Layer 4 — Fail-Closed Deterministic Fallback:** If Layer 3 rejects or Ollama is offline, deterministically formats the highest-IDF `matchedSignalsJson` bridge (`0%` hallucination guarantee, `< 50 ms`).

---

## 6. Workflow 5: Safe Test-Send, `/app/inbox` Split-Pane, `/app/pipeline`, `/app/meetings` & Analytics

1. **Split-Pane `/app/inbox` & Safe Test-Send (`Aptos 12pt`):**
   - Left pane displays recipient chip, Subject, `Aptos 12pt` body with `[ai.connection]` highlighted in Cobalt tint (`rgb(0 50 255 / 18%)`), toggleable resume attachment pill, default signature (`Best,\n[First Name]`), **`Email me a copy`** self-preview, **`Send now`**, and **`Schedule send`** (with final confirmation modal).
   - Right pane (`236px`–`440px`) displays alumni cap badge, primary connection pill (`+N`), grouped **Experience** timeline rail, and **Education** cards.
   - By default (`UserProfile.safeModeEnabled = true`), `POST /api/outreach/send` delivers through **Mailpit** (`localhost:1025`, UI `http://localhost:8025`) with zero real-world send risk.
   - Live SMTP requires explicit opt-in (`ENABLE_LIVE_SMTP`), pre-flight DNS SPF/DKIM/DMARC check, **30–50/day/mailbox** cap (`10–15/day` warmup), **180–420s randomized send jitter** inside `09:30–17:30 IST`, next-weekday retry on transient failure, **RFC 8058 One-Click Unsubscribe** headers, and an automatic **1.5% hard bounce circuit breaker** (`PAUSED_BOUNCE_GUARD`) plus bounce domain/address blocklisting.
2. **Pipeline Kanban, Add Past Chats & Unified Meetings (`/app/pipeline`, `/app/meetings`, `/app/analytics`):**
   - Sending transitions `MatchResult.pipelineStage` -> `TEST_SENT` (or `SENT`), flips `isPastChat = true`, sets `Startup.cooldownUntil = now + 14 days`, and logs an immutable `OutreachEvent`.
   - Uploading CSV/names in `/app/settings` (`Add past chats`) marks matching founders `Completed`, pulls scheduled drafts back to Drafts, and saves unmatched rows in `PastChatEntry` for future imports.
   - `/app/meetings` pairs meeting time, link, preserved notes, and a linked thank-you email draft in one detail drawer; `/app/analytics` renders the daily activity heatmap and `Leads -> Sent -> Replied` funnel.
3. **Day 7 / Day 14 / Day 21 Follow-Up Engine (with Founder-Fast Toggle):**
   - Queues 3 threaded follow-up `OutreachEvent` rows at `+6d/+7d/+7d` (`Day 1 -> 7 -> 14 -> 21`, or optional `Day 1 -> 4 -> 11 -> 21` Founder-Fast toggle) inside `09:30–17:30 IST`. Each newly drafted follow-up replaces any previous unsent one, stops immediately when moved out of `Contacted` or `They replied` is clicked (and restarts if a booked meeting is canceled), enforces the **No-Repeat Rule**, and threads via `In-Reply-To` + `References`.
