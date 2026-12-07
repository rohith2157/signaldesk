# Model Selection Matrix: Open-Source LLMs, Embeddings & Deterministic Fallbacks

> **Zero-Key Guarantee:** Every model below executes **100% locally at $0 marginal cost** via **Ollama** (`ollama/ollama`, MIT) or **Transformers.js** (`@huggingface/transformers`, Apache-2.0) inside Next.js 15 / Node.js 24.  
> **Grounded Sources:** Verified from Hugging Face model cards, Ollama library specifications, and peer-reviewed alphaXiv/arXiv benchmarks (`2309.07597`, `2402.01613`, `2002.10957`, `2305.14251`, `2404.10774`, `2501.03200`).

---

## 1. Local LLM Matrix (Ollama `http://localhost:11434`)

| Model (`OLLAMA_MODEL`) | Params & Quantization | Disk & RAM/VRAM | License | Benchmark & Capability Profile | WHY Chosen / Rejected | WHERE Used & HOW Invoked | Offline / Low-RAM Fallback |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`qwen2.5:7b-instruct`** *(Primary Default)* | ~7.61B (`Q4_K_M`) | ~4.7 GB disk<br>~8–10 GB RAM/VRAM | **Apache-2.0** | ~40–55 tps; top-tier 7B JSON schema adherence via Ollama `format` grammar constraint without markdown wrapper drift | **PRIMARY CHOICE:** Best balance of strict JSON extraction (resume parsing + grounded `[ai.connection]`), low hallucination rate, and permissive Apache-2.0 license | **1.** `src/lib/resume/extractProfile.ts` (`POST /api/profile/resume`)<br>**2.** `src/lib/ai/connectionGenerator.ts` (`POST /api/drafts/generate`)<br>**3.** Optional Top-15 `ConFit v3` re-rank explanation.<br>*Invocation:* `POST http://localhost:11434/api/chat` with `format: <JSONSchema>`, `temperature: 0` (extract) / `0.1` (draft) | Auto-downgrades to `qwen3.5:4b` or `llama3.2:3b` on low-RAM hosts; if Ollama daemon is stopped, falls back to deterministic regex/dictionary extractor + deterministic template bridge |
| **`qwen3.5:9b`** *(High-Accuracy Upgrade)* | ~9.0B dense (`Q4_K_M`) | ~5.6–6.6 GB disk<br>8 GB min / **12–16 GB** rec. | **Apache-2.0** | 256K native context, multimodal, strong tool-calling and toggleable thinking mode | **OPTIONAL 16GB+ UPGRADE:** Higher nuance on long resumes and multi-signal reasoning; requires disabling thinking mode on JSON calls so `<think>` tags do not break parsing | Configured via `.env` `OLLAMA_MODEL=qwen3.5:9b` (`think: false` / system directive for JSON routes) | Auto-fallback to `qwen2.5:7b-instruct` or `qwen3.5:4b` on timeout (`> 15s`) |
| **`qwen3.5:4b`** *(Balanced Laptop Tier)* | ~4.0B dense (`Q4_K_M`) | ~3.3–3.6 GB disk<br>4 GB min / **6–8 GB** rec. | **Apache-2.0** | 256K native context, runs comfortably on standard 8 GB developer laptops without swap thrashing | **LAPTOP DEFAULT ALT:** Best choice when `7B` exceeds available RAM on 8 GB Windows/Mac machines while keeping Apache-2.0 | Configured via `OLLAMA_MODEL=qwen3.5:4b` with thinking disabled for structured JSON extraction and `[ai.connection]` | Deterministic regex + Indian alias dictionary + deterministic template bridge |
| **`llama3.2:3b`** *(Ultra-Light Fallback & Verifier)* | ~3.21B (`Q4`) | ~2.0 GB disk<br>**6–8 GB** system RAM | **Llama 3.2 Community** | ~90–130 tps; handles flat JSON schemas cleanly (~80s% compliance on deep nested schemas unless flattened) | **ULTRA-LIGHT / MINI-CRITIC:** Tiny 2 GB download; ideal as an optional fast binary `MiniCheck`-style entailment verifier (`SUPPORTED \| UNSUPPORTED`) or ultra-low-RAM draft fallback | **1.** `OLLAMA_VERIFIER_MODEL=llama3.2:3b` (`src/lib/ai/groundingVerifier.ts`)<br>**2.** Fallback generator with flattened JSON schema | Deterministic entity-whitelist regex check (`0 ms` CPU) + deterministic slot template |
| **`mistral:7b`** *(Not Recommended)* | ~7.3B (`Q4`) | ~4.4 GB disk<br>~8 GB RAM | **Apache-2.0** | Older base weights; frequently wraps JSON in ` ```json ` markdown fences or emits conversational preamble | **REJECTED AS PRIMARY:** Lower strict JSON compliance than `qwen2.5:7b-instruct` at identical RAM footprint | Supported only if explicitly overridden (`OLLAMA_MODEL=mistral:7b`) with regex fence-stripping guard | Switch to `qwen2.5:7b-instruct` or deterministic extractor |

---

## 2. Local Embedding Models Matrix (`@huggingface/transformers` / Ollama)

| Model ID | Params & Storage | Vector Dim & Context | MTEB English Avg | License | WHY Chosen / Rejected | WHERE Used & HOW Invoked | Offline / Low-RAM Fallback |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`Xenova/bge-small-en-v1.5`** *(Primary Embedder)* | ~33.4M params<br>~130 MB ONNX | **384 dims**<br>**512 tokens** | **~62.17** (`2309.07597`) | **MIT** | **PRIMARY CHOICE:** Nearly matches 137M-param 768-d models at **4× fewer params** and **2× smaller vectors** (`1.5 KB` / profile); v1.5 removes strict query prefix fragility and runs `< 15 ms` on CPU inside Node.js | `src/lib/ai/embeddings.ts` using `@huggingface/transformers` (`pipeline('feature-extraction', 'Xenova/bge-small-en-v1.5')`, `{ pooling: 'mean', normalize: true }`). Pre-computes 384-d vectors (plus 3-facet `bio`, `career`, `stack` vectors for `ColBERT` Facet MaxSim) stored as `Float[]` in PostgreSQL 18 | Pre-cached ONNX weights in `./.cache/huggingface`; if missing or offline on cold boot, falls back to BM25/TF-IDF + `fuse.js` + IDF rarity matching |
| **`nomic-embed-text` (`v1.5`)** *(Long-Context Optional)* | ~137M params<br>~274 MB | **768 dims** (Matryoshka `512/256/128/64`)<br>**8,192 tokens** | **62.28** at 768d / **61.04** at 256d (`2402.01613`) | **Apache-2.0** | **LONG-DOC OPTIONAL UPGRADE:** Handles multi-page resumes/portfolios (`>512` tokens) without truncation and supports Matryoshka truncation to `256d`; requires Ollama daemon + task prefixes (`search_query:`, `search_document:`) | Optional via `EMBEDDING_PROVIDER=ollama` (`POST /api/embeddings` with `nomic-embed-text`) for multi-page technical CVs | Chunk long CV into 3 semantic facets (`bio`, `career`, `stack`) and embed with `Xenova/bge-small-en-v1.5` |
| **`Xenova/all-MiniLM-L6-v2`** *(Speed Fallback)* | ~22.7M params<br>~90 MB ONNX | **384 dims**<br>256 tokens | ~56.26 (`2002.10957`) | **Apache-2.0** | Faster CPU inference and smallest ONNX footprint, but 256-token cutoff truncates longer founder profiles and scores ~5.9 MTEB points lower on retrieval | Drop-in 384-d fallback via `EMBEDDING_MODEL=Xenova/all-MiniLM-L6-v2` (requires matching re-index) | Deterministic lexical BM25 + `pg_trgm` + `fuse.js` + IDF rarity scoring (`< 20 ms`) |

---

## 3. Auxiliary Non-LLM Engines & Algorithmic Components

| Component | Package / Tech | Latency & Footprint | License | WHY Chosen | WHERE & HOW Used |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **PDF Extraction** | `unjs/unpdf` (fallback `pdf-parse`) | `< 40 ms` / resume, ~5 MB | **MIT** | Pure ESM Node.js 24 execution (`export const runtime = 'nodejs'`), zero Python or AGPL PyMuPDF dependency | `src/lib/resume/parsePdf.ts` (`extractText(pdf, { mergePages: true })`) |
| **Fuzzy Alias & Search** | `PostgreSQL 18 pg_trgm` + `fuse.js` | `< 10 ms` per query | PostgreSQL / **Apache-2.0** | Handles Indian institution/company/city typos (`Karthik`/`Karthick`, `IITB`/`IIT Bombay`) at $0 | Stage-1 SQL search + `src/lib/matching/fuzzyMatch.ts` |
| **Rarity & Hybrid Fusion** | RRF ($k=60$) + IDF Rarity (`Robertson & Zaragoza 2009`) + Routine-Skill Blocklist | `< 2 ms` for 1,000 rows in V8 | Pure TypeScript | Prevents common traits (`Python`, `React`, `SQL`, `Bengaluru`) from drowning out rare high-trust overlaps (`IIT Guwahati`, `ClickHouse`, `Avishkar Hyperloop`, non-English languages, nationality ties) | `src/lib/matching/hybridRanker.ts` |
| **Email Verification** | Node `node:dns` + `node:net` (`AfterShip/email-verifier` logic) + `disposable-email-domains` | ~150 ms MX / ~1.5s SMTP | **MIT** / **CC0-1.0** | Avoids AGPL-3.0 `Reacher` copyleft & $3.90–$185/1k SaaS fees; transparent catch-all & Port-25 fallback | `src/lib/email/verifyEmail.ts` |
| **Grounding & Anti-Slop** | Deterministic Entity Audit + Regex Linter (`FActScore`/`CoVe`/`2606.12073`) | `< 2 ms` CPU | Pure TypeScript | Guarantees 0% hallucinated alumni/funding claims and catches LLM clichés (`"delve"`, `"synergy"`) | `src/lib/ai/groundingVerifier.ts` & `antiSlopLinter.ts` |

---

## 5. Archetype-to-Tone & Routine-Skill Rules (`res-mpped-india` + `PersonaMail 2602.17340`)

1. **Routine Skills Blocklist (mpped Oct 2026 Parity):** Common baseline skills (`Python`, `JavaScript`, `TypeScript`, `React`, `SQL`, `Java`, `C++`, `AWS`, `Git`, `Excel`, `PowerPoint`) are indexed for Stage-1 role filtering **only** and explicitly **excluded** from generating `[ai.connection]` hooks unless tied to a niche OSS contribution or competition (`ICPC`, `GSoC`, `SIH`, `Avishkar Hyperloop`).
2. **Non-English Language & Nationality Matching (mpped Oct/Nov 2026 Parity):** Shared spoken languages (`Hindi`, `Tamil`, `Telugu`, `Kannada`, `Marathi`, `Bengali`, `Gujarati`) and shared international study/work country ties enter the rarity scorer with elevated IDF weights.
3. **Indian Founder Archetype -> `PersonaMail` Tone Mapping:**
   - *Campus DeepTech Spin-off / YC AI Builder* -> `Founder-Direct` (crisp technical proof + GitHub/repo hook)
   - *Unicorn Mafia Operator / Institutional Veteran* -> `Operator-Metrics` / `Alumni-Warm` (shipped metric or shared company/campus tie)
   - *Bharat / Tier-2 Solver* -> `Hometown-Vernacular` (shared regional city or language kinship)

Because `@huggingface/transformers` loads ONNX Runtime native bindings (`onnxruntime-node`, `sharp`) and `unpdf` v2 is ESM-only for Node.js 24+, `next.config.mjs` **must** declare:

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: [
    "@huggingface/transformers",
    "onnxruntime-node",
    "sharp",
    "unpdf",
  ],
};

export default nextConfig;
```
