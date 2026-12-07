# SignalDesk — Verified 4-Run Two-Resume & Stranger-Resume QA Report

**Repository:** `C:\Task_Intern\mapped`  
**Verification Script:** [`scripts/benchmark-resumes.ts`](./scripts/benchmark-resumes.ts)  
**Executed At:** `2026-12-07T13:40:46.557Z` (Full 4-Run Real-Startup + Live-Ollama + Stranger-Resume + Mailpit Audit)  
**Browser E2E Audit:** Chrome Headless (`1440×900` CDP) against `next start` + `tsx src/worker/scheduler.ts`

---

## 0. Build, Typecheck & Infrastructure Gate

| Check | Command / Target | Observed Result |
| :--- | :--- | :--- |
| TypeScript Check | `npx tsc --noEmit` | **PASS** (exit `0`, `0` errors) |
| Production Next.js Build | `pnpm build` (`prisma generate && next build`) | **PASS** (exit `0`, `17` static/dynamic pages + `22` API routes + `34.9 kB` middleware) |
| Clean Git Ignore Check | `git status --ignored` | **PASS** (`.env`, `.pgdata/`, `.cache/`, `tools/`, `node_modules/`, `.next/`, `*.pdf` all ignored; zero secrets tracked) |
| Database Engine | PostgreSQL 18.1 (`127.0.0.1:5432`, `mapped_india`) | **ONLINE** (`50` real Indian startups, `64` real founders, `80` canonical entities, `6` templates) |
| Local Embeddings | `Xenova/bge-small-en-v1.5` (`q8`, 384-d ONNX) | **ACTIVE** (`onnx-bge-small`, cached in `./.cache/hf-models`; cold warmup `1,729.71 ms`, warm 3-facet `137.04 ms`) |
| Local LLM Inference | Ollama `127.0.0.1:11434` (`qwen2.5:3b-instruct`, `2.1 GB` Q4_K_M) | **ONLINE & VERIFIED (`HTTP 200`, `hasTargetModel: true`)** — live neural `[ai.connection]` synthesis active (`9/10` live `OLLAMA`, `1` fail-closed fallback) |
| Local Mail Sandbox | Mailpit (`127.0.0.1:1025` SMTP / `127.0.0.1:8025` UI/API) | **ONLINE** (`SAFE_SEND_MODE=true`) |

---

## 1. Real Input Resumes & Corpus Audited

Zero synthetic or project-cloned startups exist in `mapped_india`. All matches come from **50 real Indian startups** (`34` curated real startups including `Keploy`, `Composio`, `Testsigma`, `Portkey`, `HyperVerge`, `Dyte`, `VideoSDK`, `PlayShifu`, `Sarvam AI`, `Bolna AI`, `Smallest.ai`, `Setu`, `Juspay`, `Yellow.ai`, `Appsmith`, `Groww`, `Zepto`, `Hasura`, `Neysa`, `100ms`, `Sprinto`, `Dodo Payments`, `Krutrim`, `Ultrahuman`, `Smallcase`, `Razorpay`, `Postman`, `BrowserStack`, `Ather Energy`, `DevRev`, `Darwinbox`, `Ozonetel`, `Kodo`, `Pixis` + `16` live `yc-oss/api` India startups) and **64 real founders**.

| Candidate | File / Profile | File Size | SHA-256 | Parsed Text |
| :--- | :--- | ---: | :--- | ---: |
| **Maheshwaram Rohith** | `C:\Users\Rohith\Downloads\resume\Maheshwaram_Rohith_Resume.pdf` | `106,967 B` | `fb357346...f2136872` | `4,764` chars |
| **Kandoji Dheeraj** | `C:\Users\Rohith\Downloads\resume\Kandoji_Dheeraj_Resume.pdf` | `35,250 B` | `f5dc5d4c...74256b36` | `4,252` chars |
| **Aarav Mehta** *(Stranger Control)* | Synthetic Mumbai FinTech/UPI IIT Bombay profile (Reputation Test) | — | — | `348` chars |

---

## 2. Run 1 — Cold Deterministic Baseline (`OLLAMA_DISABLED=true`) + Stranger Resume Check

### 2.1 Extraction, Embedding & Ranking Timings

