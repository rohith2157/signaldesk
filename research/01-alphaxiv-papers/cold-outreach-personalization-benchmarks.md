# Cold Outreach & Personalization Benchmarks (alphaXiv / arXiv)

**Purpose:** Translate empirical academic research on LLM personalization, email generation, and "AI slop" backlash into concrete copywriting constraints, prompt strategies, and deterministic anti-slop linters for Indian startup founders.

---

## 1. Key Academic Benchmarks & Studies

### 1.1 LaMP: When Large Language Models Meet Personalization
* **Paper:** *LaMP: When Large Language Models Meet Personalization* (Salemi et al.)
* **arXiv / alphaXiv:** [`2304.11406`](https://arxiv.org/abs/2304.11406) | [alphaxiv.org/abs/2304.11406](https://www.alphaxiv.org/abs/2304.11406)
* **Core Benchmark Tasks:** Includes **Personalized Email Subject Generation** alongside user-conditioned text classification and generation tasks backed by real user history.
* **Key Finding:** Generic zero-shot prompting produces flat, homogenized outputs. Retrieving the **top-$K$ most relevant historical items** from the user's profile (via BM25 or dense semantic retrieval—Profile-RAG) yields substantial gains in personalization alignment over ungrounded prompting.
* **Transfer Rule:** Never feed the user's entire raw 2-page PDF resume into the email prompt. Retrieve only the **Top-2 resume bullets** most relevant to that specific founder's startup (`ConFit` / `LaMP` RAG selection) to keep the email laser-focused.

### 1.2 LongLaMP: Personalized Long-Form Text Generation
* **Paper:** *LongLaMP: A Benchmark for Personalized Long-form Text Generation* (Kumar et al.)
* **arXiv / alphaXiv:** [`2407.11016`](https://arxiv.org/abs/2407.11016) | [alphaxiv.org/abs/2407.11016](https://www.alphaxiv.org/abs/2407.11016)
* **Key Finding:** Extends `LaMP` to longer personalized outputs including personalized email writing, proving that capturing user-specific voice and historical context becomes *harder* as output length grows—longer LLM generations drift back toward generic model defaults.
* **Transfer Rule:** Enforce strict **brevity budgets** (`Subject <= 8 words`, `Body <= 115 words` / 3–4 short paragraphs). Short emails preserve personalization signal and avoid style drift.

### 1.3 PersonaMail: Context-Aware Email Writing
* **Paper:** *PersonaMail: Learning and Adapting Personal Communication Preferences for Context-Aware Email Writing*
* **arXiv / alphaXiv:** [`2602.17340`](https://arxiv.org/abs/2602.17340) | [alphaxiv.org/abs/2602.17340](https://www.alphaxiv.org/abs/2602.17340)
* **Key Finding:** Effective email generation requires adapting to **conversational context, recipient role, and personal communication preferences** (concise vs. narrative, formal vs. founder-casual) rather than using one static system prompt for every recipient.
* **Transfer Rule:** Provide explicit **Tone Presets** adapted to Indian startup archetypes:
  1. `Founder-Direct (Default)`: Crisp, builder-to-builder, zero fluff (ideal for Seed/YC/DevTools founders).
  2. `Alumni-Warm`: Warm shared-campus/company opener (IIT/BITS/NIT/IIM or ex-Flipkart/Razorpay).
  3. `Operator-Metrics`: Metric/ship-focused opener (ideal for Series A/B FinTech & Consumer startups).

### 1.4 Personalization Survey, OPPU, P-RLHF & PersonalLLM
* **Personalization Survey:** *Personalization of Large Language Models: A Survey* — [`2411.00027`](https://arxiv.org/abs/2411.00027) | [alphaxiv.org/abs/2411.00027](https://www.alphaxiv.org/abs/2411.00027)
* **OPPU:** *Democratizing Large Language Models via Personalized Parameter-Efficient Fine-tuning* (Tan et al.) — [`2402.04401`](https://arxiv.org/abs/2402.04401) | [alphaxiv.org/abs/2402.04401](https://www.alphaxiv.org/abs/2402.04401)
* **P-RLHF:** *Personalized Language Modeling from Personalized Human Feedback* — [`2402.05133`](https://arxiv.org/abs/2402.05133) | [alphaxiv.org/abs/2402.05133](https://www.alphaxiv.org/abs/2402.05133)
* **PersonalLLM:** *PersonalLLM: Tailoring LLMs to Individual Preferences* — [`2409.20296`](https://arxiv.org/abs/2409.20296) | [alphaxiv.org/abs/2409.20296](https://www.alphaxiv.org/abs/2409.20296)
* **Core Insight:** Standard RLHF trains LLMs toward a **"homogeneous preference" mean**—which manifests in outreach as overly polite, bloated, risk-averse corporate prose. While per-user LoRA fine-tuning (`OPPU`) is overkill for an internship MVP, **few-shot style exemplars + user edit history** (saving the user's edited drafts as 1–2 style shots in future prompts) captures `PersonalLLM` preference adaptation at zero training cost.

### 1.5 EmailBench (Enterprise Email Agent Evaluation)
* **Paper:** *EmailBench: A Benchmark for Evaluating LLM Agents on Enterprise Email and Productivity Tasks*
* **arXiv / alphaXiv:** [`2609.31906`](https://arxiv.org/abs/2609.31906) | [alphaxiv.org/abs/2609.31906](https://www.alphaxiv.org/abs/2609.31906)
* **Key Finding:** Evaluates multi-step email workflows where retrieval + structured constraint adherence matter more than raw fluency. Confirms that production email agents must be evaluated on **constraint compliance** (recipient facts, CTA clarity, no hallucinated attachments/links) via automated rubric checks.

---

## 2. Empirical Studies on "AI Slop" & Anti-AI Reader Backlash

### 2.1 Large-Scale Discourse Analysis of "AI Slop" Accusations
* **Paper:** *"That's AI Slop, You Bot!" Studying Accusations, Evidence, and Credibility in Online Discourse Towards LLM-Generated Comments*
* **arXiv / alphaXiv:** [`2606.12073`](https://arxiv.org/abs/2606.12073) | [alphaxiv.org/abs/2606.12073](https://www.alphaxiv.org/abs/2606.12073)
* **Empirical Scale:** Analyzes **25 million comments from Hacker News and Reddit (2023–2026)**.
* **Key Finding:** Tech/startup audiences (exactly the demographic of Indian SaaS, AI, and YC founders) have developed high sensitivity to LLM stylistic tells; "AI slop" functions as a rapid **credibility filter and social gatekeeper**. Once a reader spots generic AI cadence, the message is dismissed immediately regardless of the sender's actual qualifications.

### 2.2 Structural vs. Surface Detection of Slop
* **Papers:**
  * *Science or Slop?: Benchmarking and Mitigating Scientific Slop in AI-Generated Papers* — [`2610.00531`](https://arxiv.org/abs/2610.00531) | [alphaxiv.org/abs/2610.00531](https://www.alphaxiv.org/abs/2610.00531)
  * *"An Endless Stream of AI Slop": How Developers Discuss the Burden of AI-Assisted Software Development* — [`2603.27249`](https://arxiv.org/abs/2603.27249) | [alphaxiv.org/abs/2603.27249](https://www.alphaxiv.org/abs/2603.27249)
* **Key Finding:** Superficially polished prose that lacks **specific, verifiable substance** triggers rejection, and unsolicited automated volume creates maintainer/founder fatigue ("tragedy of the commons").
* **Transfer Rule:** Quality-over-volume throttling (daily send caps + follow-up spacing) and concrete proof-of-work bullets beat spray-and-pray outreach.

---

## 3. Concrete Transfer Rules & Anti-Slop Linter for Our App

Every generated email draft passes through our deterministic **Anti-Slop Linter** (`anti-slop-linter.ts`) before reaching the split-pane editor:

### Rule 1: Hard Banned "AI Slop" Phrase Blacklist (Auto-Reject & Rewrite)
Any draft containing these high-signal LLM tells fails linting:
* Openers: `"I hope this email finds you well"`, `"I hope you're having a great week"`, `"I came across your profile"`, `"I was deeply inspired by"`, `"I wanted to reach out"`
* Buzzwords: `"delve"`, `"tapestry"`, `"testament"`, `"game-changer"`, `"synergy"`, `"cutting-edge"`, `"revolutionize"`, `"leverage my skills"`, `"eager to contribute"`, `"passionate self-starter"`, `"thrilled to"`, `"aligned with your vision"`
* Formatting tells: Excessive em-dashes (`—` > 2 per email), bulleted self-praise lists inside a cold email, exclamation marks > 1.

### Rule 2: Quantitative Length & Structure Envelope
* **Subject Line:** `3–8 words`, lowercase/sentence-case preferred (no clickbait `Re:` faking), contains 1 specific hook (e.g., `IITB + TypeScript infra at [Startup]`).
* **Email Body:** **`65–120 words`**, **3 short paragraphs** (`Hook [ai.connection] -> 1-line Proof of Work -> Low-friction 15-min CTA`).
* **Reading Grade:** Plain conversational English; sentences average `<18 words`.

### Rule 3: Mandatory Evidence Ratio (`LaMP` + `EmailBench` Alignment)
* Must contain $\ge 1$ verified `[ai.connection]` entity from DB **AND** $\ge 1$ concrete artifact/metric from the candidate's parsed resume (e.g., repo, project, past internship, benchmark).
* Superficial merge-tag-only emails (`Hi [first.name], I like [company.name]`) are flagged as `Low Personalization` in UI until a verified connection or proof bullet is bound.

### Rule 4: Human-in-the-Loop Style Adaptation (`PersonalLLM` Pattern)
* Whenever a user edits an AI draft before sending/copying, save the diffed final email as a local `styleExemplar` on `UserProfile` (in PostgreSQL) and inject the latest 1–2 user-approved emails as few-shot style references for future Ollama drafts—adapting to the candidate's real voice with **$0 fine-tuning cost**.
