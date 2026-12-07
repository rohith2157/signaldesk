# Verified GitHub Repositories: Clone vs. Install & Codebase Placement

Every repository, license, and install command below was verified against official GitHub repositories, npm/Go registries, and library documentation.

---

## 1. Master Repository & Package Matrix

| Module | GitHub Repository | Exact URL | Verified License | Mode | Exact Command | Where in Codebase |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **PDF Parsing (Primary JS)** | `unjs/unpdf` | https://github.com/unjs/unpdf | **MIT** | `pnpm add` | `pnpm add unpdf` | `src/lib/resume/parsePdf.ts` & `src/app/api/profile/parse/route.ts` |
| **PDF Parsing (Fallback JS)** | `mehmet-kozan/pdf-parse` | https://github.com/mehmet-kozan/pdf-parse | **MIT** | `pnpm add` | `pnpm add pdf-parse` | `src/lib/resume/fallbackPdf.ts` |
| **PDF Rendering / Low-Level** | `mozilla/pdf.js` | https://github.com/mozilla/pdf.js | **Apache-2.0** | `pnpm add` (optional) | `pnpm add pdfjs-dist` | `src/components/profile/ResumePreview.tsx` (optional) |
| **PDF Layout Analysis (Python, Optional)** | `docling-project/docling` | https://github.com/docling-project/docling | **MIT** | Reference / Optional CLI | `pip install docling` (or clone for batch scripts) | `scripts/docling_batch/` (offline multi-column benchmark) |
| **Email Verifier (Go Service / Reference)** | `AfterShip/email-verifier` | https://github.com/AfterShip/email-verifier | **MIT** | `git clone` (sidecar) or Go pkg | `git clone https://github.com/AfterShip/email-verifier.git` / `go get -u github.com/AfterShip/email-verifier` | `services/email-verifier/` (optional Go sidecar) or ported logic in `src/lib/email/verifyEmail.ts` |
| **Email Verifier (Reference Only — AGPL!)** | `ReacherHQ/check-if-email-exists` | https://github.com/reacherhq/check-if-email-exists | **AGPL-3.0** / Commercial | Study / Docker (dev only, do NOT embed in closed SaaS) | `docker run -p 8080:8080 reacherhq/backend:latest` | Reference architecture only; use MIT `AfterShip` logic in production |
| **Disposable Domains List** | `disposable-email-domains/disposable-email-domains` | https://github.com/disposable-email-domains/disposable-email-domains | **CC0-1.0** | `pnpm add` | `pnpm add disposable-email-domains` | `src/lib/email/disposableCheck.ts` |
| **SMTP Transport** | `nodemailer/nodemailer` | https://github.com/nodemailer/nodemailer | **MIT-0** | `pnpm add` | `pnpm add nodemailer` + `pnpm add -D @types/nodemailer` | `src/lib/email/mailer.ts` |
| **Local SMTP Sandbox & API** | `axllent/mailpit` | https://github.com/axllent/mailpit | **MIT** | Docker Compose / Binary | `docker compose up -d mailpit` (`axllent/mailpit:latest`) | `docker-compose.yml` (`1025` SMTP, `8025` UI/REST API) |
| **Preview SMTP Sandbox** | `nodemailer/ethereal` | https://github.com/nodemailer/ethereal | **MIT-0** | `nodemailer.createTestAccount()` | Built into `nodemailer` | `src/lib/email/mailer.ts` (`EMAIL_TRANSPORT=ethereal` fallback) |
| **Local Embeddings Runtime** | `huggingface/transformers.js` | https://github.com/huggingface/transformers.js | **Apache-2.0** | `pnpm add` | `pnpm add @huggingface/transformers` | `src/lib/ai/embeddings.ts` |
| **Fuzzy Search & Alias Matching** | `krisk/Fuse` | https://github.com/krisk/Fuse | **Apache-2.0** | `pnpm add` | `pnpm add fuse.js` | `src/lib/matching/fuzzyMatch.ts` & `src/components/directory/SearchBar.tsx` |
| **Local LLM Runner** | `ollama/ollama` | https://github.com/ollama/ollama | **MIT** | Local daemon / Docker | `ollama pull qwen2.5:7b-instruct` (or `qwen3.5:4b`) | `src/lib/ai/ollamaClient.ts` (`http://localhost:11434`) |
| **Full-Stack Web Framework** | `vercel/next.js` | https://github.com/vercel/next.js | **MIT** | `pnpm create` / `pnpm add` | `pnpm add next@15 react react-dom` | Root App Router (`src/app/`) |
| **Database ORM** | `prisma/prisma` | https://github.com/prisma/prisma | **Apache-2.0** | `pnpm add` | `pnpm add @prisma/client` + `pnpm add -D prisma` | `prisma/schema.prisma`, `src/lib/db.ts` |
| **CSS Framework** | `tailwindlabs/tailwindcss` | https://github.com/tailwindlabs/tailwindcss | **MIT** | `pnpm add -D` | `pnpm add -D tailwindcss` | `src/app/globals.css`, `tailwind.config.*` |
| **Rich-Text Email Editor** | `ueberdosis/tiptap` | https://github.com/ueberdosis/tiptap | **MIT** (core/StarterKit) | `pnpm add` | `pnpm add @tiptap/react @tiptap/pm @tiptap/starter-kit` | `src/components/inbox/EmailComposer.tsx` |
| **Kanban Drag-and-Drop** | `clauderic/dnd-kit` | https://github.com/clauderic/dnd-kit | **MIT** | `pnpm add` | `pnpm add @dnd-kit/core @dnd-kit/sortable` | `src/components/pipeline/KanbanBoard.tsx` |
| **Icon Set** | `lucide-icons/lucide` | https://github.com/lucide-icons/lucide | **ISC** | `pnpm add` | `pnpm add lucide-react` | All UI components (`src/components/**`) |