| Metric | Maheshwaram Rohith | Kandoji Dheeraj |
| :--- | ---: | ---: |
| PDF Parse (`unpdf` `getDocumentProxy` + `extractText`) | `211.84 ms` | `54.44 ms` |
| Fact & Entity Extraction (`extractCandidateProfile`) | `43.65 ms` | `6.76 ms` |
| 3-Facet `bge-small-en-v1.5` Vectorization (`embedThreeFacets`, 384-d) | `561.03 ms` | `643.31 ms` |
| Bilateral Rarity + Semantic Ranking (`computeMatchesForUser`, 64 founders) | `874.64 ms` | `776.62 ms` |
| Extracted University / Grad Year | `Anurag University` (`2028`) | `Anurag University` (`2028`) |
| Extracted Degree / Major | `B.Tech` | `B.Tech in Computer Science & Engineering (AI & ML)` |
| Extracted Canonical Entities (`canonical_entities`) | `20` entities | `19` entities |
| Extracted Top Projects | `BugZero`, `Veritas`, `WasteVision AI`, `Hospital WhatsApp Automation` | `Phycraft`, `PrepConnect` |
| Top-5 Draft Avg (`DETERMINISTIC_FALLBACK`) | `3.85 ms` (`1.51–11.19 ms`) | `2.36 ms` (`2.02–2.71 ms`) |
| **FActScore Grounding Pass Rate (Top 5)** | **100.0% (5/5)** | **100.0% (5/5)** |
| **Anti-Slop Pass Rate (`slopScore === 0`)** | **100.0% (5/5)** | **100.0% (5/5)** |

### 2.2 Top-5 Ranked Real Indian Founders (Rohith vs Dheeraj vs Stranger Control)

| Rank | Maheshwaram Rohith (AI QA / Hyderabad / Swecha / n8n) | Kandoji Dheeraj (LiveKit Voice / MCP / Rapier2D / UPI) | Aarav Mehta — *Stranger Control* (IIT Bombay / Mumbai / FinTech & Rust) |
| :---: | :--- | :--- | :--- |
| **#1** | **Rukmangada Kandyala** · **Testsigma** (`SERIES_A`, Bengaluru) — `0.8471` · **8 ties** (`Hyderabad Hometown`, `Telugu`, `Multi-Agent QA & Testing`, `Spring Boot Microservices`, `RAG & MCP Agents`) | **Chaitanya Chokkareddy** · **Ozonetel** (`SERIES_A`, Hyderabad) — `0.7836` · **5 ties** (`Hyderabad Hometown`, `LiveKit & Voice AI`, `Spring Boot Microservices`) | **Sahil Kini** · **Setu** (FinTech, Bengaluru) — `0.7787` (`Behavioral Biometrics & UPI`) |
| **#2** | **Chaitanya Chokkareddy** · **Ozonetel** (`SERIES_A`, Hyderabad) — `0.8058` · **7 ties** (`Hyderabad Hometown`, `Telugu`, `IIIT Hyderabad`, `Spring Boot Microservices`) | **Karan Vaidya** · **Composio** (`SEED`, Bengaluru) — `0.7767` · **5 ties** (`Open Source Maintainer`, `Google`, `RAG & MCP Agents`) | **Kaivalya Vohra** · **Zepto** (Consumer, Mumbai) — `0.7608` (`Mumbai` / `Go` / `Spring Boot`) |
| **#3** | **Pratheep Velicherla** · **Testsigma** (`SERIES_A`, Bengaluru) — `0.7985` · **5 ties** (`Telugu`, `Multi-Agent QA & Testing`, `Spring Boot Microservices`) | **Rukmangada Kandyala** · **Testsigma** (`SERIES_A`, Bengaluru) — `0.7639` · **5 ties** (`Hyderabad Hometown`, `Spring Boot Microservices`, `RAG & MCP Agents`) | **Sheetal Lalwani** · **Juspay** (FinTech, Bengaluru) — `0.7497` (`Rust Systems`) |
| **#4** | **Pratyush Kumar** · **Sarvam AI** (`SERIES_A`, Bengaluru) — `0.7809` · **6 ties** (`Swecha / Viswam.AI`, `Microsoft`, `RAG & MCP Agents`) | **Arjun Kava** · **VideoSDK** (`SEED`, Pune) — `0.7488` · **5 ties** (`LiveKit & Voice AI`, `Go Distributed Systems`) | **Vimal Kumar** · **Juspay** (FinTech, Bengaluru) — `0.7494` (`Rust Systems`) |
| **#5** | **Raghu Ravinutala** · **Yellow.ai** (`SERIES_B_PLUS`, Bengaluru) — `0.7808` · **7 ties** (`n8n & WhatsApp Automation`, `Hyderabad Hometown`, `Telugu`) | **Sahil Kini** · **Setu** (`SERIES_A`, Bengaluru) — `0.7460` · **6 ties** (`Behavioral Biometrics & UPI`, `Spring Boot Microservices`, `Go Distributed Systems`) | **Sharad Sanghi** · **Neysa** (AI/Infra, Mumbai) — `0.7448` (`Rust Systems`) |

