# Clone, Install & Local Setup Guide (Zero Paid API Keys)

> **Verified Local Environment (Pre-Flight Check):**
> - **Node.js:** `v24.22.3` (satisfies `unpdf` v2 ESM requirement)
> - **pnpm:** `10.28.2`
> - **PostgreSQL:** `18.1` (`C:\Program Files\PostgreSQL\18\bin\psql.exe`, `localhost:5432`, user `postgres`)
> - **Docker:** `29.6.1` (for local Mailpit SMTP sandbox)
> - **Ollama CLI:** `0.32.1`
> - **Git:** `2.51.0.windows.1`

---

## 1. Exact GitHub Repositories & NPM Packages

### A. Primary Application Stack (`pnpm` Install — MIT / Apache-2.0 / ISC / CC0-1.0)

```powershell
# 1. Scaffold Next.js 15 App Router project (if starting fresh inside repo root)
pnpm create next-app@15 mapped-india --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
Set-Location mapped-india

# 2. Install verified permissive runtime dependencies
pnpm add next@15 react react-dom @prisma/client next-auth@5 @auth/prisma-adapter unpdf @huggingface/transformers fuse.js nodemailer disposable-email-domains fast-xml-parser robots-parser @tiptap/react @tiptap/pm @tiptap/starter-kit @dnd-kit/core @dnd-kit/sortable lucide-react zod

# 3. Install verified dev dependencies
pnpm add -D prisma tailwindcss @types/nodemailer tsx
```

> **Windows Sandbox Note:** When running `pnpm install` / `pnpm add` from an automated Windows sandbox environment, run package-changing `pnpm` commands outside the sandbox (`BypassSandbox: true`) per project workspace conventions.

### B. Repositories to `git clone` (`services/`, `scripts/` & Indian Startup Datasets)

| Repository | URL | License | Clone Command | When to Use |
| :--- | :--- | :--- | :--- | :--- |
| **`AfterShip/email-verifier`** | https://github.com/AfterShip/email-verifier | **MIT** | `git clone https://github.com/AfterShip/email-verifier.git services/aftership-verifier` | Optional: run as a tiny Go HTTP sidecar (`:8081`) if preferred over our pure Node `node:dns` + `node:net` port in `src/lib/email/verifyEmail.ts`. |
| **`docling-project/docling`** | https://github.com/docling-project/docling | **MIT** | `git clone https://github.com/docling-project/docling.git scripts/docling` | Optional offline Python benchmark for complex multi-column academic CVs. |
| **`rshetye/AwesomeIndiaStartups`** | https://github.com/rshetye/AwesomeIndiaStartups | Public Repo | `git clone https://github.com/rshetye/AwesomeIndiaStartups.git data/sources/awesome-india` | Public Indian startup list (CSV/Markdown) used to supplement our 66-startup verified Seed/Series A seed cohort (`prisma/seed.ts`). |
| **`Anjibansal/Startup-dataset-Analysis`** | https://github.com/Anjibansal/Startup-dataset-Analysis | Public Repo | `git clone https://github.com/Anjibansal/Startup-dataset-Analysis.git data/sources/startup-analysis` | Public Indian startup funding/sector dataset (`Company, Sector, HQ, Funding Status`) for entity normalization tests. |
| **`Laxmisneha05/Indian_Startups_Analysis`** | https://github.com/Laxmisneha05/Indian_Startups_Analysis | Public Repo | `git clone https://github.com/Laxmisneha05/Indian_Startups_Analysis.git data/sources/indian-startups-csv` | Additional Indian startup founder & city CSV corpus for scale-testing Stage-1 `pg_trgm` retrieval. |
| **`jeet-43/indian-startup-funding-analysis`** | https://github.com/jeet-43/indian-startup-funding-analysis | Public Repo | `git clone https://github.com/jeet-43/indian-startup-funding-analysis.git data/sources/indian-funding` | Historical funding stage tags for calibrating `StageReplyPrior` across Seed/Series A vs Growth teams. |

*(Fallback JS PDF parser `mehmet-kozan/pdf-parse` is installed via `pnpm add pdf-parse` under MIT license if needed for non-standard PDFs.)*

### C. Explicit License & Cost Avoid List
- **DO NOT embed `ReacherHQ/check-if-email-exists`** (AGPL-3.0 / commercial dual license — study protocol behavior only; use MIT `AfterShip/email-verifier` logic in code).
- **DO NOT install `pymupdf/PyMuPDF`** (AGPL-3.0 — use MIT `unpdf` / `docling` or Apache-2.0 `pdfjs-dist`).
- **DO NOT install Tiptap Pro extensions** (proprietary — stick to `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit` MIT core).
- **ZERO paid keys:** No OpenAI, Anthropic, Hunter, Apollo, Clay, or ZeroBounce keys anywhere in `.env`.

