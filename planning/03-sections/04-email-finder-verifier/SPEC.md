# Section 04 — Email Finder & Zero-Cost Verifier (`SPEC.md`)

> **Routes & APIs:** `POST /api/email-finder/verify`, inline badges in `/app/people` & `/app/inbox`, Bounce Recovery flow in `/app/inbox`  
> **Primary Goal:** Discover and verify Indian startup founder emails at **$0.00 / 1,000 founders** (eliminating $3.90–$185+/1k SaaS verification fees) with full catch-all detection, Port-25 fallback resilience, and ethical rate limits.

---

## 1. What `mpped.com` Did in This Section (Verified REA)

From `faq.html`, `whats-new-october-2026.html`, and `whats-new-november-2026.html`:
1. **Verified Corporate Emails:** Pre-resolved corporate email addresses for 20,000+ bankers (`first.last@firm.com`), hidden behind workspace authentication (never exposed publicly on marketing pages).
2. **Bounce Recovery & Blocklisting (Oct 2026):** Users can mark a sent email as **Bounced**, which automatically **adds the bad email to a blocklist** so it is never pitched again, lets the user edit/correct the founder's email inline, and re-queues/resends cleanly.
3. **Domain/Address Hygiene:** Prevented sending to known bounced or opted-out addresses across all follow-ups and future batches.

---

## 2. What We Build for Indian Startups & Founders

1. **Public-First + 6-Pattern Permutation Generator:**
   - **Tier 0 (Publicly Published):** Prefer emails published directly on YC profiles, company `/about` or `/team` pages, or public GitHub commit headers (`confidence = 95`).
   - **Tier 1 (Smart Pattern Permutation):** Generate ordered Indian founder candidates against `Startup.domain` (e.g., `sarvam.ai`, `bolna.ai`):
     1. `{first}@{domain}` (most common at <20-person Indian Seed startups, e.g., `rohit@portkey.ai`)
     2. `{first}.{last}@{domain}` (standard Series A/Growth corporate pattern)
     3. `{f}{last}@{domain}` (e.g., `rsachan@domain`)
     4. `{first}{l}@{domain}`
     5. `{first}_{last}@{domain}`
     6. `{last}@{domain}`
   - **Strict DHA Protection:** Test at most **3–4 high-probability patterns** per founder rather than brute-forcing dictionaries.
2. **5-Stage Zero-Cost Verification Waterfall (Mirrors MIT `AfterShip/email-verifier`):**
   - **Stage 1 — Syntax, Role & Blocklist Check:** RFC 5322 regex + role-account flag (`info@`, `admin@`, `support@`, `careers@`) + local PostgreSQL `EmailBlocklist` check.
   - **Stage 2 — Disposable Domain Check:** O(1) Set lookup against `disposable-email-domains` (`CC0-1.0`).
   - **Stage 3 — DNS MX Lookup (Port 53 — Always Works):** `node:dns/promises` `resolveMx(domain)`, sorted by lowest MX priority. No MX record -> `INVALID_DOMAIN`.
   - **Stage 4 — Catch-All Domain Probe (Cached 14–30 Days):** Connect to primary MX over TCP Port 25 (`node:net`), send `EHLO` -> `MAIL FROM` -> `RCPT TO:<xq7v9mk2-probe@{domain}>`.
     - If `250 OK` -> domain is **Accept-All / Catch-All** (`isCatchAll = true`, `status = CATCH_ALL`, `confidence = 55`). Cached in `DomainMxCache` so a domain is probed at most once!
   - **Stage 5 — Target Mailbox `RCPT TO` Probe + `QUIT` (Never `DATA`):**
     - `250 2.1.5 OK` (on non-catch-all domain) -> `VALID` (`confidence = 95`).
     - `550 5.1.1 User unknown` -> `INVALID` (advance to next pattern).
     - `450` / `421` (`4.7.1`) -> `GREYLISTED_RETRY` (defer 15–30 min, never mark invalid).
     - `ETIMEDOUT` / `ECONNREFUSED` (Port 25 blocked by local ISP/AWS/Azure) -> degrade gracefully to **`MX_VALID_SMTP_BLOCKED`** (`confidence = 65` for `first@` on Seed or `first.last@` on Series A) rather than crashing!
