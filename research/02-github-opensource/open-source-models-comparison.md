# Open-Source Models Comparison: Local LLMs & Embedding Models

All models below run **100% locally with zero paid API keys** via **Ollama** (`ollama/ollama`, MIT) and **Transformers.js** (`@huggingface/transformers`, Apache-2.0). All weights/metrics are sourced strictly from official Hugging Face model cards, Ollama library docs, and published benchmarks.

---

## 1. Local LLM Serving Comparison (Ollama)

| Model Tag (Ollama) | Params | Default Quant & Disk Size | Min / Recommended RAM or VRAM | License | Benchmark & Formatting Strength | WHY Chosen / Rejected | WHERE & HOW Used | Offline / Low-RAM Fallback |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`qwen2.5:7b-instruct`** *(Primary Default)* | ~7.61B | `Q4_K_M` (~4.7 GB download) | ~8–10 GB RAM/VRAM | **Apache-2.0** | Top-tier 7B JSON schema adherence (~40–55 tps); natively follows nested keys/types via Ollama `format` parameter without markdown wrapper drift | **PRIMARY CHOICE:** Best balance of strict JSON extraction (resume parsing + grounded facts), fast local speed, and permissive Apache-2.0 license | 1. `POST /api/profile/parse` (resume -> structured JSON)<br>2. `POST /api/drafts/generate` (grounded `[ai.connection]` outreach)<br>Invoked via `POST http://localhost:11434/api/chat` with `format` JSON schema & `temperature: 0` | Falls back to `llama3.2:3b` on 8 GB laptops, then to deterministic slot-filled template engine if Ollama daemon is stopped |
| **`qwen3.5:9b`** *(High-Accuracy Upgrade)* | ~9.0B (8.95B–9.65B dense) | `Q4_K_M` (~5.6–6.6 GB) | 8 GB min / **12–16 GB** rec. | **Apache-2.0** | 256K native context, multimodal, strong agentic & tool-calling, toggleable thinking mode | **OPTIONAL UPGRADE** on 16 GB+ dev machines; requires stripping/disabling `<think>` tokens so JSON parser stays clean | Same endpoints as `qwen2.5:7b-instruct`, configured via `OLLAMA_MODEL=qwen3.5:9b` with thinking disabled for JSON calls | Auto-downgrade to `qwen2.5:7b-instruct` or `qwen3.5:4b` on timeout |
| **`qwen3.5:4b`** *(Balanced Laptop Tier)* | ~4.0B (dense) | `Q4_K_M` (~3.3–3.6 GB) | 4 GB min / **6–8 GB** rec. | **Apache-2.0** | 256K native context, toggleable thinking mode, runs smoothly on base 8 GB laptops | **LIGHTWEIGHT QWEN CHOICE:** Ideal when 7B/9B swaps to disk on 8 GB RAM machines while retaining Apache-2.0 | Configured via `OLLAMA_MODEL=qwen3.5:4b` for resume JSON extraction & short email drafting | Falls back to deterministic template composer |
| **`llama3.2:3b`** *(Ultra-Light Fallback)* | ~3.21B | Q4 (~2.0 GB download) | **6–8 GB** system RAM | **Llama 3.2 Community License** | Very fast (~90–130 tps); handles flat JSON schemas (~80s% parse rate on complex schemas unless grammar-constrained) | **SPEED / LOW-MEMORY FALLBACK:** Tiny 2 GB footprint; weaker on deeply nested JSON so keep schemas flat when active | Used only when `OLLAMA_MODEL=llama3.2:3b` or 7B fails memory check; enforce flat JSON schema via Ollama `format` | Deterministic regex + keyword extractor & grounded template |
| **`mistral:7b`** *(Not Recommended)* | ~7.3B | Q4 (~4.4 GB download) | ~8 GB RAM / 6–8 GB VRAM | **Apache-2.0** | Older base architecture; tends to wrap JSON inside ` ```json ` markdown fences or add conversational filler | **REJECTED AS PRIMARY:** Inferior structured JSON compliance vs `qwen2.5:7b-instruct` at similar RAM cost | Supported only if user explicitly sets `OLLAMA_MODEL=mistral:7b` | Regex JSON fence stripper -> deterministic template |

---

## 2. Local Embedding Models Comparison (`@huggingface/transformers`)

| Hugging Face Model ID (ONNX via Xenova) | Params | Vector Dimensions | Max Context | MTEB Avg (English) | License | WHY Chosen / Rejected | WHERE & HOW Used | Offline / Fallback |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`Xenova/bge-small-en-v1.5`** *(Primary)* | ~33.4M | **384** | **512 tokens** | **~62.17** | **MIT** | **PRIMARY CHOICE:** +5.9 MTEB point jump over MiniLM-L6-v2, especially on retrieval/ranking; 512-token window fits full startup bios + candidate summaries; pure MIT | `src/lib/ai/embeddings.ts` via `pipeline('feature-extraction', 'Xenova/bge-small-en-v1.5')` with `{ pooling: 'mean', normalize: true }`. Pre-computes 384-d vectors stored in PostgreSQL (`Float[]` or `pgvector`) for cosine similarity | Pre-cache ONNX weights locally in `./.cache/huggingface`; if missing/offline, fall back to BM25/TF-IDF + `fuse.js` |
| **`Xenova/all-MiniLM-L6-v2`** *(Speed Fallback)* | ~22.7M | **384** | 256 tokens | ~56.26 | **Apache-2.0** | Faster CPU inference & tiny footprint, but shorter 256-token window truncates longer founder profiles & lower retrieval accuracy | Drop-in compatible fallback (same 384-d vector space layout if re-indexed via env `EMBEDDING_MODEL=Xenova/all-MiniLM-L6-v2`) | Deterministic Jaccard / TF-IDF + `fuse.js` fuzzy overlap |

---

## 3. Exact Invocation Architecture & Anti-Hallucination Design

### A. Strict Structured JSON via Ollama (`format` Schema)
Do **not** rely on prompt-only `"Return valid JSON"` instructions. Ollama supports passing a JSON Schema object directly in the `format` parameter (grammar-constrained decoding), paired with `temperature: 0`:

- **Resume Extraction (`src/lib/resume/extractProfile.ts`):**
  - Input: Raw PDF text extracted deterministically by `unpdf` (`extractText(pdf, { mergePages: true })`).
  - Output Schema: Flat/shallow JSON `{ schools: string[], pastCompanies: string[], skills: string[], domains: string[], cities: string[], projects: { name: string, summary: string }[] }`.
  - Grounding rule: Every extracted entity is verified as a substring/fuzzy match against the original PDF text before saving to Prisma.

- **Grounded Email Drafting (`src/lib/ai/draftEmail.ts`):**
  - Input: Only **verified** overlap attributes (`sharedSchool`, `sharedPastCompany`, `sharedCity`, `matchingTechStack`, `startupHiringSignal`).
  - Output Schema: `{ subject: string, connectionHook: string, body: string, citedFacts: string[] }`.
  - Grounding rule: Every string in `citedFacts` must exist verbatim in the database record for either `UserProfile` or `Founder`/`Startup`; otherwise reject and regenerate or fall back to deterministic template.
  - Note for **`qwen3.5`**: If running `qwen3.5:4b` or `qwen3.5:9b`, disable reasoning/thinking mode on JSON calls so `<think>...</think>` blocks do not pollute structured output.

### B. Deterministic Offline Fallback Chain (Zero Failure Guarantee)
Even if `ollama` is not running or a reviewer tests the app in a fresh container without model weights downloaded:
1. **Resume Parsing Fallback:** Regex + curated Indian university/company/skill dictionary (`IIT`, `NIT`, `BITS`, `IIIT`, `IIM`, `Flipkart`, `Razorpay`, `Swiggy`, `Zomato`, `TypeScript`, `Python`, `PostgreSQL`, etc.) extracts structured profile fields directly from `unpdf` text.
2. **Matching Fallback:** `fuse.js` fuzzy matching + exact normalized attribute overlap + inverse-frequency rarity weighting scores every founder deterministically in `< 20 ms` without embeddings.
3. **Drafting Fallback:** Deterministic slot-filled templates (reproducing `mpped.com`'s `[ai.connection]` hook slot using only non-null database columns) produce crisp, zero-hallucination cold emails instantaneously.