---

## 2. What We Install vs. What We Clone vs. What We Avoid

### A. Direct `pnpm` Install (Primary App Dependencies)
Run from the Next.js 15 app root (note: on Windows, run `pnpm add` commands with network access):

```bash
# Core runtime packages
pnpm add next@15 react react-dom @prisma/client unpdf @huggingface/transformers fuse.js nodemailer disposable-email-domains @tiptap/react @tiptap/pm @tiptap/starter-kit @dnd-kit/core @dnd-kit/sortable lucide-react

# Dev dependencies
pnpm add -D prisma tailwindcss @types/nodemailer
```

**Important Runtime & Bundling Notes (Verified):**
1. **`unpdf` v2.x Compatibility:** `unpdf` v2.x (e.g., `v2.2.3`) is **ESM-only** and requires **Node.js 24+** (`unpdf@^1` or `pdf-parse` can be used if the local machine runs Node 20/22). In Next.js 15 Route Handlers calling `unpdf`, explicitly set `export const runtime = 'nodejs';`.
2. **Next.js 15 + `@huggingface/transformers`:** Configure `serverExternalPackages` in `next.config.mjs` (stabilized in Next.js 15 from `serverComponentsExternalPackages`) so Next.js loads ONNX/WASM native bindings via Node rather than bundling them:
   ```javascript
   /** @type {import('next').NextConfig} */
   const nextConfig = {
     serverExternalPackages: [
       '@huggingface/transformers',
       'sharp',
       'onnxruntime-node',
       'unpdf',
     ],
   };
   export default nextConfig;
   ```
3. **Tiptap License Boundary:** Only install and use MIT-licensed core packages (`@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`). Do **not** pull proprietary/enterprise Tiptap extensions (collab cloud, paid AI extensions). Alternatively, for simple Aptos-styled plain/lightweight HTML email drafting (matching `mpped.com`'s minimal split-pane composer), `StarterKit` gives clean `<p>`, bold/italic, links, and bullet lists with zero bloat.

---

### B. What We Clone (`git clone`) or Run as Local Services

1. **`AfterShip/email-verifier` (MIT) — Optional Go Verification Microservice**
   - **Why clone:** `AfterShip/email-verifier` provides battle-tested DNS MX, syntax, role-account (`admin@`, `support@`), disposable domain, free-provider, and SMTP `RCPT TO` + catch-all detection in Go.
   - **Command:**
     ```bash
     git clone https://github.com/AfterShip/email-verifier.git services/aftership-verifier
     ```
   - **How used:** Either wrap its `NewVerifier().EnableSMTPCheck()` in a tiny ~40-line Go HTTP sidecar (`:8081/verify`) OR mirror its exact 5-step pipeline in TypeScript (`node:dns` + `node:net`) so the Next.js app has zero Go build dependency when running on a single machine.

2. **`axllent/mailpit` (MIT) — Local SMTP Capture & Verification UI**
   - **Why run via Docker Compose:** Captures 100% of outbound cold emails during development & Proofr demo evaluation without hitting real founders' inboxes, while exposing a clean web dashboard (`http://localhost:8025`) and REST API (`http://localhost:8025/api/v1/messages`).
   - **Docker Compose snippet (`docker-compose.yml`):**
     ```yaml
     services:
       mailpit:
         image: axllent/mailpit:latest
         container_name: mapped-mailpit
         restart: unless-stopped
         ports:
           - "1025:1025" # SMTP server port
           - "8025:8025" # Web UI & REST API
         environment:
           - MP_MAX_MESSAGES=5000
           - MP_DATABASE=/data/mailpit.db
         volumes:
           - mailpit_data:/data
     volumes:
       mailpit_data:
     ```

3. **`docling-project/docling` (MIT) — Optional Offline Layout-Aware PDF Benchmark**
   - **Why clone/install separately (not inside Next.js):** IBM Research's Docling excels at complex multi-column tables and layout recovery under an MIT license, whereas `unpdf` runs natively in Node.js with zero Python runtime overhead. Keep `docling` optional for offline dataset ingestion or evaluation scripts.

---

### C. Explicit Avoid List (License or Cost Traps)

| Repo / Tool | License / Cost Issue | Our Permissive Replacement |
| :--- | :--- | :--- |
| `pymupdf/PyMuPDF` | **AGPL-3.0** (requires open-sourcing entire hosted SaaS or buying Artifex commercial license) | `unjs/unpdf` (MIT) / `pdfjs-dist` (Apache-2.0) / `docling` (MIT) |
| `ReacherHQ/check-if-email-exists` | **AGPL-3.0** (dual-licensed with paid commercial tier) | `AfterShip/email-verifier` (MIT) + `disposable-email-domains` (CC0-1.0) |
| Tiptap Pro / Cloud Extensions | Commercial / Proprietary | `@tiptap/react` + `@tiptap/starter-kit` (MIT) |
| Hunter / Apollo / Clearbit / OpenAI APIs | Paid API keys | Local `node:dns` + SMTP `RCPT TO`, `ollama/ollama`, `@huggingface/transformers` |