---

## 2. Docker Compose (`docker-compose.yml` — Mailpit Safe SMTP Sandbox)

Create `docker-compose.yml` in the project root to run **Mailpit** (`axllent/mailpit`, MIT) for 100% safe outbound email inspection:

```yaml
services:
  mailpit:
    image: axllent/mailpit:latest
    container_name: mapped-mailpit
    restart: unless-stopped
    ports:
      - "1025:1025" # Local SMTP sink
      - "8025:8025" # Web Inbox UI & REST API (/api/v1/messages)
    environment:
      MP_MAX_MESSAGES: "5000"
      MP_DATABASE: "/data/mailpit.db"
    volumes:
      - mailpit_data:/data

volumes:
  mailpit_data:
```

Start Mailpit:
```powershell
docker compose up -d mailpit
# Open http://localhost:8025 to inspect every test-sent founder email
```

*(Optional fallback if Docker is unavailable: set `EMAIL_TRANSPORT=ethereal` to auto-generate ephemeral preview links via `nodemailer.createTestAccount()`, MIT-0.)*

---

## 3. Zero-Key `.env` & Local PostgreSQL 18 Setup

### A. `.env.local` / `.env` Template (Zero Paid Keys)

```dotenv
# Local PostgreSQL 18.1 (Default local development credentials)
DATABASE_URL="postgresql://postgres:8333035340@localhost:5432/mapped_india?schema=public"

# Local Ollama Daemon (zero API key)
OLLAMA_BASE_URL="http://localhost:11434"
OLLAMA_MODEL="qwen2.5:7b-instruct"
# Low-RAM laptops: switch to "qwen3.5:4b" or "llama3.2:3b"
OLLAMA_VERIFIER_MODEL="llama3.2:3b"

# Local Transformers.js ONNX Embeddings
EMBEDDING_MODEL="Xenova/bge-small-en-v1.5"
HF_CACHE_DIR="./.cache/huggingface"

# Safe-Mode Outbound Mail (Mailpit by default)
SAFE_MODE_DEFAULT="true"
EMAIL_TRANSPORT="mailpit"
SMTP_HOST="127.0.0.1"
SMTP_PORT="1025"
SMTP_SECURE="false"
DAILY_SEND_CAP="15"

# Email Finder Controls
ENABLE_SMTP_PROBE="true"
SMTP_PROBE_TIMEOUT_MS="4000"
DOMAIN_CACHE_TTL_DAYS="14"
```

### B. Create Database & Run Prisma Migration on PostgreSQL 18.1

```powershell
# 1. Ensure local PostgreSQL 18 database exists
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -h localhost -p 5432 -U postgres -c "CREATE DATABASE mapped_india;"

# 2. Enable bundled PostgreSQL 18 extensions (no external compilation needed)
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -h localhost -p 5432 -U postgres -d mapped_india -c "CREATE EXTENSION IF NOT EXISTS pg_trgm; CREATE EXTENSION IF NOT EXISTS unaccent; CREATE EXTENSION IF NOT EXISTS citext;"

# 3. Initialize & run Prisma migrations + generate client
pnpm exec prisma migrate dev --name init
pnpm exec prisma generate

# 4. Seed 66+ curated Indian Startups & Founders (AI/Infra, FinTech, SaaS, Consumer, DeepTech) + default mpped EmailTemplates
pnpm exec tsx prisma/seed.ts
```

---

## 4. Local Ollama & ONNX Model Warmup

```powershell
# 1. Start Ollama daemon (in separate terminal or Windows background service)
ollama serve

# 2. Pull primary Apache-2.0 structured JSON + drafting model (~4.7 GB)
ollama pull qwen2.5:7b-instruct

# 3. Optional low-RAM fallback & MiniCheck verifier (~2.0 GB)
ollama pull llama3.2:3b

# 4. Pre-warm Xenova/bge-small-en-v1.5 ONNX weights into ./.cache/huggingface (~130 MB)
pnpm exec tsx scripts/warmup-embeddings.ts
```

---

## 5. Verification Smoke Test Commands

```powershell
# 1. Start Next.js 15 dev server
pnpm dev

# 2. Verify PostgreSQL + Mailpit + Ollama health endpoint
curl.exe -s http://localhost:3000/api/health

# 3. Verify Mailpit inbox API responds
curl.exe -s http://localhost:8025/api/v1/messages

# 4. Run Golden Grounding & Anti-Slop Eval Suite (zero-hallucination gate)
pnpm test:evals
```
