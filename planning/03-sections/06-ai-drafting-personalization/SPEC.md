# Section 06 — Grounded AI Drafting & Personalization (`SPEC.md`)

> **Routes & APIs:** `POST /api/drafts/generate`, `/app/inbox` (`[ai.connection]` slot), `/app/settings/email-template`  
> **Primary Goal:** Generate crisp, human-sounding cold outreach emails (`65–120 words`) for Indian startup founders with **0% hallucinated claims** and **zero AI slop**, faithfully reproducing `mpped.com`'s deterministic-scaffold + `[ai.connection]` architecture.

---

## 1. What `mpped.com` Did in This Section (Verified REA)

From `ideal-template-for-emails.html`, `whats-new-october-2026.html`, and `whats-new-november-2026.html`:
1. **Default High-Converting Cold Template (`/blog/ideal-template-for-emails`):**
   - Subject: `[connection] Connection | [your.headline] Interested in [banker.group_and_firm]`
   - Body: Fixed greeting -> 1-line self-intro -> **`[ai.connection]` (1 grounded sentence)** -> explicit `15-20-minute call` ask -> resume mention -> `Best,\n[your.first_name]`.
   - **Empirical Result:** Non-target UIowa student got **12 replies from 71 sends (17% reply rate)** in Oct 2026 by keeping 85% of the email fixed human scaffolding and restricting AI strictly to `[ai.connection]`.
2. **Custom Template Variables & Up to 3 `[ai.*]` Blocks (Pro, Oct 2026):**
   - Supports profile variables, conditional text blocks (render only if attribute exists), up to 3 `[ai.*]` instruction blocks, live preview against any real target, and retroactive re-application to unedited drafts.
3. **Default Signatures (Nov 2026):** Configurable per-user signature inherited by initial drafts, follow-ups, and thank-you notes.

---

## 2. What We Build for Indian Startups & Founders

1. **Deterministic-First Template Scaffolding (Adapted for Indian Startups):**
   ```text
   Subject: [connection] Connection | [your.headline] — [founder.role_and_startup]

   Hi [founder.first_name],

   My name is [your.name], and I'm [your.introduction].

   [ai.connection]

   Would you be open to a quick 15-minute intro chat about your engineering/product work at [startup.name]? Happy to share a short project link or build a quick teardown if helpful.

   I've attached my resume for reference.

   Best,
   [your.first_name]
   ```
   - **Adapted Subject Rule (`LongLaMP` `2407.11016`):** `3–8 words` / `< 65 chars` crisp connection-first subject; body constrained to **`65–120 words`** total.
   - **One Proof Point (`LaMP` `2304.11406` Profile-RAG):** Selects at most the **Top 2** most relevant resume bullets/projects matching the startup's `techStack` or `sector` rather than dumping the entire resume.
2. **4-Layer Zero-Hallucination `[ai.connection]` Pipeline (Grounded in `MiniCheck`, `FActScore`, `CoVe`, `FACTS Grounding`):**
   - **Layer 1 — Deterministic Allowed Grounding Context (AGC) + Injection Fence:**
     - Builds a strict JSON payload containing ONLY verified `MatchResult.matchedSignalsJson` + `UserProfile` facts + `Founder`/`Startup` facts.
     - Untrusted external bios/summaries are wrapped inside `<untrusted_context>` XML delimiters with instructions banning execution of embedded directives (OWASP LLM01).
   - **Layer 2 — Constrained Local Generation (`Ollama qwen2.5:7b-instruct`):**
     - Invoked via Ollama `format` JSON Schema (`{ subjectHook, aiConnection, citedFactIds }`) with `temperature: 0.1`.
     - Prompt rule (`FACTS Grounding` `2501.03200`): *"Write 1 sentence (<= 22 words, max 35 words) referencing ONLY facts in `allowedFacts`. External world knowledge is strictly forbidden."*
     - Supports **3 `PersonaMail` (`2602.17340`) Founder Archetype Presets**: `Technical Builder` (DeepTech/YC AI), `Operator/Hustler` (Unicorn Mafia/FinTech), `Concise Veteran` (Repeat Founders).
   - **Layer 3 — Post-Generation 3-Gate Fail-Closed Audit:**
     1. **Entity & Number Whitelist (`FActScore` / `CoVe`):** Extracts every capitalized proper noun, college, company, metric, and number from `aiConnection` and verifies 100% appear in `AGC` JSON. Any ungrounded token triggers immediate rejection (`REJECTED_HALLUCINATION`).
     2. **Anti-Slop Linter (`2606.12073` — 25M HN/Reddit Study):** Deterministic regex linter bans `"delve"`, `"synergy"`, `"leverage"`, `"game-changer"`, `"beacon"`, `"testament"`, `"hope this email finds you well"`, `"I hope all is well"` (optional toggle), `> 1` exclamation mark, and `> 1` em-dash, and checks `65–120` word budget.
     3. **Optional Local NLI Entailment (`MiniCheck` pattern via `llama3.2:3b`):** Classifies `(AGC, aiConnection)` as `SUPPORTED | UNSUPPORTED`.
   - **Layer 4 — Deterministic Slot-Template Fallback (100% Uptime, 0% Hallucination):**
     - If Ollama is offline OR Layer 3 rejects after 1 retry, deterministically fills a crisp human-written bridge using `matchedSignalsJson[0]` (e.g., *"I noticed we both spent time at IIT Bombay and share an interest in Rust inference tooling — I recently built a low-latency query router using similar patterns."*).
