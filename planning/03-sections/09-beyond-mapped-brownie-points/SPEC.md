# Section 09 — Beyond `mpped.com`: "Get Selected at Any Cost" Upgrades (`SPEC.md`)

> **Scope:** Differentiators that elevate this project from *"a clean clone of mpped.com"* to **an unmistakable #1 Founding Full-Stack Engineer internship submission for Proofr**.  
> **Guiding Principle:** Every upgrade must be genuinely engineered, strictly scoped, zero-cost (`$0`), and directly reinforce **Section 9 ("Beyond the product")** of Proofr's methodology rubric.

---

## 1. What `mpped.com` Left on the Table (And Why Indian Startups Need More)

`mpped.com` was built for a narrow, rigid domain (US undergraduate Investment Banking recruiting: standardized firms, standardized `first.last@bank.com` emails, high-school/varsity sports icebreakers). When adapting to **Indian Startups & Founders**:
- Emails aren't uniform across Seed vs Series A (`first@`, `first.last@`, Zoho/Google catch-all).
- Entity aliases are 5x noisier (`IITB`, `BITS Goa`, `BLR`, `Dreamplug`, `Bundl`).
- Tech founders have allergic reactions to AI slop (`"delve"`, `"synergy"`, sycophantic praise) and unverified claims.
- Candidates don't just have a GPA — they have **GitHub repos, hackathons, and shipped demos** (*Proof of Work*).

---

## 2. Six High-Impact Upgrades Built Into Our Replica

### Upgrade 1: Zero-Hallucination Grounding Audit & In-Inbox Citation Popover
- **What it is:** Every `[ai.connection]` sentence is paired with a `groundingReport` JSON object mapping every proper noun, institution, company, and number back to an exact database column (`UserProfile.*` <-> `Founder.*`), verified by our 4-layer `FActScore`/`MiniCheck`/`CoVe`-inspired verifier + deterministic Anti-Slop Linter.
- **Why it wins:** Hovering over the highlighted sentence in `/app/inbox` visually proves to Proofr engineers that **our AI cannot lie**, and degrades cleanly to deterministic templates when Ollama is stopped.

### Upgrade 2: Live Verification Protocol Trace & Honest Catch-All Economics
- **What it is:** Instead of slapping fake green checkmarks on guessed emails, our 5-stage waterfall shows the live MX provider (`Google Workspace` / `Zoho Mail`), catch-all probe result, Port-25 fallback status (`MX_VALID_SMTP_BLOCKED` vs `VALID`), and **$0.00 / 1,000 founders** live savings badge.
- **Why it wins:** Shows deep systems understanding of DNS, SMTP `RCPT TO`, greylisting (`450`/`421`), Port-25 cloud blocks, and honest uncertainty modeling.

### Upgrade 3: Explainable Two-Stage Hybrid Ranking Waterfall (`RRF k=60` + IDF Rarity + Seed Reply Prior)
- **What it is:** Clicking any founder's match score (`89.2`) reveals the exact breakdown: `Dense BGE-small Cosine` + `BM25 Lexical` + `Corpus IDF Rarity` + `Seed/Series A Reply Prior` + `Hiring Signal`, with **routine skills (`Python`, `SQL`, `React`) explicitly suppressed** from connection icebreakers.
- **Why it wins:** Demonstrates genuine IR/ML engineering grounded in peer-reviewed alphaXiv/arXiv literature rather than naïve `ORDER BY RANDOM()` or brittle keyword `LIKE`.

### Upgrade 4: Embedded Mailpit Live Sandbox & `+7 Day` Time-Travel Demo Controls
- **What it is:** `/app/inbox` includes an inline **Mailpit Live Preview Drawer** (`:8025/api/v1/messages`) and `/app/pipeline` includes a **Simulate +7 Days Follow-Up Tick** button.
- **Why it wins:** A Proofr reviewer testing locally can upload a resume, rank 66+ Indian founders, verify MX records, draft grounded emails, send to Mailpit, inspect MIME headers (`List-Unsubscribe-Post`, `In-Reply-To`), and trigger a Day 7 threaded follow-up in **under 90 seconds** with zero setup friction.

### Upgrade 5: DPDP Act 2023 Compliance & PII Redaction by Design
- **What it is:** Public-only directory sourcing (Sec 3(c)(ii)), `/privacy/requests` instant opt-out/erasure, `<untrusted_context>` prompt-injection fencing, and automatic PAN/Aadhaar/phone PII redaction before LLM calls.
- **Why it wins:** Proves production security & Indian regulatory awareness rare in student/intern projects.

### Upgrade 6: "Beyond the Product" — What Ships Next After Dec 7 (Section 9 Roadmap)
Documented clearly in-app (`/blog/proofr-methodology`) and in `planning/04-proofr-methodology/09-beyond-the-product.md`:
1. **GitHub & OSS Proof-of-Work Matcher:** Fetch candidate & startup public GitHub repos (`api.github.com`) to match on shared open-source dependencies (`ClickHouse`, `LangGraph`, `WebRTC`) for ultra-authentic founder intros.
2. **2nd-Degree Alumni & "Mafia" Warm-Intro Graph:** Graph query over `Founder.pastCompanies` + `UserProfile` to surface *"Your senior from IITM worked with this founder at Razorpay"*.
3. **IMAP/Gmail Reply & Bounce Webhook Daemon:** Automatic reply-intent classification (`POSITIVE_INTRO`, `NOT_NOW`, `BOUNCE`) via local `qwen2.5:7b-instruct` to move Kanban cards automatically without manual `They replied` clicks.
4. **Optional €3.79/mo Hetzner Port-25 Verifier Worker:** One-command deployment of our MIT `AfterShip/email-verifier` Go sidecar with rDNS/PTR for live SMTP `RCPT TO` at `~$0.50/1k` scale.

---

## 3. Codebase Placement

| Feature | Where in Codebase |
| :--- | :--- |
| Citation Popover & Anti-Slop Pill | `src/components/inbox/GroundingInspector.tsx` |
| Verification Protocol Trace Drawer | `src/components/people/VerificationTraceModal.tsx` |
| "Why #1?" Score Waterfall Popover | `src/components/people/ScoreBreakdownPopover.tsx` |
| In-App Mailpit Bridge & `+7d` Demo Tick | `src/app/api/mailpit/route.ts`, `src/app/api/outreach/followups/tick/route.ts` |
| In-App Proofr Methodology Page | `src/app/blog/proofr-methodology/page.tsx` |
