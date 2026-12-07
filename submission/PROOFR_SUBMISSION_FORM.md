# Proofr Tech Internship | Assignment Submission (SignalDesk)

> **Pre-Submit Checklist (Verify Before Clicking Submit):**
> - [ ] **Email check:** Confirm whether your original Proofr application used `maheshwaramrohith2157@gmail.com` (correct spelling on resume) or `maheshwarmrohith2157@gmail.com` (typo seen in your pasted draft — missing `a` after `w`). Use the exact email you applied with.
> - [ ] **Methodology Google Doc:** Import `submission/METHODOLOGY_GOOGLE_DOC.html` into Google Docs, set sharing to *"Anyone with the link can view"*, and paste the public URL into Field 10.
> - [ ] **Hours spent:** Replace `[FILL YOUR EXACT HOURS — verify honestly before submitting]` in Field 17 with your true hour count.
> - [ ] **Personal show/protagonist fields:** Replace every `[FILL YOUR OWN PERSONAL SHOW / PROTAGONIST]` placeholder in Fields 18–20 with your genuine answers.

---

## 1. Full name
```text
Maheshwaram Rohith
```

## 2. Email
```text
maheshwaramrohith2157@gmail.com
```
> **Double-check:** Your resume lists `maheshwaramrohith2157@gmail.com`, whereas an earlier pasted draft had `maheshwarmrohith2157@gmail.com` (missing `a`). Submit whichever spelling matches your original Proofr application.

## 3. Phone / WhatsApp number
```text
+91 83330 35340
```

## 4. College / university
```text
Anurag University
```

## 5. Year of study or graduation year
```text
2028
```
*(B.Tech Artificial Intelligence & Machine Learning, Anurag University, 2024 – May 2028 expected)*

## 6. LinkedIn profile URL
```text
https://www.linkedin.com/in/rohith-maheshwaram-b2777531a/
```

## 7. GitHub profile URL
```text
https://github.com/rohith2157
```

## 8. Link to your tool
```text
https://signaldesk-brown.vercel.app
```

## 9. GitHub repository link
```text
https://github.com/rohith2157/signaldesk
```

## 10. Link to your methodology Doc
```text
[PASTE PUBLIC GOOGLE DOC LINK AFTER IMPORTING submission/METHODOLOGY_GOOGLE_DOC.html]
```

---

## 11. How did you build your startup database? (Sourcing, live discovery, selection rubric, and counts)

SignalDesk's startup database is stored in PostgreSQL 18.1 (`Startup` and `Founder` models in `prisma/schema.prisma`) and combines a curated Indian startup seed (`src/lib/startup-sync.ts`) with two live discovery pipelines (`src/lib/startup-sync.ts` and `src/lib/live-discovery.ts`):

1. **Curated Baseline (`src/lib/startup-sync.ts`):**
   - Contains **34 curated real Indian startups** and **48 curated real Indian founders** (`CURATED_INDIAN_STARTUPS`), spanning DevTools, AI/Infra, FinTech, SaaS, Consumer, and DeepTech (including Keploy, Composio, HyperVerge, Dyte, Testsigma, Portkey, VideoSDK, PlayShifu, Sarvam AI, Bolna AI, Smallest.ai, Setu, Juspay, Yellow.ai, Appsmith, Groww, Zepto, Hasura, Neysa, 100ms, Sprinto, Dodo Payments, Krutrim, Ultrahuman, Smallcase, Razorpay, Postman, BrowserStack, Ather Energy, DevRev, Darwinbox, Ozonetel, Kodo, and Pixis).
   - Zero synthetic or placeholder entities exist in the database; `syncIndianStartups` explicitly purges any legacy placeholder slugs before upserting.

2. **Live Ecosystem Sync (`syncIndianStartups` in `src/lib/startup-sync.ts`):**
   - Queries **Y Combinator OSS India** (`https://yc-oss.github.io/api/companies/all.json`, filtering for India/Bengaluru/Mumbai/Hyderabad/Delhi/Gurugram, up to 20 matches) and **Hacker News Algolia** (`https://hn.algolia.com/api/v1/search` for Launch HN / Show HN India stories), deduplicating by normalized root `domain` (`citext` unique).
   - In our verified `BENCHMARK_REPORT.md` database (`mapped_india`), this produced **50 real Indian startups** (`34` curated + `16` live `yc-oss/api` India startups), **64 real founders**, **80 canonical entities**, and **6 email templates**.

