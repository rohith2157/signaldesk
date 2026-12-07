# Infrastructure, Cryptography & Data Lifecycle (`mpped.com` vs. Mapped India)

## 1. Hosting & Third-Party Operational Stack (`mpped.com`)
Disclosed under **Recipients**:
- **App Hosting:** Railway
- **Database & File Storage:** Private database (not reachable from the internet) + private object storage for resumes and files
- **Error Monitoring:** Sentry (configured to strip message content, resumes, and credentials from logs and error reports)
- **Payments & Billing:** Stripe (+ tax, fraud, and financial-service providers)
- **Transactional Auth Email:** Separate email service for account notices and password resets (isolated from user's connected Gmail/Outlook outreach account)

---

## 2. Security & Cryptographic Safeguards (`How we protect your information`)
1. **Transport Security:** HTTPS with **TLS 1.2 or higher** on all connections.
2. **Database & Backup Encryption:** **AES-256** encryption at rest; database is not publicly internet-reachable.
3. **OAuth Token Envelope Encryption:** Google and Microsoft OAuth access tokens are encrypted a second time with **AES-256-GCM**, using an encryption key **stored apart from the database**.
4. **Password Storage:** Stored only as **Argon2id** hashes.
5. **Account Isolation & Least Privilege:** Row/account-level DB access controls; staff/systems get least-privilege access.
6. **PII-Clean Observability:** Logs and error reports explicitly exclude message content, resumes, and credentials.
7. **Account Deletion Lifecycle:**
   - Disconnecting Google/Microsoft immediately deletes stored OAuth credentials and revokes access, but keeps historical sent messages/meetings until account deletion.
   - Requesting account deletion triggers permanent deletion of account data (messages, replies, meetings, billing records) after a **30-day** window, retaining only a deletion audit record.

---

## 3. Comparison with Mapped India (`c:\Task_Intern\product\`)
- **Password Hashing:** `crypto.scryptSync` with per-user random salt + `crypto.timingSafeEqual` (`src/lib/auth/password.ts`).
- **Session & Transport:** Signed `HttpOnly`, `SameSite=Lax` HMAC-SHA256 `mapped_session` cookie (256-bit `AUTH_SECRET`), `assertSameOrigin` CSRF guard (`403`), sliding-window brute-force rate limiter (`429`), and security headers in `next.config.ts`.
- **PII Scrubbing:** OWASP LLM02 scrubber redacts phone numbers, Aadhaar, and PAN before storing `resumeRawText` or sending context to local LLMs.
- **Data Isolation:** All queries (`MatchResult`, `EmailDraft`, `Meeting`, `OutreachEvent`, `PastChatEntry`) are strictly scoped by authenticated `userId`, with cross-tab `userId` mismatch detection in `/app/people`.
