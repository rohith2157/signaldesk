# 5. Tools and AI Used (`05-tools-and-ai-used.md`)

> Deep-dive companion to `METHODOLOGY_MASTER.md` Section 5.

---

## 1. Selection Criteria (Strict Zero-Key & Permissive License Rule)

Every dependency was vetted against three strict constraints:
1. **Zero Paid API Keys:** Everything runs locally or via standard open protocols (PostgreSQL 18, Ollama, ONNX Transformers.js, Node DNS/TCP, Mailpit).
2. **Permissive Licenses Only:** Only `MIT`, `MIT-0`, `Apache-2.0`, `ISC`, or `CC0-1.0` packages in the app runtime. We explicitly audited and **rejected AGPL-3.0 traps** (`PyMuPDF` and `ReacherHQ/check-if-email-exists`) that would taint a commercial web deployment.
3. **Graceful Local Fallbacks:** Every ML/network component degrades cleanly on 8 GB laptops or offline/firewalled networks.

---

## 2. Complete Tools & AI Matrix

| Component | Exact Tool / Model | Params / Size | License | Why Chosen Over Alternatives | Codebase Location |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **PDF Extraction** | `unjs/unpdf` (fallback: `pdf-parse`) | ~1.5 MB JS | **MIT** | Pure Node ESM (`runtime = 'nodejs'`), clean text output, avoids AGPL PyMuPDF | `src/lib/resume/parsePdf.ts` |
| **Primary Local LLM** | `ollama` + **`qwen2.5:7b-instruct`** | 7.61B (`Q4_K_M` ~4.7 GB, 8-10 GB RAM) | **Apache-2.0** | Best 7B JSON schema adherence via Ollama `format` parameter (~40-55 tps); beats `mistral:7b` which leaks markdown fences | `src/lib/ai/ollamaClient.ts`, `extractProfile.ts`, `connectionGenerator.ts` |
| **Laptop / Verifier LLM** | **`qwen3.5:4b`** / **`llama3.2:3b`** | 4B (~3.5 GB) / 3.21B (~2.0 GB) | **Apache-2.0** / **Llama 3.2** | Smooth 8 GB RAM operation; `llama3.2:3b` also serves as fast `MiniCheck` NLI verifier | `src/lib/ai/groundingVerifier.ts` |
| **Local Embeddings** | `@huggingface/transformers` + **`Xenova/bge-small-en-v1.5`** | 33.4M, **384-d**, 512 ctx | **Apache-2.0** / **MIT** | +5.9 MTEB points over `all-MiniLM-L6-v2` (62.17 vs 56.26); 1.5 KB/profile; 4x smaller than `nomic-embed-text` | `src/lib/ai/embeddings.ts` |
| **Fuzzy Search** | `krisk/Fuse` (`fuse.js`) + Postgres `pg_trgm` | ~25 KB JS | **Apache-2.0** | Instant alias/typo matching across Indian schools, cities, and CSV past chats | `src/lib/matching/fuzzyMatch.ts` |
| **Email Verification** | `node:dns` + `node:net` (`AfterShip/email-verifier` design) + `disposable-email-domains` | Node Core + JSON | **MIT** / **CC0-1.0** | Zero-dependency DNS MX + catch-all + `RCPT TO` pipeline; optional MIT Go sidecar in `services/aftership-verifier/` | `src/lib/email/verifyEmail.ts`, `disposableCheck.ts` |
| **Rich Email Composer** | `ueberdosis/tiptap` (`@tiptap/react`, `StarterKit`) | Lightweight JS | **MIT** | `Aptos 12pt` inline editing + `[ai.connection]` Cobalt span decorations; MIT core only | `src/components/inbox/EmailComposer.tsx` |
| **Kanban Board** | `clauderic/dnd-kit` (`@dnd-kit/core`, `sortable`) | ~15 KB JS | **MIT** | Accessible React 19 drag-and-drop CRM columns | `src/components/pipeline/KanbanBoard.tsx` |
| **SMTP & Sandbox** | `nodemailer` + `axllent/mailpit` (+ `Ethereal`) | Go binary / JS | **MIT-0** / **MIT** | Captures all dev/demo mail at `:1025` with inspection UI + REST API at `:8025` | `src/lib/email/mailer.ts`, `docker-compose.yml` |