3. **Per-Candidate Real-Time Live Discovery (`src/lib/live-discovery.ts`):**
   - On every resume upload (`POST /api/profile/resume`), `discoverLiveStartupsForCandidate` queries **Hacker News Algolia** (`hn.algolia.com/api/v1/search_by_date`) and **GitHub Search** (`api.github.com/search/repositories`) in parallel (`1,500 ms` timeout each) using the candidate's actual city and top niche tech/skill.
   - It filters out social/aggregator domains (`BLOCKED_DISCOVERY_DOMAINS` such as `github.com`, `linkedin.com`, `x.com`, `ycombinator.com`, `vercel.app`), deduplicates against existing `Startup.domain` rows, embeds 3-facet 384-d vectors, and persists up to 4 fresh live startups with MX-patterned founder contacts.

4. **Selection Rubric & Ranking Alignment (`src/lib/matcher.ts` & `src/lib/canonical-entities.ts`):**
   - **Reachability & Stage Bias:** Prioritizes Pre-Seed, Seed, and Series A startups (`STAGE_PROPENSITY`: `PRE_SEED: 1.0`, `SEED: 1.0`, `SERIES_A: 0.85`, `BOOTSTRAPPED: 0.8`, `SERIES_B_PLUS: 0.5`, `GROWTH: 0.25`) with active `isHiringSignal` and `seniorityTier === 1` decision-makers (Founders/CEOs/CTOs), while marking late-stage/decacorn executives with `isExecutiveHidden: true` so candidates can collapse them behind a UI toggle.
   - **Provenance & Normalization:** Every startup tracks `sourceName`, `sourceBadges[]`, `sourceUrl`, `ycSlug`, `githubOrg`, and `hnThreadId`. Indian university/city/company aliases are normalized via `canonical_entities` (`src/lib/canonical-entities.ts`) while excluding `ROUTINE_SKILLS` (`python`, `react`, `sql`, `aws`, etc.) from inflating rarity scores.

---

## 12. How do you find and verify founder emails, and what is your cost per 1,000 founders?

SignalDesk replaces paid enrichment/verification APIs with a **5-stage local waterfall** implemented in `src/lib/email-verifier.ts` (`POST /api/email-verify`):

1. **Stage 0 — Public GitHub Commit Patch (`lookupGithubCommitEmail`):**
   - When a founder has a `githubHandle`, runs a 2-step lookup in parallel with DNS MX (`1,200 ms` timeout each): fetches `api.github.com/users/{handle}/events/public?per_page=10`, locates the latest `PushEvent`, fetches `/repos/{owner}/{repo}/commits/{head}.patch`, and parses the `From:` author email while strictly rejecting `noreply.github.com`, `noreply`, and disposable domains (`GITHUB_COMMIT_VERIFIED`, confidence `94–98`).

2. **Stage 1 — Local Syntax & Disposable/Role Hygiene (`< 1 ms`):**
   - Checks the domain against the `CC0-1.0` `disposable-email-domains` package (`DISPOSABLE`, confidence `5`) and flags generic role prefixes (`info@`, `support@`, `hello@`, `careers@`, `jobs@`, `hr@`, `team@`, `admin@`, etc.).

3. **Stage 2 — DNS MX Lookup (`resolveMxWithTimeout`):**
   - Resolves MX records via `node:dns/promises` (`resolveMx`, `1,200 ms` timeout) sorted by lowest priority and identifies the mail provider (`Google Workspace`, `Zoho Mail`, `Microsoft 365`, `ImprovMX`, `Proton Mail`, `Amazon SES`). Domains with no MX record are marked `INVALID_DOMAIN` (confidence `15`).

4. **Stage 3 — Indian Founder Pattern Generation (`generateFounderEmailCandidates`):**
   - Prefers verified GitHub commit or curated public emails first; otherwise generates stage-ordered permutations against `Startup.domain`: `{first}@{domain}` first for early-stage (`PRE_SEED`/`SEED`/`SERIES_A`) teams, followed by `{first}.{last}@{domain}`, `{f}{last}@{domain}`, `{f}.{last}@{domain}`, and `{first}{l}@{domain}` (reordering `{first}.{last}@{domain}` first for later-stage companies).

