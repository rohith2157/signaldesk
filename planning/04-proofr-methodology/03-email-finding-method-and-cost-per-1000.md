# 3. Email-Finding Method + Cost Per 1,000 Founders (`03-email-finding-method-and-cost-per-1000.md`)

> Deep-dive companion to `METHODOLOGY_MASTER.md` Section 3.

---

## 1. Discovery & 5-Stage Verification Waterfall

Instead of paying `$8–$185/1k` to commercial enrichment APIs, we combine **public-first lookup** with a **strictly throttled 5-stage verification waterfall** adapted from the MIT-licensed `AfterShip/email-verifier` design (explicitly avoiding AGPL `ReacherHQ/check-if-email-exists` to keep the codebase commercially clean):

```text
Founder Name + Startup Domain (e.g. Rohan Sharma + bolna.ai)
  ├─ Tier 0: Check publicly listed email on YC / /team / GitHub commits
  └─ Tier 1: Generate ordered candidates (capped at 3-4 probes max):
             1. first@domain        (dominant at Indian Seed startups)
             2. first.last@domain   (dominant at Series A / Growth)
             3. flast@domain
             4. firstl@domain
                │
                ▼
       [Stage 1] RFC Syntax + Role Account (`info@`, `support@`) + `EmailBlocklist`
       [Stage 2] `disposable-email-domains` (CC0-1.0) local Set rejection
       [Stage 3] `node:dns/promises` `resolveMx(domain)` (Port 53 — always works)
       [Stage 4] Random Dummy Probe (`xq7v9mk2-probe@domain`) -> Detect Catch-All
                 (Cached 14–30d in PostgreSQL `DomainMxCache` — 1 probe per domain!)
       [Stage 5] `node:net` SMTP `EHLO -> MAIL FROM -> RCPT TO -> QUIT` (Never `DATA`)
                 ├─ 250 OK (non-catch-all)   -> VALID (confidence: 95)
                 ├─ 250 OK (catch-all)       -> CATCH_ALL (confidence: 55, honest label)
                 ├─ 550 5.1.1 User Unknown   -> INVALID (advance to next pattern)
                 ├─ 450 / 421 Greylisting    -> GREYLISTED_RETRY (defer 15–30 min)
                 └─ Port 25 Blocked/Timeout  -> MX_VALID_SMTP_BLOCKED (confidence: 65)
```

### Anti-Abuse & Directory Harvest Attack (DHA) Safeguards
- **Per-Domain Catch-All Cache:** A domain is probed at most once per 14–30 days across all co-founders.
- **Pattern Cap:** Maximum 3–4 permutations tested per founder; abort immediately on `421`/`450`/`550 5.7.1`.
- **Concurrency Limit:** Max 1 concurrent TCP connection per MX host with polite inter-probe delays.

---

## 2. Exact Cost Per 1,000 Founders (Benchmarked)

| Method / Vendor | Cost / 1,000 Founders | Technical & Operational Notes |
| :--- | :--- | :--- |
| **Our Local OSS Waterfall (`Node dns/net` + Mailpit)** | **$0.00 / 1,000** | Zero API fees; full syntax/disposable/MX/pattern checks everywhere; full `RCPT TO` where Port 25 is open |
| **Self-Hosted Port-25 VPS (`AfterShip` Go / Node Worker)** | **~$0.50 – $6.00 / 1,000** | Hetzner CX22/CX23 (`€3.79–4.51/mo`), Contabo (`$5.28–6/mo`), or OCI Always Free + valid rDNS/PTR + `< $0.02` optional proxy bandwidth |
| **MillionVerifier (10k pack)** | **$3.90 / 1,000** | Verification-only API (still requires separate discovery) |
| **Reacher SaaS** | **~$7.50 / 1,000** | `€6.90/1k` hosted Reacher API |
| **NeverBounce / ZeroBounce / Hunter** | **$8.00 – $12.90 / 1,000** | Pay-as-you-go verification/finder credits |
| **Prospeo / Apollo / Clay** | **$16.60 – $185+ / 1,000** | Prospeo `$16.60–$39/1k`; Apollo `~$49–$100/1k` equiv (`$49–$119/mo`); Clay `$75–$185+/1k` (`$185/mo` Launch + data credits) |

**Key Takeaway:** Our architecture achieves a **100% cost reduction** during local/MVP evaluation (`$0.00/1k`) and a **93%–97% cost reduction** at production VPS scale (`~$0.50–$6.00/1k` vs `$75–$185+/1k` on Clay).
