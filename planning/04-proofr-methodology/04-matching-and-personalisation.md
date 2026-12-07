# 4. Matching and Personalisation (`04-matching-and-personalisation.md`)

> Deep-dive companion to `METHODOLOGY_MASTER.md` Section 4.

---

## 1. Two-Stage Hybrid Matching & IDF Rarity Weighting

Inspired by LinkedIn Galene/Vespa, Google/Uber two-stage retrieval, `C-Pack/BGE` (`2309.07597`), `ColBERT` (`2004.12832`), `ConFit v3` (`2605.09760`), `PJB` (`2603.17386`), and Cormack et al. (2009) Reciprocal Rank Fusion:

1. **Why Single-Vector Embeddings Fail:** Averaging a 400-word resume into one 384-d vector dilutes rare exact matches like `"IIT Madras"`, `"ClickHouse"`, or `"Razorpay"`.
2. **Stage 1 (Suppression + Tri-Signal Recall -> Top 100):**
   - Suppress `isPastChat = true`, `OPTED_OUT`, `EmailBlocklist`, and active 14-day `Startup.cooldownUntil` co-founder locks.
   - Compute: (a) Dense cosine similarity via **`Xenova/bge-small-en-v1.5`** (384-d, 33.4M params, 512 tokens, MTEB ~62.17), (b) BM25 + PostgreSQL `pg_trgm` lexical score, and (c) Canonical overlap $A(U) \cap A(F)$ after stripping routine skills (`Python`, `React`, `SQL`, `AWS`, `Excel`).
3. **Stage 2 (Rarity-Weighted RRF + Indian Stage Prior):**
   $$\text{IDF}(a) = \ln\left(\frac{N - n(a) + 0.5}{n(a) + 0.5} + 1\right), \quad S_{\text{rare}}(U, F) = \sum_{a \in A(U) \cap A(F)} w_{\text{type}}(a) \cdot \text{IDF}(a)$$
   $$\text{RRF}_{k=60}(U, F) = \frac{0.40}{60 + r_{\text{dense}}} + \frac{0.25}{60 + r_{\text{bm25}}} + \frac{0.35}{60 + r_{\text{rare}}}$$
   $$\text{FinalScore}(U, F) = 0.45 \cdot \widetilde{\text{RRF}}_{k=60} + 0.35 \cdot \widetilde{S}_{\text{rare}} + 0.12 \cdot \text{StageReplyPrior}(F) + 0.08 \cdot \text{FreshnessHiring}(F)$$
   - `w_type`: `past_company = 1.5`, `alma_mater = 1.4`, `language = 1.3`, `niche_tech = 1.2`, `domain = 1.0`, `city = 0.6`.
   - `StageReplyPrior`: `SEED` (`1.0`) & `SERIES_A` (`0.85`) beat `GROWTH` (`0.25`).
   - Output includes `matchedSignalsJson` (`PJB`-style explainable spans) powering UI pills and `[ai.connection]`.

---

## 2. Grounded Personalisation & Anti-Slop Guardrails

Grounded in `FACTS Grounding` (`2501.03200`), `FActScore` (`2305.14251`), `MiniCheck` (`2404.10774`), `CoVe` (`2309.11495`), `LaMP` (`2304.11406`), `LongLaMP` (`2407.11016`), `PersonaMail` (`2602.17340`), `PersonalLLM` (`2409.20296`), and `"That's AI Slop, You Bot!"` (`2606.12073`):

1. **85% Fixed Human Scaffold:** Body stays `65–120 words` with a `3–8 word` connection-first subject, `15-minute intro chat` ask, and at most **Top 2** Profile-RAG resume bullets (`LaMP`).
2. **4-Layer Zero-Hallucination `[ai.connection]` Pipeline:**
   - **Layer 1 (AGC + Prompt-Injection Fence):** Serialize ONLY verified `matchedSignalsJson` + profile facts; isolate scraped startup summaries inside `<untrusted_context>` tags (OWASP LLM01).
   - **Layer 2 (Constrained Local LLM):** `qwen2.5:7b-instruct` via Ollama `format` JSON Schema (`temperature: 0.1`, `<= 22–35` words, external knowledge banned), styled to the founder's `PersonaMail` archetype (`Technical Builder`, `Operator`, `Concise Veteran`) and up to 3 user-edited `styleExemplars` (`PersonalLLM`).
   - **Layer 3 (Fail-Closed Audit):** (a) `FActScore`-style proper-noun & number whitelist against AGC; (b) **Anti-Slop Linter** banning `"delve"`, `"synergy"`, `"leverage"`, `"game-changer"`, `"hope this email finds you well"`, `> 1` `!`, `> 1` em-dash; (c) optional `llama3.2:3b` `MiniCheck` entailment (`SUPPORTED | UNSUPPORTED`).
   - **Layer 4 (Deterministic Slot Fallback):** If Ollama is offline or Layer 3 rejects, deterministically interpolate `matchedSignalsJson[0]` into vetted bridge prose -> **0% hallucination guaranteed**.
