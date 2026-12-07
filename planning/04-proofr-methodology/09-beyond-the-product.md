# 9. Beyond the Product (`09-beyond-the-product.md`)

> Deep-dive companion to `METHODOLOGY_MASTER.md` Section 9.

---

## 1. Where **Mapped India** Goes Next After the Dec 7 MVP

If selected for the Proofr Founding Full-Stack Tech Internship, here is the high-leverage engineering roadmap that turns this open-source replica into an unfair advantage for Indian job seekers and founders alike:

### 1. GitHub & Open-Source Proof-of-Work Matcher
- **Idea:** Indian technical founders (Composio, SigNoz, Appsmith, Bolna, Hasura, Portkey) care far more about **code shipped** than GPA.
- **Implementation:** Ingest a candidate's public GitHub repositories/READMEs and a startup's public GitHub org via unauthenticated GitHub REST API (`api.github.com/users/{u}/repos`), matching shared niche dependencies (`ClickHouse`, `WebRTC`, `LangGraph`, `RISC-V`) and feeding a verified repo URL into the `"One Proof Point"` slot.

### 2. 2nd-Degree "Indian Tech Mafia" Warm-Intro Graph
- **Idea:** Convert cold emails into warm referrals by querying overlap chains across `UserProfile` -> `Alumnus/Senior` -> `Founder.pastCompanies` (`Flipkart`, `Razorpay`, `Freshworks`, `IITM Research Park`).
- **Implementation:** Lightweight PostgreSQL recursive CTE over normalized canonical IDs (`inst:*`, `co:*`) to flag *"You and 2 seniors from IIT Bombay share past overlap with this founder's team"*.

### 3. Local-AI IMAP Reply & Bounce Intent Classifier
- **Idea:** Eliminate manual `"They replied"` clicks when users connect personal Gmail/Zoho via IMAP App Passwords.
- **Implementation:** Periodic background worker polls `INBOX` threads matching sent `Message-ID` headers, passes reply snippets through `qwen2.5:7b-instruct` (`POSITIVE_MEETING | NOT_NOW | OOO | SMTP_BOUNCE`), auto-moves Kanban cards, auto-generates meeting slots/thank-you drafts, and halts follow-ups instantly.

### 4. Production Port-25 Verifier Sidecar & Live Telemetry Feedback Loop
- **Idea:** Deploy our cloned MIT `AfterShip/email-verifier` Go sidecar on a `€3.79/mo` Hetzner VPS with clean rDNS/PTR + SPF/DKIM/DMARC, upgrading all `MX_VALID_SMTP_BLOCKED` records to live `RCPT TO` checks at `~$0.50/1k`.
- **Empirical Calibration:** Feed real reply outcomes (`REPLIED / SENT`) back into `StageReplyPrior`, `PersonaMail` archetype tone selection, and `IDF` attribute weights so rankings continuously improve from real Indian founder response data.
