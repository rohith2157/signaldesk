# Open-Source Email Verification & Safe Sending Architecture

This document explains how open-source email verifiers (`AfterShip/email-verifier` and `ReacherHQ/check-if-email-exists`) verify mailboxes without sending mail, why catch-all domains complicate verification, and how our Indian Startup outreach engine stays **ethical, compliant, and $0/1k founders**.

---

## 1. Open-Source Tooling Comparison & License Selection

| Tool / Library | Language | GitHub URL | License | Capabilities | Decision for Our Stack |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`AfterShip/email-verifier`** | Go | https://github.com/AfterShip/email-verifier | **MIT** | Syntax validation, DNS MX lookup, disposable domain check, free-provider check, role-account check (`admin@`, `support@`), live SMTP `RCPT TO`, catch-all detection | **ADOPT (Algorithm + Optional Go Sidecar):** Permissive MIT license; clean modular design we can run as a Go sidecar or mirror natively in Node (`node:dns` + `node:net`). |
| **`ReacherHQ/check-if-email-exists`** | Rust | https://github.com/reacherhq/check-if-email-exists | **AGPL-3.0** (or paid Commercial) | Full MX + SMTP `RCPT TO` + catch-all + provider-specific checks, exposed via Docker REST API (`POST /v0/check_email` on `:8080`) | **REFERENCE ONLY (Avoid in SaaS bundle):** AGPL-3.0 triggers network copyleft if exposed as a hosted web service without buying a commercial license. |
| **`disposable-email-domains`** | Data / JSON | https://github.com/disposable-email-domains/disposable-email-domains | **CC0-1.0** | Maintained blocklist of temporary/burner email domains (e.g., `mailinator.com`) | **INSTALL (`pnpm add disposable-email-domains`):** Zero-cost local pre-filter before any DNS/SMTP call. |
| **`nodemailer` + `axllent/mailpit`** | Node.js + Go | https://github.com/nodemailer/nodemailer & https://github.com/axllent/mailpit | **MIT-0** / **MIT** | Real SMTP transport (`nodemailer`) captured locally by Mailpit (`1025` SMTP, `8025` Web UI + REST API `/api/v1/messages`) | **CORE SANDBOX:** 100% safe test-sending during development and demo evaluation. |
| **`nodemailer/ethereal`** | Node.js | https://github.com/nodemailer/ethereal | **MIT-0** | Ephemeral fake SMTP preview URLs via `nodemailer.createTestAccount()` | **SECONDARY SANDBOX:** Useful if Docker/Mailpit isn't running. |

---

## 2. How DNS MX + SMTP `RCPT TO` Verification Works

Without transmitting an actual email body, an open-source verifier executes a 5-stage pipeline:

```
Candidate Email (e.g. rohit@startup.in)
   │
   ├─► 1. Syntax & Role Check (RFC regex; flag role accounts like info@, admin@, support@)
   ├─► 2. Disposable Domain Check (`disposable-email-domains` local Set lookup)
   ├─► 3. DNS MX Lookup (`dns.resolveMx('startup.in')` -> sorted by lowest priority number)
   │        └─ If no MX records -> status: INVALID_DOMAIN
   ├─► 4. Catch-All Probe (TCP port 25 -> EHLO -> MAIL FROM -> RCPT TO:<xq7v9mk2-probe@startup.in>)
   │        └─ If server replies 250 OK to random gibberish -> is_catch_all = true -> status: CATCH_ALL (risky/unverifiable via SMTP)
   └─► 5. Target Mailbox Probe (`RCPT TO:<rohit@startup.in>`) -> immediately send `QUIT` (never `DATA`)
            ├─ 250 2.1.5 OK       -> status: DELIVERABLE
            ├─ 550 5.1.1 Unknown  -> status: UNDELIVERABLE
            └─ 450 / 421 / 4.7.1  -> status: GREYLISTED_RETRY (transient deferral)
```

