# Visual Assets Index — Mapped India

This directory contains publication-grade vector (`.svg`) and high-resolution raster (`.png`, 3200×1920 @ 2x DPR) architecture, pipeline, economics, and UI blueprints for **Mapped India** (our open-source replica of `mpped.com` adapted for Indian Startups & Founders).

---

## 1. System Architecture
- **PNG:** [`01-system-architecture.png`](file:///C:/Task_Intern/mapped/planning/05-visuals-and-assets/01-system-architecture.png)
- **SVG:** [`01-system-architecture.svg`](file:///C:/Task_Intern/mapped/planning/05-visuals-and-assets/01-system-architecture.svg)
- **Scope:** Full 3-layer zero-paid-API architecture:
  1. **Presentation Layer (Next.js 15 App Router):** `/onboarding`, `/founders`, `/inbox`, `/pipeline`, `/analytics` styled with `#0032ff` Cobalt, `EB Garamond`, and `Switzer`.
  2. **Orchestration Layer (Server Actions & Route Handlers):** `unpdf` + alias normalization, two-stage hybrid matching, deterministic-first grounded drafting, and SMTP verification/sending.
  3. **Local AI & Persistence Layer:** Ollama (`qwen2.5:7b-instruct` / `llama3.2:3b`), Transformers.js (`Xenova/bge-small-en-v1.5`, 384-dim), Mailpit (`:1025` / `:8025`), and PostgreSQL 18 + Prisma ORM.

## 2. Matching & Grounding Pipeline
- **PNG:** [`02-matching-and-grounding-pipeline.png`](file:///C:/Task_Intern/mapped/planning/05-visuals-and-assets/02-matching-and-grounding-pipeline.png)
- **SVG:** [`02-matching-and-grounding-pipeline.svg`](file:///C:/Task_Intern/mapped/planning/05-visuals-and-assets/02-matching-and-grounding-pipeline.svg)
- **Scope:**
  - **Stage A (Hybrid Ranking):** Indian entity alias normalization (`IITB` → `iit_bombay`, `BLR` → `bengaluru`), IDF rarity weighting `w(f) = log(N / df(f))`, BGE-small dense cosine similarity, and Seed/Series A stage bias.
  - **Stage B (Anti-Hallucination `[ai.connection]`):** Verified Evidence Packet serialization, constrained Ollama slot generation (`temp=0.2`), and the 3-Gate Post-Generation Verifier (Entity Grounding Check, Anti-Slop Linter, Length Budget) with deterministic fallback.

## 3. Email-Finding Waterfall & $0/1k Cost Flow
- **PNG:** [`03-email-finding-waterfall.png`](file:///C:/Task_Intern/mapped/planning/05-visuals-and-assets/03-email-finding-waterfall.png)
- **SVG:** [`03-email-finding-waterfall.svg`](file:///C:/Task_Intern/mapped/planning/05-visuals-and-assets/03-email-finding-waterfall.svg)
- **Scope:**
  - 5-step zero-cost verification waterfall: Public Indian startup sourcing (YC India, Peak XV Surge, Accel Atoms, Antler India, Inc42/YourStory) → 6-pattern permutation → `node:dns/promises` MX lookup → zero-send SMTP `RCPT TO` + catch-all probe → `VERIFIED` / `CATCH-ALL` / `INVALID` classification.
  - Side-by-side cost benchmark: **$0.00 / 1,000 founders** (self-hosted OSS) vs ~$0.20 (optional $5/mo VPS) vs $49–$99 (Hunter/Apollo) vs $149+ (Clay + LLM).

## 4. Mapped India UI Blueprint
- **PNG:** [`04-mapped-ui-blueprint.png`](file:///C:/Task_Intern/mapped/planning/05-visuals-and-assets/04-mapped-ui-blueprint.png)
- **SVG:** [`04-mapped-ui-blueprint.svg`](file:///C:/Task_Intern/mapped/planning/05-visuals-and-assets/04-mapped-ui-blueprint.svg)
- **Scope:** 4-screen interactive user flow faithful to `mpped.com` design tokens (`#0032ff`, `EB Garamond`, `Switzer`):
  1. `/onboarding` — Local PDF resume dropzone + canonicalized Indian profile chips.
  2. `/founders` — Ranked founder cards with shared-attribute chips and SMTP confidence badges.
  3. `/inbox` — Split-pane outreach queue + template composer with highlighted `[ai.connection]` slot and `Send Test -> Mailpit :8025`.
  4. `/pipeline` — `@dnd-kit` 4-column Kanban CRM with automated Day 7 / 14 / 21 follow-up nudges.

## 5. 12-Platform Sourcing & Login-to-Resume Flow
- **PNG:** [`05-12-platform-login-resume-flow.png`](file:///C:/Task_Intern/mapped/planning/05-visuals-and-assets/05-12-platform-login-resume-flow.png)
- **SVG:** [`05-12-platform-login-resume-flow.svg`](file:///C:/Task_Intern/mapped/planning/05-visuals-and-assets/05-12-platform-login-resume-flow.svg)
- **Scope:**
  - **Part A (12 Public Platforms):** Accelerators (`YC India` via `yc-oss/api`, `Peak XV Surge`, `Accel Atoms`, `Antler India`), Media & Launches (`YourStory/Tech30`, `Inc42`, `Wellfound`, `Product Hunt`), and OSS/HN/Registries (`GitHub India OSS`, `Hacker News Algolia API`, `Startup India DPIIT`/`Tracxn`, `Peerlist` + `Cutshort`/`Instahyre`) merged via canonical root domain + `pg_trgm` deduplication under DPDP Act 2023 Sec 3(c)(ii) & `robots.txt` guardrails.
  - **Part B (Login → Resume → Dynamic Matching):** Auth.js v5 (`scrypt` + 1-click Demo Evaluator) → `/app/profiler` (`unpdf` + PII scrub + `qwen2.5:7b` + `Xenova/bge-small-en-v1.5`) → 12-platform RRF ($k=60$) + composite ranking → immediate `/app/people` & `/app/inbox` hydration.
