# 1. Approach (`01-approach.md`)

> Deep-dive companion to `METHODOLOGY_MASTER.md` Section 1 for Proofr's Founding Full-Stack Tech Internship evaluation.

---

## 1. Starting From First Principles & Reverse-Engineering `mpped.com`

Before writing a single line of architecture, we conducted a complete Reverse-Engineering Audit (REA) of `mpped.com`'s captured pages, stylesheets, and client JavaScript bundles:
- **Exact Workspace Surface:** 10 authenticated `/app/*` routes (`/app/analytics`, `/app/profiler`, `/app/people`, `/app/inbox`, `/app/pipeline`, `/app/meetings`, `/app/settings`, `/app/settings/account`, `/app/settings/email-template`, `/app/settings/plan`).
- **Exact Design DNA:** Cobalt accent (`#0032ff`, tint `#e9edff`), canvas `#f3f5f8`, night closing `#0b1330`, `EB Garamond` editorial display serif, `Switzer` UI sans-serif (`tabular-nums`), and **`Aptos 12pt`** composer typography matching recipient inboxes.
- **Empirical Core Insight (`/blog/ideal-template-for-emails`):** `mpped.com` proved a non-target student could achieve a **17% cold-email reply rate (12/71)** by keeping 85% of the email fixed human scaffolding and constraining AI strictly to **one verifiable shared sentence (`[ai.connection]`)** paired with a low-friction `15–20 minute` intro ask.

---

## 2. Why Direct Copy-Paste Fails for Indian Startups & Founders

Adapting a US Investment Banking outreach tool to Indian startups requires four structural adaptations:

| Dimension | US Investment Banking (`mpped.com`) | Indian Startups & Founders (**Mapped India**) | Engineering Consequence |
| :--- | :--- | :--- | :--- |
| **Who Replies** | Junior Analysts/Associates (MDs hidden by default) | **Seed & Series A Founders / CTOs** (1–60 employees; Growth/Decacorn C-suite hidden by default) | `StageReplyPrior` + default filter prioritize Seed/Series A where founders read `first@startup.in` personally (`15–25%` reply vs `< 2%`). |
| **Entity Noise** | Standardized US bank & university names | Extreme aliasing (`IITB`/`Powai`, `BLR`/`Bangalore`, `Dreamplug`/`CRED`, `Bundl`/`Swiggy`) | Mandatory canonical entity normalization dictionary + PostgreSQL `pg_trgm` fuzzy linkage at ingestion. |
| **Email Patterns** | Uniform `first.last@bank.com` | Mix of `first@` (Seed), `first.last@` (Series A), and Google Workspace / Zoho **Catch-All** domains | 5-stage DNS MX + catch-all probe + SMTP `RCPT TO` waterfall with honest `CATCH_ALL` & `MX_VALID_SMTP_BLOCKED` labels. |
| **Tone Tolerance** | Formal corporate politeness | Tech founders despise **AI slop** (`"delve"`, `"synergy"`) and love **Proof of Work** | Deterministic anti-slop linter + Top-2 Profile-RAG project bullets (`LaMP`) + 4-layer zero-hallucination guardrail. |

---

## 3. Product Philosophy: Local-First, $0/1k, Fail-Closed

1. **Zero Paid API Keys:** Every AI, embedding, verification, database, and email-sandbox component runs locally under permissive licenses (`MIT` / `Apache-2.0` / `CC0-1.0`).
2. **Deterministic Offline Fallback Everywhere:** Even if `ollama` or outbound Port 25 is unavailable on a reviewer's laptop, PDF parsing falls back to canonical regex extraction, dense matching falls back to BM25/`Fuse.js`/IDF rarity, and `[ai.connection]` falls back to vetted slot-filled bridge templates.
3. **Human-in-the-Loop Safety:** All sends default to **Mailpit** (`localhost:1025` SMTP / `8025` Web UI), preventing accidental spam while preserving full MIME, threading (`In-Reply-To`), and RFC 8058 unsubscribe verification.