---

## 3. Run 2 — Live Local Ollama (`qwen2.5:3b-instruct`) Neural Drafting & Zero-Hallucination Audit

- **Live Ollama Verification (`hasTargetModel: true`):** Local `qwen2.5:3b-instruct` (`2.1 GB`) executed live on `http://127.0.0.1:11434/api/chat` (`format: "json"`, `temperature: 0.2`, `keep_alive: "15m"`):
  - **Maheshwaram Rohith:** **`5/5` (`100%`) `OLLAMA`** (`fallbackCount: 0`), avg draft **`30,157.81 ms`** (`22.36s–40.49s` on CPU), **FActScore Pass `100%` (5/5)**, **Anti-Slop Pass `100%` (`slopScore: 0`, 5/5)**:
    - *#1 Testsigma (`Rukmangada Kandyala` — `ollama:qwen2.5:3b-instruct`):* `"Rukmangada Kandyala shares Hyderabad Hometown and Telugu language background with Anurag University education."`
    - *#3 Testsigma (`Pratheep Velicherla` — `ollama:qwen2.5:3b-instruct`):* `"Pratheep Velicherla's expertise in Multi-Agent QA & Testing aligns perfectly with Testsigma’s mission."`
    - *#5 Yellow.ai (`Raghu Ravinutala` — `ollama:qwen2.5:3b-instruct`):* `"Raghu Ravinutala's expertise in n8n & WhatsApp Automation aligns with Yellow.ai’s tagline of Dynamic AI agents for WhatsApp Business."`
  - **Kandoji Dheeraj:** **`4/5` (`80%`) `OLLAMA`** + `1` graceful fail-closed fallback (Testsigma after 1 retry), avg draft **`34,636.48 ms`**, **FActScore Pass `100%` (5/5)**, **Anti-Slop Pass `100%` (`slopScore: 0`, 5/5)**:
    - *#1 Ozonetel (`Chaitanya Chokkareddy` — `ollama:qwen2.5:3b-instruct`):* `"Chaitanya Chokkareddy's background in LiveKit & Voice AI aligns with Ozonetel’s tech stack and vision."`
    - *#2 Composio (`Karan Vaidya` — `ollama:qwen2.5:3b-instruct`):* `"Karan Vaidya's open-source contributions align with Composio’s mission to provide tools and infrastructure for AI agent development."`
    - *#4 VideoSDK (`Arjun Kava` — `ollama:qwen2.5:3b-instruct`):* `"Arjun Kava's expertise in LiveKit & Voice AI aligns perfectly with VideoSDK’s mission to provide real-time web RTC infrastructure and voice AI agent SDKs."`
    - *#5 Setu (`Sahil Kini` — `ollama:qwen2.5:3b-instruct`):* `"Sahil Kini's expertise in behavioral biometrics & Spring Boot microservices aligns well with Setu's tech stack."`
  - *(Note: On full 4.7 KB PDF extraction on CPU, `extractCandidateProfile` hit its `45s` timeout budget and cleanly used the `DETERMINISTIC_FALLBACK` regex/canonical parser in `< 45 ms`, while the compact `[ai.connection]` JSON prompt ran `9/10` live on `qwen2.5:3b-instruct`.)*

### 3.1 Adversarial Grounding, Anti-Slop & OWASP PII Audit

