# System Architecture: Mapped India (mpped.com Replica)

> **Target Stack:** Next.js 15 (App Router + TypeScript) • PostgreSQL 18.1 + Prisma ORM • Local Ollama Inference • `@huggingface/transformers` (Transformers.js) • Local Mailpit SMTP Sandbox • Zero Paid API Keys.  
> **mpped.com Fidelity:** Mirrors all 10 authenticated `/app/*` routes (`/app/analytics`, `/app/people`, `/app/inbox`, `/app/pipeline`, `/app/meetings`, `/app/profiler`, `/app/settings`, `/app/settings/account`, `/app/settings/email-template`, `/app/settings/plan`), Cobalt `#0032ff` / `EB Garamond` / `Switzer` / `Aptos 12pt` design system, and all Oct/Nov 2026 features adapted to Indian Startups & Founders.

Visual reference: [`01-system-architecture.png`](file:///C:/Task_Intern/mapped/planning/05-visuals-and-assets/01-system-architecture.png) | [`04-mapped-ui-blueprint.png`](file:///C:/Task_Intern/mapped/planning/05-visuals-and-assets/04-mapped-ui-blueprint.png)

---

## 1. High-Level Architecture Diagram

```mermaid
flowchart TB
    subgraph Browser["Client Layer (Next.js 15 App Router + React 19 | #0032ff Cobalt / Switzer / EB Garamond / Aptos 12pt)"]
        UI1["Landing V2 (/) & Auth"]
        UI2["3-Step Profiler (/app/profiler)"]
        UI3["Ranked Founders Directory (/app/people)"]
        UI4["Split-Pane Inbox & Templates (/app/inbox, /app/settings/email-template)"]
        UI5["Kanban Pipeline, Meetings & Analytics (/app/pipeline, /app/meetings, /app/analytics)"]
    end

    subgraph NextServer["Application & Compute Layer (Node.js 24 + Next.js 15)"]
        API["REST Route Handlers (/api/*)"]
        SA["Server Actions (Zod + revalidatePath)"]
        PDF["PDF Extractor (unpdf)"]
        NORM["Indian Entity Normalizer (Colleges / Cities / Cos)"]
        EMB["Local Embedding Worker (Transformers.js 384-d)"]
        RANK["Two-Stage Hybrid Ranker (Trigram/SQL + V8 Cosine + IDF Rarity)"]
        EMAIL["Zero-Cost Email Waterfall (Permute -> DNS MX -> SMTP RCPT)"]
        GEN["Bounded Grounded Drafter ([ai.connection] + Slop Linter)"]
        SCHED["Day 7 / 14 / 21 Follow-Up Scheduler"]
    end

    subgraph LocalInfra["Local Persistence & AI Services (Zero Paid Keys)"]
        PG["PostgreSQL 18.1 (localhost:5432)\nPrisma ORM + pg_trgm + citext + unaccent"]
        OLLAMA["Local Ollama Daemon (localhost:11434)\nStructured Parse + Grounded [ai.connection]"]
        MAILPIT["Mailpit Docker Sandbox\nSMTP :1025 | Web UI :8025"]
        LIVESMTP["Optional Jittered User SMTP\n(Gated behind Safe Mode OFF)"]
    end

    UI2 -->|Multipart PDF| API
    UI3 & UI4 & UI5 -->|Mutations| SA
    UI3 & UI4 -->|Queries| API

    API --> PDF --> OLLAMA
    PDF --> NORM --> EMB
    EMB --> PG
    API --> RANK --> PG
    API --> EMAIL --> PG
    API --> GEN --> OLLAMA
    GEN --> PG
    SA --> PG
    API --> SCHED --> PG
    SCHED --> MAILPIT
    SCHED -.->|Explicit Safe Mode OFF| LIVESMTP
```

---

## 2. Architectural Principles & Local Windows Verification

1. **Zero Paid API Dependency:** Every component—PDF extraction, NER/fact extraction, semantic embeddings, email verification, LLM hook drafting, and email delivery testing—runs locally at `$0` marginal cost.
2. **Windows PostgreSQL 18.1 Native Compatibility:**
   - Verified locally on `psql (PostgreSQL) 18.1` (`C:\Program Files\PostgreSQL\18\share\extension`): `pg_trgm`, `fuzzystrmatch`, `unaccent`, `citext`, and `pgcrypto` are bundled out-of-the-box; `pgvector` (`vector.control`) is **not** shipped in the default Windows installer.
   - Accordingly, Stage-1 retrieval uses native PostgreSQL 18 `GIN` array indexes + `pg_trgm` fuzzy indexing, while Stage-2 exact semantic cosine similarity runs in Node.js 24 V8 over `Float[]` 384-dimensional vectors (`< 2 ms` for 1,000+ founders).
   - A Docker Compose override (`pgvector/pgvector:pg18`) remains cleanly supported for containerized deployments exceeding 50,000 founders without changing Prisma models.
3. **Deterministic-First, Bounded AI Architecture:**
   - Emails are **never** free-form hallucinated by an LLM. Templates supply fixed structure and verified database facts (`{{user.*}}`, `{{founder.*}}`, `{{startup.*}}`), while Ollama generates **only** the 1–2 sentence `[ai.connection]` bridge.
   - Every generated `[ai.connection]` passes a deterministic **Entity-Grounding Verifier** checking that mentioned companies, colleges, projects, metrics, and stack tokens exist in the retrieved `UserProfile` / `Founder` / `Startup` evidence spans.
4. **Offline & Restricted-Network Resilience:**
   - **If Ollama is stopped/slow:** Resume extraction degrades cleanly to deterministic regex/section-header parsing, and `[ai.connection]` degrades to deterministic template synthesis from `MatchResult.matchedSignalsJson`.
   - **If outbound Port 25 is blocked by ISP/firewall:** Email verification records `mxHost` via DNS (`node:dns/promises`) and falls back gracefully from live `RCPT TO` checks to `MX_VERIFIED` pattern confidence scoring without blocking user workflows.
   - **Safe Mode by Default (`safeModeEnabled = true`):** All outgoing mail routes exclusively to local **Mailpit** (`localhost:1025`, preview UI `localhost:8025`), preventing accidental live spam during demos and testing.

---

## 3. Component Boundaries & Codebase Module Map

| Directory (`src/`) | Responsibility | Key Verified Packages / Tech |
| :--- | :--- | :--- |
| `src/app/` | Next.js 15 App Router pages (`/`, `/pricing`, `/blog`, `/faq`, `/app/analytics`, `/app/profiler`, `/app/people`, `/app/inbox`, `/app/pipeline`, `/app/meetings`, `/app/settings/**`) | `next@15`, React 19, `tailwindcss`, `lucide-react` |
| `src/app/api/` | REST Route Handlers for PDF upload, recompute, email verify, draft gen, send, unsubscribe, cron tick | `zod`, `@prisma/client`, `export const runtime = 'nodejs'` |
| `src/actions/` | Type-safe Next.js Server Actions for Kanban moves, draft edits (`PersonalLLM` style capture), safe-mode toggle | `zod`, `revalidatePath`, `@dnd-kit/core`, `@tiptap/starter-kit` |
| `src/lib/prisma.ts` | Singleton Prisma Client wired to `DATABASE_URL` (`localhost:5432`) | `@prisma/client` |
| `src/lib/pdf/` | ESM PDF text extraction + OWASP PII scrubber + deterministic regex fallback | `unpdf` (MIT; fallback `pdf-parse`) |
| `src/lib/normalize/` | Indian college/company/city canonicalization dictionary (`IITB`->`iit_bombay`, `Dreamplug`->`cred`) + alias resolver | Pure TS maps + PostgreSQL `pg_trgm` |
| `src/lib/embeddings/` | In-process 384-d quantized embedding singleton (`Xenova/bge-small-en-v1.5`, 33.4M, 512 tok) + 3-facet `ColBERT` MaxSim kernel | `@huggingface/transformers` (Apache-2.0, `serverExternalPackages`) |
| `src/lib/matching/` | Two-stage hybrid ranker (`RRF k=60` + Robertson-Zaragoza IDF rarity + `StageReplyPrior`) + past-chats & 14-day cooldown filter | Pure TS + `fuse.js` + PostgreSQL 18 |
| `src/lib/email-finder/` | Permutation generator + `disposable-email-domains` + `dns.resolveMx` + SMTP `RCPT TO` & catch-all probe (MIT `AfterShip` logic) | `node:dns/promises`, `node:net`, `disposable-email-domains` |
| `src/lib/ai/` | Ollama HTTP client (`qwen2.5:7b-instruct` + `llama3.2:3b` verifier), `<untrusted_context>` fencing, `FActScore`/`CoVe` grounding & anti-slop linter | Native `fetch` + deterministic regex/whitelist |
| `src/lib/mail/` | Nodemailer transporter switching between **Mailpit** (`1025`) / Ethereal and jittered live SMTP (`180–420s` IST window, RFC 8058) + Day 7/14/21 scheduler | `nodemailer` (`MIT-0`) |

---

## 4. Security, Privacy, OWASP LLM Top 10 & Ethical Guardrails

- **Respectful Public Sourcing Only:** Startup and founder records originate solely from curated public cohort directories and user-approved imports—never bypassing CAPTCHAs, login walls, or private endpoints.
- **OWASP LLM01 (Prompt Injection) & LLM05 (Output Handling):** Scraped startup descriptions and founder bios are stripped of `<script>`/`<style>`/zero-width Unicode characters (`\u200B-\u200D\uFEFF`) and fenced inside `<untrusted_context>` tags with strict JSON schema output (`Ollama format` + `temperature: 0/0.1`) and HTML escaping.
- **OWASP LLM02 (PII Redaction):** Before prompt logging or analytics persistence, regex scrubbers redact Indian phone numbers (`+91` / 10-digit `[6-9]\d{9}`), PAN (`[A-Z]{5}\d{4}[A-Z]`), and 12-digit Aadhaar-like numbers.
- **OWASP LLM09 (Anti-Hallucination Fail-Closed Gate):** Grounded via `FActScore` (`2305.14251`), `MiniCheck` (`2404.10774`), `CoVe` (`2309.11495`), and `FACTS Grounding` (`2501.03200`). Every `[ai.connection]` passes deterministic entity/number/stage whitelisting plus an **Anti-Slop Linter** (`2606.12073`)—falling back deterministically to verified `MatchResult.matchedSignalsJson` slots on any failure.
- **Deliverability & Anti-Spam Pacing:** Enforces **14-day domain cooldown** (never pitch two co-founders simultaneously), **30–50/day/mailbox** cap (`10–15/day` warmup), **180–420s randomized send jitter** inside `09:30–17:30 IST`, **1.5% bounce circuit breaker** (`PAUSED_BOUNCE_GUARD`), and **RFC 8058 One-Click Unsubscribe** (`/api/unsubscribe/[token]`), keeping verification + outreach at **$0.00 / 1,000 founders** locally (vs `$3.90–$185+/1k` SaaS).
