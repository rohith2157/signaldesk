# Researcher 3 — MNC & Enterprise Architecture Benchmarks

> **Role:** Benchmarking how LinkedIn People Search, Apollo.io, Clay, Smartlead, Instantly, Google/Uber Search, Gmail/Outlook, and OWASP/NeMo Guardrails solve outreach, entity resolution, ranking, and AI safety at scale—and distilling those patterns into a **$0 / zero-paid-API, open-source stack** (Next.js 15 + PostgreSQL 18 + `pg_trgm` + Prisma + Ollama + Transformers.js + Node `dns`/`net` + Mailpit) for Indian Startups & Founders.

---

## Folder Index

| Document | Scope | Key Takeaways for Architecture & Methodology |
| :--- | :--- | :--- |
| [email-deliverability-and-smtp-infra.md](./email-deliverability-and-smtp-infra.md) | Mailbox provider bulk rules, MX/SMTP/catch-all verification, jittering, follow-ups, & **exact cost per 1,000 founders** | Gmail/Yahoo/Outlook 5,000/day bulk rules, <0.30% spam ceiling (<0.10% target), SPF/DKIM/DMARC, RFC 8058 one-click unsubscribe, Port 25 cloud blocks, Day 1/7/14/21 cadence, **$0/1k self-hosted vs ~$0.50–$6/1k VPS vs $3.90–$185+/1k SaaS** |
| [ranking-entity-resolution-at-scale.md](./ranking-entity-resolution-at-scale.md) | Two-stage retrieval & re-ranking, RRF, rarity IDF weighting, entity resolution, Indian canonical dictionaries, & deduplication | LinkedIn Galene/Vespa & Google/Uber 2-stage funnel, `RRF(k=60)`, `IDF` rarity boost for niche skills/alma mater, Fellegi-Sunter `log(m/u)` + `pg_trgm` blocking, Indian college/city/company normalization, co-founder/past-chat cooldowns |
| [ai-guardrails-and-evals.md](./ai-guardrails-and-evals.md) | OWASP LLM Top 10 (2025), deterministic-first `[ai.connection]` templating, fact-grounding, anti-slop linting, & PII/injection defense | Fail-closed claim grounding against `UserProfile` + `Founder` JSON, deterministic template fallback, banned AI-slop phrase linter, <=80–120 word cap, untrusted-HTML prompt injection isolation, PII redaction |

---

## Executive Distillation: Enterprise Pattern → Frugal Open-Source Equivalent

| Hard Problem | How MNCs / Paid Platforms Solve It | Frugal $0 Open-Source Stack Equivalent |
| :--- | :--- | :--- |
| **Email Discovery & Verification** | Clay waterfalls (Prospeo + MillionVerifier/ZeroBounce) costing **$75–$185/1k**; Apollo credit pools (**~$49–$100/1k**). | Indian founder domain pattern permutation (`first@`, `first.last@`, `f@`) → Node `dns.resolveMx` → raw SMTP `EHLO`/`MAIL FROM`/`RCPT TO` + fake-address catch-all probe → confidence tier (`VALID`, `CATCH_ALL`, `INVALID`, `UNKNOWN`) at **$0.00/1k** (with Mailpit sink for safe testing). |
| **Deliverability & Send Pacing** | Smartlead/Instantly inbox rotation ($39–$286/mo) with 30–50 sends/day/mailbox, randomized delays, and auto-pause at 2% bounce. | PostgreSQL-backed send queue enforcing **30–50/day/mailbox**, **180–420s randomized jitter** inside recipient's **9 AM–5 PM IST** window, **<1.5% bounce circuit breaker**, Day 7/14/21 follow-up state machine, plus RFC 5322/8058 compliance headers. |
| **Matching & Search** | LinkedIn Galene/Vespa & Uber/Google two-stage retrieval (BM25 + HNSW ANN → Cross-Encoder / LTR). | **Stage 1:** PostgreSQL 18 deterministic pre-filter + `pg_trgm` + `pgvector`/local BGE-small cosine similarity (`Top 100`). **Stage 2:** `RRF(k=60)` + **IDF rarity-weighted overlap** (rare shared IIT/BITS/stack signals beat generic "Python") + stage/hiring boost. |
| **Entity Resolution** | Splink / Fellegi-Sunter probabilistic linkage (`log(m/u)`) + canonical knowledge graphs. | Deterministic **Indian alias dictionary** (`IITB`/`IIT Bombay`, `BLR`/`Bangalore`/`Bengaluru`, `Gurgaon`/`Gurugram`, `Dreamplug`/`CRED`) + `pg_trgm` fuzzy threshold + co-founder domain cooldown deduplication. |
| **AI Drafting Safety** | NeMo Guardrails + NLI entailment checks + strict RAG ACLs (OWASP LLM01/02/09). | **Deterministic-first template** where AI only fills `[ai.connection]` (max 1–2 sentences) → **claim-to-evidence entity/metric verifier** → **anti-slop regex linter** → **fail-closed fallback** to pure deterministic template if grounding fails. |

---

## Quick-Reference Math & Unit Economics Summary

1. **Email Verification Cost per 1,000 Founders:**
   - **Our Open-Source Waterfall (Local / Unblocked Node + Mailpit):** **$0.00 / 1,000**
   - **Self-Hosted VPS + Optional Proxy Bandwidth:** **~$0.50 – $6.00 / 1,000** (amortized Hetzner/Contabo €3.79–$6/mo VPS + <$0.02 residential proxy bandwidth if Port 25 is blocked)
   - **Commercial SaaS APIs:** **$3.90 / 1,000** (MillionVerifier) → **$8.00–$12.90 / 1,000** (NeverBounce/ZeroBounce/Hunter) → **$16.60–$39.00 / 1,000** (Prospeo) → **$75–$185+ / 1,000** (Clay full enrichment waterfall)
2. **Two-Stage Hybrid Scoring Formula:**
   $$\text{Score}(u, f) = \alpha \cdot \text{RRF}_{k=60}(u, f) + \beta \cdot \text{RarityOverlap}(u, f) + \gamma \cdot \text{StageReplyPrior}(f)$$
   where $\text{RarityOverlap}(u, f) = \frac{\sum_{t \in T_u \cap T_f} \ln\left(\frac{N + 1}{\text{df}(t) + 1}\right)}{\sum_{t \in T_u} \ln\left(\frac{N + 1}{\text{df}(t) + 1}\right)}$.
3. **Deliverability Safety Bounds:**
   - Spam complaint rate: **< 0.10%** operational target (**0.30%** Gmail hard ceiling).
   - Hard bounce circuit breaker: **Pause at 1.5% – 2.0%** daily bounce rate.
   - Mailbox cap: **30–50 emails/day/mailbox** (max **3–4 mailboxes/domain**), jitter **180–420s** between sends.