| Test Case | Input Tested | Audit Result |
| :--- | :--- | :--- |
| Hallucinated University & Fake Metric | `"As a fellow Stanford University builder, I saw Keploy cut latency by 94% on Kubernetes clusters."` | **REJECTED** (`passed: false`, `slopScore: 0.35`, `unverifiedEntities: ["Stanford University"]`) |
| Banned Slop + `!` + `—` | `"I hope this email finds you well! Let us delve into synergy — Keploy and Anurag University align."` | **REJECTED** (`passed: false`, `slopScore: 1.0`, caught `!`, `—`, `"delve"`, `"synergy"`, `"hope this email finds you"`, `"Let"`) |
| OWASP LLM02 PII Scrubbing (`scrubPiiForLlm`) | `"Contact +91 9876543210, PAN ABCDE1234F, Aadhaar 2345 6789 0123 at Hyderabad."` | **REDACTED** (`"Contact [REDACTED_PHONE], PAN [REDACTED_PAN], Aadhaar [REDACTED_AADHAAR] at Hyderabad."`) |

---

## 4. Run 3 — Scale & Concurrency Stress Test (`SKIP LOCKED` + 1,050+ Rows)

| Stress Test | Workload | Exact Observed Result |
| :--- | :--- | :--- |
| Concurrent Worker Claim (`FOR UPDATE SKIP LOCKED`) | `20` queued drafts (`10` Rohith + `10` Dheeraj) drained by `4` parallel racing workers | **PASS** — `20/20` claimed & completed (`READY_FOR_REVIEW`), **`0` duplicate claims**, `0` failures; worker split `{ worker-1: 6, worker-2: 5, worker-3: 5, worker-4: 4 }`; total batch **`662.56 ms`** (`30.19 drafts/sec`) |
| 1,050+ Scale Match Query (`/app/people` Prisma query) | `1,050` synthetic `Startup` + `Founder` + `MatchResult` rows sorted by `totalScore DESC` | **PASS** — `1,050` rows returned in **`422.35 ms` cold / `390.12 ms` warm** (synthetic records purged cleanly in `finally`) |

---

## 5. Run 4 — Mailpit Safe-Send MIME & RFC 2822 Day-7 Threading Proof (+ Browser E2E)

Inspected directly via Mailpit REST API (`http://127.0.0.1:8025/api/v1/messages`, `5` captured emails):
- **Rohith -> Testsigma (`Rukmangada Kandyala`):**
  - Initial email (`<38aa3bfe-5c5a-4cb2-8fc2-f780c2efa04a@mapped.in>`): `X-Mapped-Safe-Mode: ["true"]`, `X-Mapped-Original-To: ["rukmangada@testsigma.com"]`, `hasAptos12pt: true`, `highlightSpanStripped: true`, `Maheshwaram_Rohith_Resume.pdf` attached.
  - Day-7 Follow-Up (`Re: Maheshwaram x Testsigma | Hyderabad Hometown`, `<f2e81f28-deab-4f0e-82db-70bed9377eba@mapped.in>`): `In-Reply-To: ["<38aa3bfe-5c5a-4cb2-8fc2-f780c2efa04a@mapped.in>"]`, `References: ["<38aa3bfe-5c5a-4cb2-8fc2-f780c2efa04a@mapped.in>"]`, **`attachments: []`**.
- **Dheeraj -> Ozonetel (`Chaitanya Chokkareddy`):**
  - Initial email (`<c311a637-0ab1-45e8-b150-3d73c632885e@mapped.in>`): `X-Mapped-Safe-Mode: ["true"]`, `X-Mapped-Original-To: ["chaitanya@ozonetel.com"]`, `hasAptos12pt: true`, `highlightSpanStripped: true`, `Kandoji_Dheeraj_Resume.pdf` attached.
  - Day-7 Follow-Up (`Re: Kandoji x Ozonetel | Hyderabad Hometown`, `<5a7e14cb-f4d3-4d52-9286-421732474699@mapped.in>`): `In-Reply-To: ["<c311a637-0ab1-45e8-b150-3d73c632885e@mapped.in>"]`, **`attachments: []`**.
- **Real PDF Buffer Verification (`directRealPdfSend`):** Sent `Maheshwaram_Rohith_Resume.pdf` (`106,967 B` `application/pdf`) to `founder-audit@keploy.io` safely via Mailpit with `hasAptos12pt: true` and `highlightSpanStripped: true`.
- **Browser E2E (`1440×900` Chrome Headless):** Verified all 9 views (`/`, `/app/profiler`, `/app/people`, `/app/inbox`, `/app/pipeline`, `/app/meetings`, `/app/analytics`, `/app/settings`, Mailpit `:8025`) with **`0` console errors, `0` uncaught exceptions, `0` HTTP `>= 500` responses, `0` horizontal overflow**.