### Key SMTP Response Codes Observed
- **`250 OK` (`250 2.1.5`):** Mail server accepts the recipient address. Only definitive if the domain is **not** catch-all.
- **`550 5.1.1 User unknown`:** Mailbox does not exist on that domain; reject this permutation and test the next founder email pattern (`first@`, `first.last@`, `flast@`).
- **`450` / `421` (`4.7.1`):** **Greylisting / Transient Negative Completion** — anti-spam defense used when an unknown IP probes a server. Ethical verifiers **never** treat `450` as `invalid`; they mark it as deferred and retry after 15–30 minutes.
- **`550 5.7.1` Policy Rejection:** Often triggered when the probing IP lacks matching Forward/Reverse DNS (`rDNS` / `PTR` record) or appears on a blocklist.

---

## 3. The Catch-All Detection Problem

Many modern Indian startups host mail on Google Workspace or Zoho Mail configured as **Catch-All (Accept-All)** so `anything@startup.in` returns `250 OK`.
- **Detection Strategy (used by both AfterShip & Reacher):** Send `RCPT TO` for a cryptographically random, non-existent local-part (e.g., `xq7v9mk2-test-probe@domain.com`) on the same SMTP session or prior to testing founder permutations.
- **Classification Rule:**
  - If the random probe returns `550`, the domain rejects invalid users -> individual `250 OK` checks are trustworthy (`VERIFIED`).
  - If the random probe returns `250 OK`, flag `isCatchAll = true` -> mark the founder email as `CATCH_ALL` (`risky` / `unknown` confidence) rather than pretending it is `VERIFIED`, and rank publicly published emails (from company team pages, GitHub commits, or YC profiles) higher than unverified permutations.

---

## 4. Infrastructure Realities, Ethics & Rate-Limit Rules

### A. Port 25 Blocking & Local Environment Reality
- Consumer ISPs and major cloud providers (AWS, Azure, GCP) **block outbound TCP Port 25** by default to prevent botnet spam.
- **How our app handles this gracefully:**
  1. **Stages 1–3 (Syntax + Disposable + DNS MX)** always run on every machine over standard UDP/TCP port 53 (zero Port 25 required) and verify whether a startup domain actually receives mail.
  2. **Stage 4–5 (SMTP `RCPT TO`)** attempts Port 25 with a short connect timeout (e.g., 3–5 seconds). If Port 25 is firewalled (`ETIMEDOUT` / `ECONNREFUSED`), the verifier degrades cleanly to `MX_VALID_SMTP_BLOCKED` (confidence weighted by public pattern match) rather than crashing.
  3. On a dedicated VPS with Port 25 unblocked + valid **rDNS/PTR** + SPF/DKIM/DMARC, full `RCPT TO` verification activates automatically via an env flag (`ENABLE_SMTP_PROBE=true`).

### B. Ethical & Anti-Abuse Guardrails
High-volume unthrottled `RCPT TO` probing mimics a Directory Harvest Attack (DHA). Our verifier enforces strict ethical rules:
1. **Per-Domain Result Caching:** Cache MX records and `isCatchAll` flags in PostgreSQL (e.g., 7–30 day TTL) so a domain is probed **at most once** for catch-all status across all founders at that startup.
2. **Strict Pattern Cap:** Test at most 3–4 high-probability Indian founder patterns (`first@domain`, `first.last@domain`, `firstl@domain`) rather than brute-forcing dictionaries.
3. **Per-MX Concurrency & Delay:** Max 1 concurrent connection per MX host and rate-limit delays between probes; abort immediately on `421` / `450` greylisting or `550 5.7.1` policy blocks with exponential backoff.
4. **Zero-Send Default (`Mailpit`):** All application sends default to `SMTP_HOST=localhost`, `SMTP_PORT=1025` (**Mailpit**) or **Ethereal** unless the user explicitly configures personal SMTP credentials and confirms a real outreach batch.
