# Research 02: GitHub Open-Source Repositories & Open-Weights Models Scout

**Role:** Researcher 2 (`res-github`)  
**Scope:** 100% open-source, permissive-license (MIT / Apache-2.0 / ISC / CC0 / MIT-0) libraries, self-hosted tools, and local AI models with **zero paid API keys** for the **Proofr Founding Full-Stack Tech Internship** replica of `mpped.com` adapted for **Indian Startups & Founders**.

---

## Folder Index

| File | Purpose | Key Decisions & Takeaways |
| :--- | :--- | :--- |
| [README.md](file:///C:/Task_Intern/mapped/research/02-github-opensource/README.md) | Executive summary & license audit across all 5 modules | Enforces strict MIT/Apache-2.0/ISC/CC0 compliance; flags AGPL-3.0 traps (`ReacherHQ/check-if-email-exists`, `PyMuPDF`). |
| [repos-to-clone-and-reuse.md](file:///C:/Task_Intern/mapped/research/02-github-opensource/repos-to-clone-and-reuse.md) | Verified GitHub URLs, licenses, `git clone` vs `pnpm add` commands, and codebase placement | Complete package manifest for PDF parsing, email infra, embeddings/fuzzy matching, Ollama, Next.js 15, Prisma, TipTap, `@dnd-kit`, and Mailpit. |
| [open-source-models-comparison.md](file:///C:/Task_Intern/mapped/research/02-github-opensource/open-source-models-comparison.md) | Comparison of local LLMs (`qwen2.5:7b-instruct`, `qwen3.5`, `llama3.2:3b`, `mistral:7b`) & embeddings (`BAAI/bge-small-en-v1.5`, `all-MiniLM-L6-v2`) | Recommends `qwen2.5:7b-instruct` (or `qwen3.5:9b` / `qwen3.5:4b`) for strict JSON extraction & drafting, paired with `Xenova/bge-small-en-v1.5` (384-d) for ranking, plus deterministic offline fallbacks. |
| [email-verification-oss.md](file:///C:/Task_Intern/mapped/research/02-github-opensource/email-verification-oss.md) | Deep dive into MX lookup, SMTP `RCPT TO`, catch-all probing, Mailpit/Ethereal safe testing, and ethical/rate-limit rules | Explains `AfterShip/email-verifier` (MIT) vs `ReacherHQ` (AGPL-3.0), greylisting (`450`/`421`), Port 25 blocks, rDNS/PTR, and safe local testing via Mailpit (`1025`/`8025`). |

---

## Recommended Zero-Cost Open-Source Stack (Permissive Core)

1. **PDF Resume Parsing:** `unjs/unpdf` (MIT) inside Next.js 15 Route Handlers (`export const runtime = 'nodejs'`), with `mozilla/pdf.js` (`pdfjs-dist`, Apache-2.0) / `mehmet-kozan/pdf-parse` (MIT) as fallback and `docling-project/docling` (MIT) for optional complex multi-column Python batch parsing. **Avoid** `PyMuPDF` (AGPL-3.0) in hosted web apps.
2. **Email Finding, Verification & Safe Testing:**
   - **Disposable domain filtering:** `disposable-email-domains/disposable-email-domains` (CC0-1.0).
   - **Verification logic / microservice:** `AfterShip/email-verifier` (MIT, Go) or native Node `node:dns` + `node:net` SMTP handshake following its algorithm. **Avoid** bundling `ReacherHQ/check-if-email-exists` (AGPL-3.0 unless commercial license purchased) into proprietary/non-AGPL SaaS.
   - **Sending & Safe Sandbox:** `nodemailer/nodemailer` (MIT-0) -> `axllent/mailpit` (MIT, Docker ports `1025` SMTP / `8025` Web UI + REST API) locally, plus `nodemailer/ethereal` (MIT-0) for shareable preview links.
3. **Local Embeddings & Fuzzy Matching:**
   - `huggingface/transformers.js` (`@huggingface/transformers`, Apache-2.0) running **`Xenova/bge-small-en-v1.5`** (MIT, 384 dims, MTEB ~62.17) locally in Node.js (with `serverExternalPackages` in `next.config.*`), plus `sentence-transformers/all-MiniLM-L6-v2` (Apache-2.0, 384 dims, MTEB ~56.26) as a speed fallback.
   - `krisk/Fuse` (`fuse.js`, Apache-2.0) for client/server fuzzy search & Indian startup/college alias matching.
4. **Local LLM Serving (Zero Paid API Keys):**
   - `ollama/ollama` (MIT) serving **`qwen2.5:7b-instruct`** (Apache-2.0, ~7.6B params, ~4.7 GB Q4_K_M, ~8–10 GB RAM) as primary JSON extraction & email drafting model, or **`qwen3.5:4b` / `qwen3.5:9b`** (Apache-2.0, 256K context, toggleable thinking mode) on newer setups; **`llama3.2:3b`** (Llama 3.2 Community License, ~3.2B, ~2.0 GB Q4) for low-RAM machines.
5. **App Framework, DB, UI, Rich Editor & Kanban:**
   - `vercel/next.js` (Next.js 15, MIT), `prisma/prisma` (Apache-2.0 client/ORM) + local PostgreSQL 18, `tailwindlabs/tailwindcss` (MIT), `lucide-icons/lucide` (`lucide-react`, ISC), `clauderic/dnd-kit` (`@dnd-kit/core` + `@dnd-kit/sortable`, MIT), and `ueberdosis/tiptap` (`@tiptap/react` + `@tiptap/starter-kit` MIT core) or an Aptos-styled split-pane composer.

---

## License Compliance Gate (Summary)

| Component | Permissive Choice | License | Copyleft Risk Avoided |
| :--- | :--- | :--- | :--- |
| PDF Parsing | `unjs/unpdf`, `pdf-parse`, `pdfjs-dist`, `docling` | MIT / Apache-2.0 | `PyMuPDF` (AGPL-3.0) |
| Email Verifier | `AfterShip/email-verifier`, `disposable-email-domains` | MIT / CC0-1.0 | `ReacherHQ/check-if-email-exists` (AGPL-3.0) |
| Mail Sandbox | `axllent/mailpit`, `nodemailer`, `ethereal` | MIT / MIT-0 | Paid SMTP sandboxes |
| Embeddings & Search | `@huggingface/transformers`, `bge-small-en-v1.5`, `fuse.js` | Apache-2.0 / MIT | Paid OpenAI/Cohere embeddings |
| Local LLM | `ollama`, `qwen2.5:7b-instruct`, `qwen3.5` | MIT / Apache-2.0 | Paid LLM APIs |
| Editor & UI | `@tiptap/react` (core), `@dnd-kit/*`, `lucide-react` | MIT / ISC | Tiptap Pro/Enterprise paid extensions |