5. **Stage 4/5 — TCP Port 25 `RCPT TO` + Catch-All Probe (`probeSmtpRcptTo`) & Honest Cloud Fallback:**
   - Attempts a raw `node:net` TCP Port 25 handshake (`HELO` -> `MAIL FROM` -> `RCPT TO` -> `QUIT`, never `DATA`, `800 ms` timeout), plus a `700 ms` probe to a nonexistent address to detect catch-all domains:
     - `250/251` on non-catch-all -> `SMTP_VERIFIED` (confidence `95`)
     - `250/251` on catch-all -> `CATCH_ALL` (confidence `78`)
     - `550`/SMTP reject -> `INVALID` (confidence `25`)
     - `450/451/421` -> greylisted
   - **Port 25 Cloud Block Honesty:** Outbound TCP Port 25 is firewalled on consumer ISPs and cloud/serverless platforms (including Vercel, AWS, GCP, and Azure). Instead of crashing or faking verified badges, `verifyFounderEmail` detects the unreachable Port 25 socket and degrades honestly to **`MX_VERIFIED_PATTERN`** (confidence `86` for Google Workspace/Zoho Mail, `80` for other valid MX, `90` for curated public emails, `95` for GitHub commit emails), storing `mxHost`, `isCatchAll`, `smtpCheckDetail`, and the full trace in PostgreSQL (`Startup` caches `mxHost` and `isCatchAllDomain` to avoid re-probing co-founders).

### Cost per 1,000 Founders & Scaling Analysis
- **Current Cost (Local & Vercel/MX+GitHub Mode): `$0.00 / 1,000 founders`** (`costUsd: 0.0` returned by `POST /api/email-verify`). Zero paid APIs vs. `$3.90–$12.90 / 1,000` for MillionVerifier/ZeroBounce/Hunter or `$49–$185+ / 1,000` for Apollo/Clay.
- **Scaling Cost (Production Full Port 25 `RCPT TO`):** At higher volume, running the exact same Node `probeSmtpRcptTo` worker on a Port-25-open VPS with clean rDNS/PTR (e.g., Hetzner CX22 `€3.79/mo` or Contabo `$5.28/mo`) costs **~$0.50–$6.00 / 1,000 founders** amortized, while domain-level MX/catch-all caching in PostgreSQL eliminates redundant probes across co-founders at the same startup.

---

## 13. What AI tools did you use, and how?

1. **Antigravity (AI Coding & Research Agent):**
   - Used during development to design the system architecture, implement the Next.js 15 / Prisma / PostgreSQL 18 codebase, write and run the 4-run verification suite (`scripts/benchmark-resumes.ts`), and audit Chrome headless E2E & Mailpit MIME threading.

2. **Ollama `qwen2.5:3b-instruct` (Local Open-Source LLM, `2.1 GB` Q4_K_M GGUF at `127.0.0.1:11434`):**
   - **Resume Fact Extraction (`src/lib/ai/extract-profile.ts`):** Runs with `format: "json"`, `temperature: 0`, `keep_alive: "15m"`, and a `45,000 ms` timeout. Before calling Ollama, `scrubPiiForLlm` redacts Indian phone numbers, PAN, and Aadhaar IDs (OWASP LLM02), wraps resume text in `<untrusted_context>` fences against prompt injection, and validates every extracted LLM field against the source text via `isGroundedInText`.
   - **Grounded `[ai.connection]` Bridge Synthesis (`src/lib/ai/draft-generator.ts`):** Strictly restricted to writing **one 15–28 word peer-engineer bridge sentence** in JSON (`{"aiConnection": "..."}`, `temperature: 0.2`) using only verified facts (`topSharedTies`, `candidateFacts`, `founder`, `startup`). Every output passes `auditConnectionSentence` (11–36 words, `FActScore`-style proper-noun and metric grounding against `groundingCorpus`, plus `SLOP_REGEX` / `BANNED_PHRASES` banning `!`, `—`, `"delve"`, `"synergy"`, `"leverage"`, etc.), with 1 automatic audit-guided retry. Verified in `BENCHMARK_REPORT.md` Run 2: **9/10 live `OLLAMA` drafts** (`5/5` Rohith, `4/5` Dheeraj + `1` fail-closed fallback) with **100% FActScore & Anti-Slop pass rate**.