3. **`PersonalLLM` Few-Shot Style Adaptation (`2409.20296`):**
   - Whenever a user edits an `[ai.connection]` sentence in `/app/inbox` and sends it, the diff is optionally saved as a `styleExemplar` (up to 3 local examples) passed as few-shot tone guidance for future drafts!

---

## 3. Codebase Placement & Implementation Blueprint

| File Path | Responsibility | Key Details |
| :--- | :--- | :--- |
| `src/lib/ai/connectionGenerator.ts` | Layer 1 AGC builder + Layer 2 Ollama JSON call + Layer 4 fallback | Wraps untrusted text in `<untrusted_context>`, enforces `<= 22-35` words, `PersonaMail` presets |
| `src/lib/ai/groundingVerifier.ts` | Layer 3 `FActScore` entity/number whitelist + optional `MiniCheck` NLI | Returns `{ passed: boolean, ungroundedTokens: string[], citedMap: Record<string, string> }` |
| `src/lib/ai/antiSlopLinter.ts` | Deterministic cliché, punctuation & word-count linter | Enforces `65–120` word body, `<= 1` `!`, `<= 1` em-dash, zero banned AI-slop phrases |
| `src/lib/templates/coldOutreach.ts` | Template parser (`{{vars}}`, `[ai.*]`, `{{#if}}` conditionals) | Evaluates conditional blocks & live previews against any founder |
| `src/app/api/drafts/generate/route.ts` | Batch/single draft generator endpoint | Persists `EmailDraft` with `groundingReport` JSON & `slopScore` |

---

## 4. Acceptance Criteria & Brownie-Point Upgrades

### Acceptance Criteria
- [ ] Every generated draft passes the entity-whitelist audit with `0` ungrounded proper nouns or metrics; `groundingReport` JSON maps each cited entity back to its exact DB column.
- [ ] Stopping Ollama completely still produces clean, personalized, zero-hallucination drafts in `< 20 ms` via Layer 4 deterministic bridge templates.
- [ ] Anti-slop linter catches and blocks `"delve"`, `"synergy"`, `"game-changer"`, and `> 120` word drafts automatically.
- [ ] Up to 3 `[ai.*]` custom blocks and `{{#if}}` conditional blocks work in `/app/settings/email-template` with live preview.

### "Get Selected at Any Cost" Brownie-Point Upgrades
1. **Inline Grounding Citation Tooltip in `/app/inbox`:** Hovering over the Cobalt-highlighted `[ai.connection]` sentence shows a clean popover: *"Verified from DB: UserProfile.college (`IIT Bombay`) <-> Founder.almaMaters (`IIT Bombay`, 2018) · 0 ungrounded tokens · Slop Score: 0/100"*.
2. **Anti-Slop Live Meter:** Inside the composer, a subtle pill (`84 words · Slop-Free · 100% Grounded`) gives immediate confidence before hitting Send.
3. **Founder Archetype Tone Switcher:** 1-click toggle between `Technical Builder`, `Operator`, and `Concise Veteran` regenerates only `[ai.connection]` without touching the user's template scaffold.
