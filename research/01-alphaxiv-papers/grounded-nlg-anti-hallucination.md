# Grounded NLG & Anti-Hallucination Research (alphaXiv / arXiv)

**Purpose:** Prevent LLMs from fabricating shared colleges, fake mutual connections, invented funding rounds, or imaginary projects inside `[ai.connection]` and personalized outreach emails. Everything below executes locally at **$0 cost**.

---

## 1. Core Faithfulness & Fact-Verification Papers

### 1.1 FActScore (Atomic Fact Decomposition)
* **Paper:** *FActScore: Fine-grained Atomic Evaluation of Factual Precision in Long Form Text Generation* (Min et al.)
* **arXiv / alphaXiv:** [`2305.14251`](https://arxiv.org/abs/2305.14251) | [alphaxiv.org/abs/2305.14251](https://www.alphaxiv.org/abs/2305.14251)
* **Core Mechanism:** Binary pass/fail grading hides partial hallucinations. FActScore decomposes generated text into **atomic facts** (short, single-claim propositions) and verifies each claim independently against a trusted reference source, computing factual precision as:
  $$\text{FActScore}(y) = \frac{|\{a \in \mathcal{A}(y) : \text{Supported}(a, \mathcal{C})\}|}{|\mathcal{A}(y)|}$$
* **Transfer to `[ai.connection]`:** Even a 1-sentence `[ai.connection]` can contain 2–3 atomic claims (e.g., *"Fellow IIT Bombay alum building AI infra in Bengaluru"* = `[User is IITB alum]` + `[Founder is IITB alum]` + `[Startup builds AI infra]` + `[City is Bengaluru]`). Every atomic claim in our generated connection MUST map 1:1 to a verified boolean/field in the database.

### 1.2 MiniCheck (Efficient Local Document-Grounded Verification)
* **Paper:** *MiniCheck: Efficient Fact-Checking of LLMs on Grounding Documents* (Tang, Laban, Durrett — UT Austin & Salesforce AI Research)
* **arXiv / alphaXiv:** [`2404.10774`](https://arxiv.org/abs/2404.10774) | [alphaxiv.org/abs/2404.10774](https://www.alphaxiv.org/abs/2404.10774)
* **Core Benchmark:** Introduces **LLM-AggreFact** (aggregating AggreFact, TofuEval, Wice, Reveal, ClaimVerify, FactCheck-GPT, ExpertQA, LFQA).
* **Core Finding:** A compact **770M-parameter** verifier (`MiniCheck-FT5`) achieves GPT-4-level document-grounding detection at **~400x lower cost** by verifying cross-sentence synthesis between a claim and a grounding document.
* **Transfer to Our Stack:** Proves we do NOT need GPT-4 as a judge. On a $0 local stack, a lightweight NLI/cross-check pass (or deterministic JSON entailment check + small local `llama3.2:3b` binary verifier) catches subtle unsupported extrapolations cheaply.

### 1.3 Chain-of-Verification (CoVe)
* **Paper:** *Chain-of-Verification Reduces Hallucination in Large Language Models* (Dhuliawala et al., Meta AI)
* **arXiv / alphaXiv:** [`2309.11495`](https://arxiv.org/abs/2309.11495) | [alphaxiv.org/abs/2309.11495](https://www.alphaxiv.org/abs/2309.11495)
* **4-Step Architecture:**
  1. Draft initial text.
  2. Plan verification questions for factual claims in the draft.
  3. Answer verification questions **independently** (without seeing the biased draft in context).
  4. Revise or prune unverified claims in the final output.
* **Transfer to Our Stack:** When Ollama generates `[ai.connection]` or an email hook, our post-processor extracts proper nouns / numbers / dates / role claims and checks them against the raw `Startup` + `Founder` + `UserProfile` DB records **independently** of the prompt output. Any unverified entity triggers automatic deterministic fallback.

### 1.4 RARR (Researching and Revising While Preserving Style)
* **Paper:** *RARR: Researching and Revising What Language Models Say, Using Language Models* (Gao et al.)
* **arXiv / alphaXiv:** [`2210.08726`](https://arxiv.org/abs/2210.08726) | [alphaxiv.org/abs/2210.08726](https://www.alphaxiv.org/abs/2210.08726)
* **Core Mechanism:** Post-edits only unsupported spans while keeping the natural phrasing intact, attaching explicit attribution.
* **Transfer to Our Stack:** Rather than discarding a whole draft if an LLM embellishes one adjective (e.g., adding `"Series B"` when the startup is `"Seed"`), we run surgical span replacement or inject the exact verified DB badge (`Stage: Seed`, `Backed by: YC W24`).

### 1.5 SelfCheckGPT (Zero-Resource Sampling Consistency)
* **Paper:** *SelfCheckGPT: Zero-Resource Black-Box Hallucination Detection for Generative Large Language Models* (Manakul et al., Cambridge)
* **arXiv / alphaXiv:** [`2303.08896`](https://arxiv.org/abs/2303.08896) | [alphaxiv.org/abs/2303.08896](https://www.alphaxiv.org/abs/2303.08896)
* **Core Insight:** If a model is uncertain or hallucinating, stochastic samples (`T > 0`) diverge; grounded facts remain consistent.
* **Transfer to Our Stack:** Set `temperature = 0.1` (near-deterministic decoding) for all `[ai.connection]` and resume-extraction calls to minimize stochastic drift, and reserve higher creativity (`temperature = 0.35`) only for phrasing transitions after facts are locked.

### 1.6 FACTS Grounding Leaderboard (Context-Adherence vs. Parametric Memory)
* **Paper:** *The FACTS Grounding Leaderboard: Benchmarking LLMs' Ability to Ground Responses to Long-Form Input* (Google Research / DeepMind)
* **arXiv / alphaXiv:** [`2501.03200`](https://arxiv.org/abs/2501.03200) | [alphaxiv.org/abs/2501.03200](https://www.alphaxiv.org/abs/2501.03200)
* **Core Insight:** LLMs frequently leak **internal parametric knowledge** (e.g., remembering outdated 2023 valuations or wrong co-founder names for famous Indian startups like Razorpay/Zepto/Sarvam) instead of sticking strictly to the provided grounding context.
* **Transfer to Our Stack:** Explicitly instruct Ollama: *"Use ONLY the JSON fields below. Ignore prior knowledge about this company or person. If a field is null, omit it."* And verify against the JSON row afterward.

### 1.7 FaithLens (Explainable Faithfulness Diagnostics)
* **Paper:** *FaithLens: Detecting and Explaining Faithfulness Hallucination*
* **arXiv / alphaXiv:** [`2512.20182`](https://arxiv.org/abs/2512.20182) | [alphaxiv.org/abs/2512.20182](https://www.alphaxiv.org/abs/2512.20182)
* **Core Insight:** Providing a short reason alongside a faithfulness pass/fail decision makes automated guards auditable.
* **Transfer to Our Stack:** Store a `groundingAudit` metadata object on every `EmailDraft` (`verifiedClaims: [...]`, `rejectedClaims: [...]`, `usedFallback: boolean`) so the UI can display a subtle **"Verified Grounding Badge"** in the split-pane inbox.

---

## 2. Enforcing Zero Hallucination in `[ai.connection]` (4-Layer Guardrail Spec)

In mpped.com, templates use inline smart tokens such as `[ai.connection]`, `[first.name]`, and `[company.name]`. Because `[ai.connection]` is the single highest-trust sentence in a cold email, **a single hallucination ruins credibility**. We enforce zero hallucination via 4 deterministic + ML layers:

### Layer 1: Deterministic Allowed Grounding Context (AGC) Extraction (No LLM)
Before any LLM call, TypeScript computes the exact intersection between `UserProfile` and `Founder + Startup` using normalized aliases:
```json
{
  "shared_college": "IIT Bombay",
  "shared_past_company": null,
  "shared_city": "Bengaluru",
  "shared_skills": ["TypeScript", "PostgreSQL"],
  "verified_startup_hook": "Seed-stage AI infra startup (YC W24)",
  "verified_user_proof": "Built a distributed log parser in TypeScript"
}
```
If **all** fields are empty/null, the system does NOT ask the LLM to invent a connection—it selects the cleanest verified startup fact (`verified_startup_hook`) + user's strongest verified skill (`verified_user_proof`).

### Layer 2: Constrained Prompting (`FACTS Grounding` + `SelfCheckGPT` low-temp)
* `temperature: 0.1`, `max_tokens: 60`.
* System prompt forbids external world knowledge, forbids dates/metrics/roles not present in `AGC`, and forces 1 concise clause (`<= 22 words`).

### Layer 3: Entity-Whitelist & Atomic Claim Guard (`FActScore` + `CoVe` + `MiniCheck`)
After Ollama returns candidate `[ai.connection]` text:
1. **Proper-Noun & Numeric Whitelist Check (Deterministic, <1ms):** Extract all capitalized phrases, acronyms (`IIT`, `NIT`, `BITS`, `YC`, `Series A`), numbers, and company/tech tokens. Every extracted entity MUST appear case-insensitively in `AGC` or `UserProfile.rawFacts` or `Founder.rawFacts`.
2. **Negation & Superlative Guard:** Reject invented superlatives/claims (`"worked together"`, `"met at"`, `"mutual friend"`, `"#1"`, `"raised $"` unless exact funding string is in `AGC`).
3. **Optional NLI / Verifier Pass:** When Ollama is active on non-trivial phrasing, run a 1-shot `MiniCheck`-style binary entailment prompt (`Premise: AGC JSON`, `Hypothesis: candidate sentence` -> `SUPPORTED | UNSUPPORTED`) on `llama3.2:3b` or `qwen2.5:7b-instruct`.

### Layer 4: Deterministic Template Fallback (Guaranteed 0% Hallucination)
If **Layer 3 rejects** the LLM output OR **Ollama is offline**, immediately emit a crisp deterministic connection built directly from the highest-IDF shared fact in `AGC`:
* **Alumni + Skill:** `"As a fellow ${shared_college} alum working with ${shared_skills[0]}, your work at ${startup.name} on ${startup.sector} stood out."`
* **Past Company:** `"Having also spent time at ${shared_past_company}, I've been closely following what you're building at ${startup.name}."`
* **Tech Stack + Proof:** `"I noticed ${startup.name} uses ${shared_skills.join(' & ')}—I recently ${verified_user_proof}."`
* **City + Sector Fallback:** `"Building in ${startup.city}'s ${startup.sector} space caught my eye, especially ${startup.recentSignal}."`

**Result:** **Zero fabricated facts**, <50ms worst-case fallback latency, and full auditability for Proofr's methodology rubric.