3. **Deterministic Extractors & Fail-Closed Fallbacks:**
   - `extractCandidateProfile` runs a deterministic regex + `normalizeSpacedHeaders` + `matchCanonicalEntities` extractor in `< 45 ms` (`43.65 ms` Rohith, `6.76 ms` Dheeraj), used both as the instant onboarding baseline (`skipOllama: true` in `POST /api/profile/resume`) and as a fail-closed fallback if Ollama times out or is offline.
   - `buildDeterministicBridge` (`src/lib/ai/draft-generator.ts`) generates grounded slot-filled `[ai.connection]` sentences in `2.36–3.85 ms` when Ollama is unavailable or rejected by the audit—guaranteeing **0% hallucinated claims** (`100%` FActScore & Anti-Slop pass rate in `BENCHMARK_REPORT.md`).

4. **Local 384-d Dense Embeddings (`@huggingface/transformers` + `Xenova/bge-small-en-v1.5`, `q8` ONNX):**
   - `src/lib/embeddings.ts` computes 384-d L2-normalized vectors across 4 fields (`vecCombined`, `vecTechnical`, `vecDomain`, `vecPersonal`) locally in ONNX (`1,729.71 ms` cold warmup, `137.04 ms` warm 3-facet in `BENCHMARK_REPORT.md`), scored via 3-facet `dotCosine` (`0.5 * technical + 0.3 * domain + 0.2 * personal`) inside `computeMatchesForUser` (`src/lib/matcher.ts`) alongside IDF rarity overlap (`weight * ln(1 + N / (1 + df))`), lexical BM25-proxy, hiring intent, stage propensity, and `RRF(k=60)`. Includes a deterministic 384-d feature-hashing fallback (`deterministicEmbed384`) when `VERCEL === "1"` or `DISABLE_LOCAL_ONNX === "true"`.

---

## 14. What is your tech stack?

- **Frontend & Full-Stack Framework:** Next.js `15.5.29` (App Router, Turbopack), React `19.3.1`, TypeScript `5.9.3`, Tailwind CSS `4.3.5` (`@tailwindcss/postcss`), Lucide React `1.88.0`.
- **Interactive UI Modules:** `@tanstack/react-table` `9.3.1` + `@tanstack/react-virtual` `3.14.32` (virtualized founder directory), `@dnd-kit/core` `6.3.1` + `@dnd-kit/sortable` `10.0.0` (CRM Kanban pipeline), `@tiptap/react` + `@tiptap/starter-kit` `3.35.2` (rich email editor with Cobalt `[ai.connection]` highlight spans).
- **Backend, Auth & Parsing (`runtime = "nodejs"`):** 22 typed API routes + 17 Next.js pages, `zod` `4.6.7`, `node:crypto` (`scryptSync` + `timingSafeEqual` + HMAC-SHA256 `mapped_session` cookies), `unpdf` `3.0.0` (Node PDF parsing), `fast-xml-parser` `5.12.1`, `fuse.js` `7.5.0`, `robots-parser` `3.1.2`.
- **Database & Schema (`prisma/schema.prisma`):** PostgreSQL `18.1` (`pg_trgm`, `unaccent`, `citext` extensions) + Prisma ORM `6.19.3` (`binaryTargets: ["native", "rhel-openssl-3.0.x"]`) across **13 models** (`CanonicalEntity`, `User`, `UserProfile`, `Startup`, `Founder`, `MatchResult`, `EmailTemplate`, `EmailDraft`, `OutreachEvent`, `PastChatEntry`, `Meeting`, `UsageLedger`, `SuppressedEmail`).
- **AI, Embeddings & Async Worker:** `@huggingface/transformers` `4.3.2` (`onnxruntime-node`, `Xenova/bge-small-en-v1.5` 384-d), Ollama `qwen2.5:3b-instruct`, `tsx` `4.23.15` + `concurrently` `10.1.0` running `src/worker/scheduler.ts` (`FOR UPDATE SKIP LOCKED` atomic queue claiming, `09:30–17:30` IST jittered send windows, Day 7/14/21 RFC 2822 `In-Reply-To`/`References` follow-ups).
- **Email & Deployment:** `node:dns/promises` + `node:net` + `disposable-email-domains` `1.0.62`, `nodemailer` `10.6.4`, local Mailpit (`127.0.0.1:1025` SMTP / `:8025` Web UI via `docker-compose.yml`, with PostgreSQL Cloud Safe-Send Sandbox fallback when `VERCEL === "1"`), deployed on Vercel (`vercel.json`: `sin1` Singapore region, `maxDuration: 30` on `src/app/api/profile/resume/route.ts` and `src/app/api/startups/sync/route.ts`).

---

## 15. Future vision as founder

