# 7. Costs (`07-costs.md`)

> Deep-dive companion to `METHODOLOGY_MASTER.md` Section 7.

---

## 1. Complete Unit Economics & Infrastructure Cost Breakdown

| Subsystem | Local / MVP Evaluation (Default) | Production Single-User Self-Hosted | Commercial SaaS Stack (Per 1,000 Founders / Month) |
| :--- | :--- | :--- | :--- |
| **LLM Inference (Resume Parse + `[ai.connection]`)** | **$0.00** (`Ollama qwen2.5:7b-instruct` local) | **$0.00** (local GPU/CPU) | $5 – $25 / 1k (OpenAI GPT-4o / Claude API) |
| **Embeddings & Vector Store** | **$0.00** (`bge-small-en-v1.5` + Postgres `Float[]`) | **$0.00** | $25 – $70 / mo (Pinecone / managed vector DB) |
| **Indian Startup Data Sourcing** | **$0.00** (YC / Surge / Atoms / Antler / GitHub public) | **$0.00** | $49 – $119 / mo (Apollo.io) |
| **Email Discovery & Verification (1,000 Founders)** | **$0.00** (Node DNS MX + local SMTP + Mailpit) | **~$0.50 – $6.00 / 1k** (Hetzner CX22 `€3.79/mo` or Contabo `$5.28/mo` for Port 25) | $3.90 / 1k (MillionVerifier) to $8–$12.90 / 1k (ZeroBounce/Hunter) to **$75–$185+/1k** (Clay waterfall) |
| **Outreach Sequencer & CRM** | **$0.00** (Next.js + Postgres 18 + Mailpit) | **$0.00 – $5.00 / mo** (Own Google Workspace / Zoho mailbox) | $39 – $174 / mo (Smartlead / Instantly) |
| **Total Operating Cost** | **$0.00** | **~$0 – $6 / month** | **~$150 – $400+ / month** |

---

## 2. Why This Cost Structure Matters for Proofr & Indian Candidates

1. **Candidate Affordability (`₹0` vs `₹4,200/mo`):** `mpped.com` charges `$49.99/mo` (`~₹4,200+/mo`) to US IB students. By eliminating paid LLM, verification, and vector DB APIs, Indian students can run **Mapped India** locally at **zero rupee cost**.
2. **Founder-Scale Margin:** Even if Proofr deploys this engine centrally for thousands of candidates, self-hosting `qwen2.5:7b-instruct` + `bge-small-en-v1.5` + MIT `AfterShip/email-verifier` on a single `€3.79–€4.51/mo` Port-25-enabled VPS reduces marginal cost per 1,000 verified founders by **>95%** compared to Clay/Apollo waterfalls.
3. **Zero Hidden API Keys for Evaluation:** Any reviewer cloning the repo can run `docker compose up -d`, `npx prisma migrate dev --name init && npx prisma db seed`, and `pnpm dev` without provisioning a single credit card or external secret.