3. **Unit Economics Dashboard Badge:**
   - Displays transparent status chips (`VERIFIED (SMTP 250)`, `CATCH-ALL (MX Valid)`, `MX VALID (Port 25 Blocked)`, `BOUNCED / BLOCKLISTED`) and tracks exact **$0.00 / 1,000 founders** cost vs SaaS APIs.
4. **Bounce Recovery Flow (Oct 2026 Parity):**
   - Clicking `Mark Bounced` in `/app/inbox` sets `Founder.emailStatus = INVALID`, inserts the address into `EmailBlocklist`, updates `MatchResult.pipelineStage = BOUNCED`, cancels scheduled follow-ups, and prompts for an updated email address.

---

## 3. Codebase Placement & Implementation Blueprint

| File Path | Responsibility | Key Details |
| :--- | :--- | :--- |
| `src/lib/email/patterns.ts` | Indian founder name sanitizer & 6-pattern permuter | Handles single-word names, initials (`S. R. Chakravarthy`), and stage-ordered pattern priority |
| `src/lib/email/disposableCheck.ts` | Disposable & role-account filter | Uses `disposable-email-domains` JSON + role prefix list |
| `src/lib/email/verifyEmail.ts` | Native Node 5-stage MX + SMTP `RCPT TO` verifier | `node:dns/promises` + raw `node:net` socket state machine (`EHLO/MAIL FROM/RCPT TO/QUIT`), 4s timeout |
| `services/aftership-verifier/` *(Optional)* | Cloned MIT `AfterShip/email-verifier` Go sidecar | Optional Go microservice for VPS deployments with Port 25 unblocked & rDNS/PTR |
| `src/app/api/email-finder/verify/route.ts` | Single or batch verification endpoint | Enforces 1 concurrent socket per MX host, caches `DomainMxCache`, logs `OutreachEvent` |
| `src/actions/bounceRecovery.ts` | Server Action for bounce marking & email correction | Blocklists old address, halts Day 7/14/21 follow-ups, allows instant re-verify |

---

## 4. Acceptance Criteria & Brownie-Point Upgrades

### Acceptance Criteria
- [ ] Verifying a founder resolves MX records in `< 200ms` via `dns.resolveMx` even when Port 25 is blocked locally, returning `MX_VALID_SMTP_BLOCKED` cleanly with zero unhandled exceptions.
- [ ] Catch-all domains (`250 OK` on random gibberish probe) are classified honestly as `CATCH_ALL`, never falsely labeled `VALID`.
- [ ] Disposable domains (`mailinator.com`) and role addresses (`support@`) are rejected immediately in `< 1ms` with zero network calls.
- [ ] Marking an email bounced permanently blocklists that address and cancels pending follow-up jobs.

### "Get Selected at Any Cost" Brownie-Point Upgrades
1. **Live Verification Trace Drawer:** Shows the evaluator the actual step-by-step protocol trace (`DNS MX -> aspmx.l.google.com`, `Catch-All Probe -> 250 / Blocked`, `Pattern -> first@startup.in`, `Cost -> $0.000`) right inside the founder sidebar!
2. **One-Command VPS Sidecar Readiness:** Include a `services/aftership-verifier/` Dockerfile + `ENABLE_SMTP_PROBE=true` env switch so deploying onto a €3.79/mo Hetzner CX22 VPS with Port 25 + rDNS immediately upgrades all `MX_VALID_SMTP_BLOCKED` rows to live `SMTP 250` checks.
3. **MX Provider Fingerprint Badge:** Automatically tags whether a startup uses **Google Workspace**, **Zoho Mail** (very common in India), **Microsoft 365**, or **Custom MX**, informing catch-all behavior and deliverability pacing.