My goal as a founder is to build **high-trust, zero-bloat AI and developer infrastructure** where verification, determinism, and unit economics are first-class engineering constraints rather than afterthoughts. Across projects like **SignalDesk** (zero-API-cost grounded founder outreach), **BugZero** (deterministic ~15 ms self-healing QA selectors before touching a VLM), and **CodeVocado** (LoRA-tuned local Phi-3 + RAG for MSMEs), the pattern I care about most is replacing expensive, hallucination-prone SaaS wrappers with hybrid systems: deterministic pipelines and local ONNX/small-LLM models doing 90% of the heavy lifting, with strict audit gates on every generative step. Long-term, I want to scale products that give students, indie builders, and lean engineering teams across India and globally enterprise-grade leverage at near-zero marginal cost.

---

## 16. Portfolio / links

- **Portfolio Website:** https://rohithprofile.github.io/
- **GitHub Profile:** https://github.com/rohith2157
- **SignalDesk Repository:** https://github.com/rohith2157/signaldesk
- **Live SignalDesk App:** https://signaldesk-brown.vercel.app
- **Hugging Face:** https://huggingface.co/rohith2157
- **X (Twitter):** https://x.com/MaheshwaramRhit
- **Instagram:** https://www.instagram.com/ro_0hittt/

**Selected Verified Projects (from Resume):**
- **BugZero — Autonomous QA Platform** (`React, Express, FastAPI, Playwright, PostgreSQL, Redis, Neo4j`): 6 specialized BFS Playwright agents running accessibility (`axe-core`, WCAG 2.1), Core Web Vitals, visual-regression, and functional audits in one pass; `~15 ms` deterministic self-healing selectors at `$0` LLM cost + optional NVIDIA Eagle2-2B VLM on HF ZeroGPU.
- **Veritas — Document Originality Platform** (`React 19, Spring Boot 3 / Java 21, FastAPI, PostgreSQL`): Microservice plagiarism detection platform using n-gram winnowing fingerprints, matrix similarity, and a side-by-side React diff inspector.
- **WasteVision AI** (`TensorFlow, MobileNetV2, TFLite, OpenCV, Streamlit`): Two-phase transfer learning on MobileNetV2 (`93.4%` accuracy across 7 waste classes) exported to a `10 MB` TFLite model running at `30+ FPS` on webcam feed.
- **Hospital WhatsApp Automation** (`React, Vite, Flask, n8n, Meta WhatsApp Business API, PostgreSQL`): End-to-end patient booking, rescheduling, and 24-hour reminders via an n8n webhook -> Flask state-machine -> PostgreSQL loop.
- **AI Diabetes Risk Predictor** (`React / TypeScript, Flask, Supabase, scikit-learn`, live on Vercel): Random Forest + Logistic Regression ensemble (`73.9%` accuracy on 768 patient records, `< 3s` end-to-end).
- **Experience:** AI/ML Intern at **CodeVocado** (Oct 2025 – Jan 2026: LoRA-fine-tuned Microsoft Phi-3 served via Ollama + RAG for MSMEs, 5 languages, JWT multi-role auth) & **Viswam AI — Summer of AI** (`Meta × Swecha × IIIT Hyderabad`, 2025).

---

## 17. Approximate hours spent
```text
[FILL YOUR EXACT HOURS — verify honestly before submitting]
```

---

## 18. What is a show you like?
```text
[FILL YOUR OWN PERSONAL SHOW / PROTAGONIST]
```

## 19. Who is your favourite protagonist?
```text
[FILL YOUR OWN PERSONAL SHOW / PROTAGONIST]
```

## 20. Your top three shows?
```text
[FILL YOUR OWN PERSONAL SHOW / PROTAGONIST]
```

## 21. Anything else?
*Optional personal note (edit or keep alongside your personal show note if desired):*
```text
[FILL YOUR OWN PERSONAL SHOW / PROTAGONIST — or remove this bracket if you only want the SignalDesk note below]

SignalDesk is live at https://signaldesk-brown.vercel.app (GitHub: https://github.com/rohith2157/signaldesk) and every benchmark in BENCHMARK_REPORT.md was run end-to-end against real Indian startups and founders: 0 TypeScript errors, clean Next.js 15 production build, 20/20 atomic FOR UPDATE SKIP LOCKED worker claims in 662.56 ms (0 duplicates), 100% FActScore & Anti-Slop pass rates across deterministic and live Ollama qwen2.5:3b-instruct runs, and $0.00/1,000 founder email verification. Excited to bring this same first-principles execution speed to Proofr.
```
