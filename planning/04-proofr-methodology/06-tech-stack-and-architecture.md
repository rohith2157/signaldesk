# 6. Tech Stack and Architecture (`06-tech-stack-and-architecture.md`)

> Deep-dive companion to `METHODOLOGY_MASTER.md` Section 6.

---

## 1. End-to-End System Topology

```mermaid
flowchart TB
    subgraph Client["Next.js 15 App Router UI (EB Garamond + Switzer + Aptos 12pt)"]
        L["/ Landing V2 & Auth"]
        P["/app/profiler (3-Step Upload + Cube)"]
        D["/app/people (Ranked Directory + Filters)"]
        I["/app/inbox (Split-Pane + Template Editor)"]
        K["/app/pipeline & /app/meetings & /app/analytics"]
    end

    subgraph Server["Node.js Runtime (Route Handlers + Server Actions + Zod)"]
        PDF["unpdf + PII Scrubber"]
        NORM["Indian Alias Normalizer"]
        RANK["Two-Stage Ranker (RRF k=60 + IDF Rarity)"]
        VER["5-Stage MX/SMTP Verifier"]
        DRAFT["4-Layer Grounded Draft + Anti-Slop"]
        SEND["IST Jitter Scheduler + Bounce Breaker"]
    end

    subgraph LocalInfra["Local Persistence & AI Engines ($0)"]
        PG[("PostgreSQL 18.1 + pg_trgm + Prisma")]
        OL["Ollama (:11434 qwen2.5:7b-instruct)"]
        TF["Transformers.js (bge-small-en-v1.5 384-d)"]
        MP["Mailpit (:1025 SMTP / :8025 UI & API)"]
    end

    P --> PDF --> NORM --> OL
    NORM --> TF --> PG
    D --> RANK --> PG
    D --> VER --> PG
    I --> DRAFT --> OL
    DRAFT --> PG
    I --> SEND --> MP
    K --> PG
```

---

## 2. Core Architectural Choices

1. **Monolithic Next.js 15 App Router (Route Handlers + Server Actions):**
   - Heavy I/O and ML boundaries (`POST /api/profile/resume`, `POST /api/matches/recompute`, `POST /api/email-finder/verify`, `POST /api/drafts/generate`, `POST /api/outreach/send`) use Node-runtime REST Route Handlers (`export const runtime = 'nodejs'`).
   - Fast UI mutations (`updatePipelineStageAction`, `saveEmailDraftAction`, `toggleSafeModeAction`) use Zod-validated Next.js Server Actions with `revalidatePath`.
   - `next.config.mjs` declares `serverExternalPackages: ['@huggingface/transformers', 'sharp', 'onnxruntime-node', 'unpdf']` so native ONNX/WASM bindings run cleanly in Node.
2. **Local PostgreSQL 18.1 + Prisma ORM (Zero External Vector DB):**
   - Inspection of Windows PostgreSQL 18.1 (`localhost:5432`) showed `pg_trgm`, `unaccent`, `citext`, and `pgcrypto` are bundled natively, while `pgvector` is not preinstalled.
   - Instead of forcing fragile Windows C++ builds, we index text aliases with `pg_trgm` GIN indexes and store `384-d` BGE embeddings as `Float[]` (`DOUBLE PRECISION[]`), scoring dot-products in Node V8 in `< 1 ms` per 1,000 founders.
   - Core models: `UserProfile`, `Startup`, `Founder`, `MatchResult` (`@@unique([userId, founderId])`), `EmailDraft`, `EmailTemplate`, `OutreachEvent`, plus `EmailBlocklist` & `DomainMxCache`.
3. **Deliverability & Follow-Up State Machine:**
   - Enforces **30–50 sends/day/mailbox** (warmup 10–15/day), **180–420s randomized jitter** within **09:30–17:30 IST**, **1.5%–2.0% hard bounce circuit breaker** (well below Gmail's `0.30%` spam ceiling), **Day 7 / 14 / 21** `In-Reply-To` threaded follow-ups, next-weekday retry on transient failures, and **RFC 8058 One-Click Unsubscribe** (`/api/unsubscribe/[token]`).
