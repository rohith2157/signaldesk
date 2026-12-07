# Matching & Retrieval Research (alphaXiv / arXiv)

**Purpose:** Ground our Candidate-to-Indian-Startup-Founder matching engine in proven neural information retrieval, hybrid sparse+dense fusion, rarity weighting, and person-profile ranking literature—all runnable locally at **$0 cost** without paid APIs.

---

## 1. Core Embedding & Retrieval Papers (Models, Dimensions & Benchmarks)

### 1.1 BGE / C-Pack & BGE Reranker
* **Paper:** *C-Pack: Packed Resources For General Chinese Embeddings* (covers BGE English models & FlagEmbedding / BGE Reranker)
* **arXiv / alphaXiv:** [`2309.07597`](https://arxiv.org/abs/2309.07597) | [alphaxiv.org/abs/2309.07597](https://www.alphaxiv.org/abs/2309.07597)
* **Model Specifications:**
  * `BAAI/bge-small-en-v1.5`: **33.4M params**, **384 dimensions**, **512 token** max context, **MTEB English Avg ~62.17**. Version 1.5 refines similarity score distribution so cosine similarities spread cleanly without requiring mandatory query instruction prefixes.
  * `BAAI/bge-base-en-v1.5`: **768 dimensions**, 512 tokens.
  * `BAAI/bge-large-en-v1.5`: **1024 dimensions**, 512 tokens.
* **Why Chosen:** Best accuracy-to-compute ratio for CPU-only Node.js (`@huggingface/transformers` / `Xenova/bge-small-en-v1.5`). At 384d (`float32`), 1,000 founder profiles occupy only `1.54 MB` in PostgreSQL/memory.

### 1.2 BGE-M3 (Multi-Functionality Hybrid Benchmark)
* **Paper:** *M3-Embedding: Multi-Linguality, Multi-Functionality, Multi-Granularity Text Embeddings Through Self-Knowledge Distillation*
* **arXiv / alphaXiv:** [`2402.03216`](https://arxiv.org/abs/2402.03216) | [alphaxiv.org/abs/2402.03216](https://www.alphaxiv.org/abs/2402.03216)
* **Model Specifications:** **1024 dimensions** dense + learned sparse lexical weights (BM25-like) + ColBERT-style multi-vector, **8,192 token** context.
* **How Applied:** Too heavy (~560M+ params) for default CPU edge latency, but its **three-signal architecture** (Dense Semantic + Sparse Lexical + Multi-Vector Field Alignment) serves as the exact architectural blueprint for our modular hybrid ranker.

### 1.3 Nomic Embed v1.5 (Long-Context + Matryoshka Dimensions)
* **Paper:** *Nomic Embed: Training a Reproducible Long Context Text Embedder*
* **arXiv / alphaXiv:** [`2402.01613`](https://arxiv.org/abs/2402.01613) | [alphaxiv.org/abs/2402.01613](https://www.alphaxiv.org/abs/2402.01613)
* **Model Specifications:** **137M params**, **768 dimensions** default (Matryoshka Representation Learning supporting truncation to **512 / 256 / 128 / 64d**), **8,192 token** context (Nomic BERT with RoPE + SwiGLU). Requires task prefixes (`search_query:`, `search_document:`).
* **MTEB English Avg Scaling:** `62.28` (768d) | `61.96` (512d) | `61.04` (256d) | `59.34` (128d) | `56.10` (64d).
* **Where Applied:** Optional Ollama embedder (`nomic-embed-text`) when parsing very long resumes/portfolios (>512 tokens) or when running Matryoshka 256d fast pre-filtering.

### 1.4 E5 Family (Contrastive Bi-Encoder Baseline)
* **Papers:**
  * *Text Embeddings by Weakly-Supervised Contrastive Pre-training* — [`2212.03533`](https://arxiv.org/abs/2212.03533) | [alphaxiv.org/abs/2212.03533](https://www.alphaxiv.org/abs/2212.03533)
  * *Improving Text Embeddings with Large Language Models* — [`2402.05672`](https://arxiv.org/abs/2402.05672) | [alphaxiv.org/abs/2402.05672](https://www.alphaxiv.org/abs/2402.05672)
* **Model Specifications:** `intfloat/e5-small-v2`: **33.4M params**, **384 dimensions**, **512 tokens**, **MTEB ~62.2**. Requires mandatory `query: ` and `passage: ` prefixes during inference.
* **Comparison Verdict:** Equivalent MTEB to `bge-small-en-v1.5`, but `bge-small-en-v1.5` avoids strict prefix fragility on short structured profile snippets.

### 1.5 Sentence-BERT & MiniLM (Foundational Siamese Compression)
* **Papers:**
  * *Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks* (Reimers & Gurevych, EMNLP 2019) — [`1908.10084`](https://arxiv.org/abs/1908.10084) | [alphaxiv.org/abs/1908.10084](https://www.alphaxiv.org/abs/1908.10084)
  * *MiniLM: Deep Self-Attention Distillation for Task-Agnostic Compression of Pre-Trained Transformers* (Wang et al.) — [`2002.10957`](https://arxiv.org/abs/2002.10957) | [alphaxiv.org/abs/2002.10957](https://www.alphaxiv.org/abs/2002.10957)
* **Why Relevant:** Explains why pre-computing founder profile embeddings offline (`O(1)` per query lookup via cosine similarity) beats cross-encoding every `(candidate, founder)` pair, and validates 384d MiniLM (`all-MiniLM-L6-v2`) as an ultra-fast fallback embedder if `bge-small-en-v1.5` is unavailable.

---

## 2. Late Interaction, Learned Sparse & Hybrid Fusion Papers

### 2.1 ColBERT & ColBERTv2 (Token/Field-Level Late Interaction)
* **Papers:**
  * *ColBERT: Efficient and Effective Passage Search via Contextualized Late Interaction over BERT* — [`2004.12832`](https://arxiv.org/abs/2004.12832) | [alphaxiv.org/abs/2004.12832](https://www.alphaxiv.org/abs/2004.12832)
  * *ColBERTv2: Effective and Efficient Retrieval via Lightweight Late Interaction* — [`2112.01488`](https://arxiv.org/abs/2112.01488) | [alphaxiv.org/abs/2112.01488](https://www.alphaxiv.org/abs/2112.01488)
* **Core Insight:** Single-vector embeddings suffer from an **information bottleneck** when compressing multi-faceted profiles (college + past companies + tech stack + domain + city) into one vector. ColBERT preserves token-level vectors and scores via **MaxSim**:
  $$S_{\text{MaxSim}}(Q, D) = \sum_{i \in Q} \max_{j \in D} \left( E_{q_i} \cdot E_{d_j}^T \right)$$
* **Practical Adaptation for Our App (Zero-Overhead "Structured MaxSim"):** Storing full per-token ColBERT matrices is unnecessary for 60–500 Indian startups. Instead, we embed **3 distinct semantic facets** per candidate & founder (`bio/domain`, `career/companies`, `tech_stack/projects`) and compute **Facet-Level MaxSim**—preventing a founder's SaaS bio from diluting an exact `"PyTorch"` or `"UPI"` stack match.

### 2.2 SPLADE (Learned Sparse Expansion)
* **Paper:** *SPLADE: Sparse Lexical and Expansion Model for First Stage Ranking* (Formal et al., SIGIR 2021)
* **arXiv / alphaXiv:** [`2107.05720`](https://arxiv.org/abs/2107.05720) | [alphaxiv.org/abs/2107.05720](https://www.alphaxiv.org/abs/2107.05720)
* **Core Insight:** Bridges lexical bag-of-words and semantic synonyms via sparse term expansion. In our stack, we emulate lexical expansion deterministically using our **Indian Institution/City/Tech Alias Dictionary** (e.g., expanding `IITB` $\leftrightarrow$ `IIT Bombay`, `Bengaluru` $\leftrightarrow$ `Bangalore`, `FinTech` $\leftrightarrow$ `Payments / UPI / Lending`) before sparse BM25/exact scoring.

### 2.3 Reciprocal Rank Fusion (RRF)
* **Paper:** Cormack, G. V., Clarke, C. L., & Büttcher, S. (2009). *Reciprocal Rank Fusion Outperforms Condorcet and Individual Rank Learning Methods*. SIGIR 2009.
* **Formula:**
  $$\text{RRF\_score}(f) = \sum_{m \in \{\text{Dense}, \text{Sparse/BM25}, \text{Attribute}\}} \frac{w_m}{k + \text{rank}_m(f)}, \quad k = 60$$
* **Why Critical:** Dense cosine similarities ($\in [-1, 1]$) and BM25/rarity scores ($\in [0, \infty)$) live on incompatible scales. RRF makes multi-signal fusion **scale-invariant and hyperparameter-safe** without needing supervised training data.

### 2.4 BM25 & Inverse Document Frequency (IDF) Rarity Weighting
* **Reference:** Robertson, S. & Zaragoza, H. (2009). *The Probabilistic Relevance Framework: BM25 and Beyond*. Foundations and Trends in Information Retrieval.
* **Rarity Weighting Math for Founder Matching:**
  Sharing `"Bengaluru"` with 35 out of 60 founders is far weaker than sharing `"IIT Guwahati"` (2/60) or `"Razorpay"` (3/60) or `"Rust"` (4/60). Using smoothed IDF:
  $$\text{IDF}(a) = \ln\left(\frac{N - n(a) + 0.5}{n(a) + 0.5} + 1\right)$$
  where $N$ is total founders in the DB and $n(a)$ is the number of founders sharing attribute $a$.
  * Example ($N=60$):
    * Common attribute (`Bengaluru`, $n=30$): $\text{IDF} \approx \ln(1.0 + 1) = 0.69$
    * Rare attribute (`IIT Guwahati`, $n=2$): $\text{IDF} \approx \ln(23.2 + 1) = 3.19$ (**4.6x higher signal!**)

---

## 3. Domain-Specific Resume-to-Profile & Person-Job Matching Papers

### 3.1 ConFit Series (`ConFit`, `ConFit v2`, `ConFit v3`)
* **ConFit:** *ConFit: Improving Resume-Job Matching using Data Augmentation and Contrastive Learning* (Yu et al.) — [`2401.16349`](https://arxiv.org/abs/2401.16349) | [alphaxiv.org/abs/2401.16349](https://www.alphaxiv.org/abs/2401.16349)
  * **Finding:** Overcomes interaction sparsity in person-profile matching by paraphrasing resume/profile sections and using contrastive in-batch negatives, significantly outperforming vanilla BM25 and single-shot embeddings.
* **ConFit v2:** *ConFit v2: Improving Resume-Job Matching using Hypothetical Resume Embedding and Runner-Up Hard-Negative Mining* (ACL 2025 Findings) — [`2502.12361`](https://arxiv.org/abs/2502.12361) | [alphaxiv.org/abs/2502.12361](https://www.alphaxiv.org/abs/2502.12361)
  * **Finding:** Uses **Hypothetical Resume Embedding (HYRE)** (analogous to HyDE) to bridge the vocabulary gap between what a startup founder builds/hires for and how a candidate writes their resume, plus **Runner-Up Hard-Negative Mining (RUM)** to separate near-miss candidates from exact fits.
* **ConFit v3:** *ConFit v3: Improving Resume-Job Matching with LLM-based Re-Ranking* (May 2026) — [`2605.09760`](https://arxiv.org/abs/2605.09760) | [alphaxiv.org/abs/2605.09760](https://www.alphaxiv.org/abs/2605.09760)
  * **Finding:** Demonstrates that a **two-stage pipeline**—fast embedding retrieval followed by lightweight Qwen-based reasoning/re-ranking on the top-$K$ shortlist—captures nuanced role-fit constraints that pure embeddings miss.

### 3.2 PJB: Reasoning-Aware Person-Job Benchmark
* **Paper:** *PJB: A Reasoning-Aware Benchmark for Person-Job Retrieval* (Wang et al., Mar 2026)
* **arXiv / alphaXiv:** [`2603.17386`](https://arxiv.org/abs/2603.17386) | [alphaxiv.org/abs/2603.17386](https://www.alphaxiv.org/abs/2603.17386)
* **Core Insight:** Evaluates retrieval across ~200,000 resumes and 6 industry domains using **skill-transfer inference** and **reasoning-type diagnostic labels** rather than blind aggregate scores.
* **Direct Application:** Instead of displaying an opaque `87% Match`, our UI must surface **diagnostic match reasons** (`[Rare Alumni Match: +22]`, `[Tech Stack Overlap: +18]`, `[Domain Fit: +15]`) matching PJB's diagnostic explainability standard.

---

## 4. Concrete Implementation Formula for Our Platform

Combining RRF (`Cormack 2009`), IDF Rarity (`Robertson & Zaragoza 2009`), Dense Bi-Encoder (`BGE-small-en-v1.5`), and Facet MaxSim (`ColBERT`):

### Stage 1: Fast Candidate Pool & Hybrid Fusion (All Founders in PostgreSQL)
For user profile $U$ and founder/startup $F_i$:
1. **Dense Semantic Score $S_{\text{dense}}(U, F_i)$:** Cosine similarity between 384d `bge-small-en-v1.5` vector of $U$ and $F_i$.
2. **Sparse Lexical Score $S_{\text{bm25}}(U, F_i)$:** Alias-expanded keyword overlap across skills, domain tags, and bio.
3. **Rarity-Weighted Attribute Score $S_{\text{rare}}(U, F_i)$:**
   $$S_{\text{rare}}(U, F_i) = \sum_{a \in A(U) \cap A(F_i)} w_{\text{type}}(a) \cdot \text{IDF}(a)$$
   where attribute weights reflect human social-trust hierarchy: `past_company` ($1.5$) $\ge$ `alma_mater` ($1.4$) $>$ `niche_tech_stack` ($1.2$) $>$ `domain_interest` ($1.0$) $>$ `city` ($0.6$).

### Stage 2: Final Ranking & Normalized Match Percentage (`0–100`)
Fuse Stage 1 signals using weighted RRF + calibrated attribute boost:
$$\text{RRF}(U, F_i) = \frac{0.40}{60 + r_{\text{dense}}(F_i)} + \frac{0.25}{60 + r_{\text{bm25}}(F_i)} + \frac{0.35}{60 + r_{\text{rare}}(F_i)}$$
And optionally re-rank Top-15 candidates using `ConFit v3`-style local Ollama (`qwen2.5:7b-instruct`) reasoning or Facet MaxSim (`bio`, `career`, `stack`) when the user triggers deep ranking.

### Model Selection Summary Table
| Model | Params / RAM | Dim / Context | Why Chosen | Where & How Used | Offline / Low-RAM Fallback |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`Xenova/bge-small-en-v1.5`** | 33.4M / ~130MB ONNX | 384d / 512 tok | ~62.17 MTEB, no mandatory prefix, runs inside Node.js via `@huggingface/transformers` | Pre-compute founder vectors on seed; embed user resume on upload | `Xenova/all-MiniLM-L6-v2` (384d) or pure `S_bm25 + S_rare` |
| **`nomic-embed-text`** (Ollama) | 137M / ~274MB | 768d (MRL) / 8,192 tok | Handles long multi-page CVs/portfolios without truncation | Optional long-doc embedder when resume >512 tokens | Chunk into 3 facets (`bio`, `career`, `stack`) with `bge-small-en-v1.5` |
| **`qwen2.5:7b-instruct`** (Ollama) | 7B Q4 / ~4.7GB | 32k tok | Strong instruction-following for structured JSON & Top-15 diagnostic reasoning | Stage-2 `ConFit v3` style explanation & `[ai.connection]` drafting | `llama3.2:3b` (~2GB) or deterministic rule-based ranker |
