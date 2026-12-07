# Section 02 — Models & Tools (`MODELS_AND_TOOLS.md`)

| Layer / Need | Exact Library / Model | License | Params / Footprint | WHY Chosen | WHERE in Codebase | HOW Implemented |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Primary PDF Extractor** | `unjs/unpdf` (`unpdf`) | **MIT** | ~1.5 MB JS | Pure TypeScript/Node serverless-ready PDF.js wrapper; MIT license (unlike AGPL PyMuPDF) | `src/lib/resume/parsePdf.ts` | `extractText(uint8Array, { mergePages: true })` inside `runtime = 'nodejs'` route |
| **Fallback PDF Extractor** | `mehmet-kozan/pdf-parse` | **MIT** | Lightweight Node | Handles legacy/quirky PDF streams if `unpdf` yields empty text | `src/lib/resume/parsePdf.ts` | Catch/empty-text fallback before returning `400` |
| **Optional Batch Layout** | `docling-project/docling` | **MIT** | Python CLI | Best-in-class multi-column resume layout recovery for offline benchmarks | `scripts/docling_batch/` | Not inside Next.js runtime; optional offline CLI eval only |
| **Primary Structured Extractor LLM** | `ollama` + **`qwen2.5:7b-instruct`** | **MIT** / **Apache-2.0** | 7.61B (`Q4_K_M` ~4.7 GB, 8-10 GB RAM) | Top-tier 7B JSON schema adherence (~40-55 tps) using Ollama's native `format` grammar constraint | `src/lib/resume/extractProfile.ts` | `POST http://localhost:11434/api/chat` with `format: <JSONSchema>`, `temperature: 0` |
| **Laptop / Low-RAM Fallback LLM** | **`qwen3.5:4b`** or **`llama3.2:3b`** | **Apache-2.0** / **Llama 3.2** | 4B (~3.5 GB) / 3.21B (~2.0 GB) | Runs smoothly on 8 GB RAM laptops; disable `<think>` on `qwen3.5:4b` | `src/lib/ai/ollamaClient.ts` | Controlled via `OLLAMA_MODEL` env or automatic memory/timeout downgrade |
| **Offline Deterministic Extractor** | Custom Regex + Indian Canonical Dictionary | **MIT (In-house)** | `< 1 ms`, 0 MB | Guarantees 100% uptime if Ollama daemon is stopped or unavailable in CI/Docker | `src/lib/resume/regexFallback.ts` | Tokenizes text against 26+ Indian colleges, 10+ tech mafias, 120+ skills, and regex sections |
| **Local Dense Embedder** | `@huggingface/transformers` + **`Xenova/bge-small-en-v1.5`** | **Apache-2.0** / **MIT** | 33.4M params, **384-d**, 512 tok | +5.9 MTEB gain over MiniLM (62.17 vs 56.26); 1.5 KB/profile; zero GPU required | `src/lib/ai/embeddings.ts` | `pipeline('feature-extraction', 'Xenova/bge-small-en-v1.5')` with `serverExternalPackages` in `next.config.mjs` |
| **Speed / Tiny Embedder Fallback** | **`Xenova/all-MiniLM-L6-v2`** | **Apache-2.0** | 22.7M params, 384-d, 256 tok | Drop-in 384-d alternative when faster CPU cold-start is preferred | `src/lib/ai/embeddings.ts` | Selected via `EMBEDDING_MODEL` env var; offline fallback to `fuse.js` + TF-IDF |

### Runtime Guardrails
- `next.config.mjs` must include `serverExternalPackages: ['@huggingface/transformers', 'sharp', 'onnxruntime-node', 'unpdf']`.
- Local Hugging Face ONNX weights cached in `./.cache/huggingface` so repeat boots are 100% offline.
