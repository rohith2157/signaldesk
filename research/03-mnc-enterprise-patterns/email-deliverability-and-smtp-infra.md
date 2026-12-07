# Email Deliverability, SMTP Verification Waterfall & Cost per 1,000 Founders

> **Purpose:** Benchmark enterprise mailbox-provider enforcement (Gmail, Yahoo, Microsoft Outlook) and commercial outreach infrastructure (Apollo.io, Smartlead, Instantly, Clay, MillionVerifier, ZeroBounce, NeverBounce, Hunter.io, Prospeo, Reacher) to design a **zero-paid-API, bounce-safe outreach engine** for Indian startups and founders.

---

## 1. Enterprise Mailbox Provider Rules (Gmail, Yahoo & Microsoft Outlook)

Since 2024 (Google/Yahoo) and 2025 (Microsoft consumer mailboxes: `outlook.com`, `hotmail.com`, `live.com`, `msn.com`), major mailbox providers enforce strict cryptographic authentication and complaint ceilings. Even though individual internship outreach is low-volume (tens of emails/day rather than thousands), adopting **bulk-sender hygiene by default** guarantees high primary-inbox placement and protects founder/student domains from permanent reputation damage.

| Requirement | Gmail & Yahoo Rules | Microsoft Outlook.com / Hotmail Rules | Implementation in Our Open-Source Stack |
| :--- | :--- | :--- | :--- |
| **Bulk Sender Threshold** | **5,000+ messages/day** to personal `@gmail.com`/`@googlemail.com` accounts. Once crossed on *any* day, classification is **permanent** across all mail types. | **5,000+ messages/day** to Microsoft consumer mailboxes; all mail from the domain must comply. Corporate M365 tenants also honor strict DMARC. | Enforce hard daily per-mailbox caps (**30–50/day**) and per-domain caps (**<=150/day**) so a user never triggers bulk-sender heuristics. |
| **SPF (Sender Policy Framework)** | Mandatory DNS TXT record listing authorized sending IPs/relays; must align with visible `From:` domain (or DKIM must align). | Mandatory pass and alignment with RFC 5322 `From:` header. | Pre-flight DNS TXT check (`dns.resolveTxt`) validating SPF presence before live SMTP send; Mailpit for local dev. |
| **DKIM (DomainKeys Identified Mail)** | Mandatory digital signature (**>=1024-bit**, **2048-bit recommended**); signing domain must align with `From:`. | Mandatory valid cryptographic signature aligned with `From:`. | Verify DKIM selector DNS record or delegate to authenticated OAuth/SMTP relay (e.g., user's Google Workspace/Gmail SMTP on port 587). |
| **DMARC** | Mandatory DNS record (`p=none` minimum; `p=quarantine`/`reject` recommended) with `rua=mailto:...` reporting. | Mandatory DMARC record (`p=none` minimum) + alignment with SPF or DKIM. | Pre-flight domain health badge in UI showing SPF/DKIM/DMARC readiness before enabling live sends. |
| **Spam Complaint Rate** | **Hard ceiling: < 0.30%** in Google Postmaster Tools. **Operational ceiling: < 0.10%** (above 0.10% triggers algorithmic throttling). | No single public number published, but monitored via **SNDS** (Smart Network Data Service) & **JMRP** (Junk Mail Reporting Program). | Track user-marked bounces/opt-outs; enforce strict signal-based personalization + <=120 word count to avoid spam reports. |
| **One-Click Unsubscribe** | Mandatory **RFC 8058** headers (`List-Unsubscribe` with `https://` + `mailto:`, and `List-Unsubscribe-Post: List-Unsubscribe=One-Click`), honored within **48 hours**, plus visible body opt-out. | Strongly recommended for bulk/automated mail; standard hygiene for outreach. | Support one-click opt-out token endpoint (`/api/unsubscribe/[token]`) and plain-text opt-out line when sending multi-step sequences. |
| **Transport & Rejections** | Mandatory **FCrDNS** (matching forward/reverse DNS), **STARTTLS**, and strict RFC 5321/5322 headers. | Non-compliant bulk senders receive hard SMTP rejection: `550 5.7.515 Access denied, sending domain does not meet the required authentication level.` | Strictly format RFC 5322 headers (`Message-ID`, `Date`, `In-Reply-To`, `References` for threaded follow-ups) and require TLS on port 587/465. |

---

## 2. How Commercial Platforms & Open-Source Verifiers Work

### 2.1 The 5-Stage Email Finding & Verification Waterfall
Modern enrichment platforms (Clay waterfalls, Prospeo, Hunter, Reacher) combine deterministic permutation with protocol-level verification:

1. **Domain & Role Normalization:** Extract canonical corporate domain from the startup's website (e.g., `https://www.razorpay.com/careers` → `razorpay.com`, stripping `www.` and tracking parameters).
2. **Founder Name Permutation (Zero-Cost Discovery):** Generate ranked candidate patterns common in Indian startups (ordered by empirical frequency):
   - `{first}@{domain}` (very high prevalence at Seed/Series A startups, e.g., `harshil@razorpay.com`)
   - `{first}.{last}@{domain}`
   - `{first}{last}@{domain}`
   - `{f}{last}@{domain}` / `{first}{l}@{domain}`
   - `{first}_{last}@{domain}`
3. **Syntax & Disposable/Role Filter (RFC 5322):** Reject malformed strings and optionally flag role accounts (`info@`, `hello@`, `support@`, `careers@`) unless fallback is requested.
4. **DNS MX Lookup (`dns.resolveMx`):** Query MX records for `{domain}`.
   - No MX / `ENOTFOUND` / `ENODATA` → immediately mark `INVALID_DOMAIN` (0 network socket cost).
   - Inspect MX hostnames to classify provider infrastructure (e.g., `aspmx.l.google.com` / `smtp.google.com` → **Google Workspace**; `*.mail.protection.outlook.com` → **Microsoft 365**; `mx.zoho.in` / `mx.zoho.com` → **Zoho Mail**, common among Indian Seed startups).
5. **SMTP Handshake & Catch-All Probe (Port 25):**
   Connect to the lowest-priority MX server on Port 25 and execute:
   ```smtp
   EHLO verifier.local
   MAIL FROM:<probe@verifier.local>
   RCPT TO:<__nonexistent_9f8a2c1b__@targetdomain.com>   <-- Step 5a: Catch-all test
   RCPT TO:<candidate@targetdomain.com>                  <-- Step 5b: Target mailbox test
   QUIT
   ```
   *(Never send `DATA`, so zero emails are actually delivered during verification.)*

### 2.2 Interpreting SMTP Responses & Catch-All Handling

| Fake-Address Probe (`5a`) | Target `RCPT TO` (`5b`) | Classification | Confidence Score | Action in Outreach Engine |
| :--- | :--- | :--- | :--- | :--- |
| `550` (User unknown) | `250` (OK) | **`VALID`** | `0.95` | Safe to send; highest priority. |
| `550` (User unknown) | `550` / `551` / `553` | **`INVALID`** | `0.00` | Suppress; move to next permutation pattern. |
| `250` (Accepts fake!) | `250` (OK) | **`CATCH_ALL`** | `0.55–0.70` | Server accepts *all* local parts. Fall back to pattern prior (`first@` at Seed startups) + public pattern corroboration; throttle volume separately to guard bounce rate. |
| `450` / `451` / `421` | `450` / `451` / `421` | **`GREYLISTED / TEMP_FAIL`** | `0.40` | Receiving MX is deferring unknown IPs. Enqueue exponential retry after 5–15 minutes rather than marking invalid. |
| Timeout / Port 25 Blocked | Timeout | **`UNVERIFIABLE`** | `0.35–0.50` | Network blocked Port 25 (common on cloud VMs/home ISPs). Label honestly as `PATTERN_INFERRED (MX_VERIFIED)`—never claim SMTP-verified when Port 25 did not respond. |

> **Architectural Honesty Rule:** Many Indian startups host email on Google Workspace or Zoho configured as catch-all, or run on networks where outbound Port 25 is blocked. Our verifier must explicitly surface `MX_VERIFIED + PATTERN_INFERRED` vs `SMTP_VERIFIED` vs `CATCH_ALL` instead of faking certainty.

### 2.3 The Cloud Port 25 Reality
- **Default Port 25 Block:** Major cloud/budget VPS providers—including **Hetzner**, **Contabo**, **Oracle Cloud Infrastructure (OCI)**, AWS, GCP, and Azure—block outbound **Port 25** by default on new accounts to prevent spam.
- **Unblocking Path:** Hetzner requires holding an account for **>=30 days**, paying at least one invoice, and filing a support ticket explaining the legitimate use case. Even then, residential/dynamic home IPs are frequently blacklisted by Spamhaus PBL for direct Port 25 connections.
- **What This Means for Our Local Demo & Production:**
  - Outbound sending uses **Port 587 (STARTTLS)** or **Port 465 (SMTPS)** via an authenticated relay or **Mailpit** (`localhost:1025` SMTP / `localhost:8025` UI) for 100% safe local demonstration.
  - Verification runs **DNS MX lookup (`dns.resolveMx`)** everywhere (works on any network at $0), attempts direct Port 25 SMTP probing with a short 3–5s timeout when available (using native Node `net` or MIT-licensed `AfterShip/email-verifier`; note that `ReacherHQ/check-if-email-exists` is AGPL-3.0/Commercial, so use it only as a protocol benchmark rather than embedding in a permissive codebase), and gracefully degrades to `MX_VERIFIED + PATTERN_SCORED` when Port 25 is blocked.

---

## 3. Send-Window Jittering, Warmup & Follow-Up Cadence

### 3.1 Mailbox & Domain Velocity Ceilings
- **Per-Mailbox Daily Cap:** **30–50 total emails/day** (initial touches + follow-ups combined) on an established, warmed mailbox.
- **New Mailbox Warmup Ramp:** Start at **10–15 emails/day** in Week 1, increasing by **+5–10/day** per week over 30 days until reaching the 30–50/day ceiling.
- **Per-Domain Footprint:** Maximum **3–4 mailboxes per domain** (~120–150 emails/domain/day). Never blast hundreds of emails from a single root domain.

### 3.2 Send-Window Jittering Algorithm
Mailbox providers detect bot traffic when emails dispatch on exact cron ticks (e.g., `09:00:00`, `09:05:00`). Enterprise sequencers (Smartlead, Instantly) spread sends across local business hours with randomized inter-send delays:
- **Recipient Business Window (India / IST):** `09:30–17:30 IST` (`UTC+05:30`), Monday–Friday (plus optional Saturday morning founder-friendly toggle, skipping major Indian public holidays).
- **Randomized Delay (Jitter):** Uniform or clipped-Poisson gap $\Delta t \sim \text{Uniform}(180\text{s}, 420\text{s})$ (**3 to 7 minutes**) between consecutive dispatches on the same mailbox.
- **Next-Send Timestamp Formula:**
  $$t_{i+1} = \text{clampToBusinessWindow}\Big(t_i + \Delta t_{\text{base}} + \text{rand}(-90\text{s}, +90\text{s})\Big)$$
  where $\Delta t_{\text{base}} = 300\text{s}$ (5 min average) yields ~12 emails/hour → ~40 emails naturally spaced across a 3.5–4 hour active window.

### 3.3 Bounce Circuit Breaker
- **Hard Threshold:** Gmail penalizes hard bounces once they exceed **0.3%–1.0%**; industry operational danger ceiling is **2.0%**.
- **Automated Circuit Breaker:** If rolling 24h `hard_bounces / total_sent >= 0.015` (**1.5%**, and strictly **< 2.0%**), automatically set `Campaign.status = PAUSED_BOUNCE_GUARD`, halt queued jobs, and quarantine all remaining `CATCH_ALL` / `UNVERIFIABLE` leads in that batch.

### 3.4 Follow-Up Cadence: Day 7 / 14 / 21 (and Early-Bump Variant)
Over **50% of cold outreach replies** arrive on follow-up emails (Touches 2–4), not Touch 1.
- **Requested Baseline Cadence:**
  - **Touch 1 (Day 1):** Signal-grounded initial pitch (`<= 80–100 words`).
  - **Touch 2 (Day 7):** +6 days — new angle (specific shipped project / GitHub PR / relevant Indian market metric), threaded via `In-Reply-To` + `References`.
  - **Touch 3 (Day 14):** +7 days — concise proof point / micro-artifact link (e.g., 1-minute Loom or live demo PR relevant to the startup's stack).
  - **Touch 4 (Day 21):** +7 days — polite breakup / low-friction opt-out (`"Happy to close the loop here if timing isn't right."`).
- **MNC Optimization Note:** A 6-day wait before Touch 2 can let initial context fade for fast-moving Indian Seed founders; offering a toggle between **Standard (`Day 1 → 7 → 14 → 21`)** and **Founder-Fast (`Day 1 → 4 → 11 → 21`)** gives the best of both worlds while enforcing the **No-Repeat Rule** (each touch must introduce a new verified proof point, never *"just bumping this"*).

---

## 4. Exact Cost per 1,000 Founders Comparison

The table below directly answers Proofr's **"Email-finding method + cost per 1,000 founders"** rubric using verified market pricing and real infrastructure math:

| Stack Tier / Vendor | Architecture & Pricing Model | Email Finding + Verification Cost per 1,000 Founders | Monthly Fixed Floor | Catch-All & Port 25 Trade-offs |
| :--- | :--- | :--- | :--- | :--- |
| **1. Our 100% Open-Source / Local Stack** *(Recommended for Prototype & Internship)* | Pattern permutation + Node `dns.resolveMx` + direct SMTP `RCPT TO` (where Port 25 open) + local **Mailpit** + user's own OAuth/SMTP 587 | **$0.00 / 1,000** | **$0 / mo** | Zero API keys. If local ISP/cloud blocks Port 25, gracefully falls back to `MX_VERIFIED + PATTERN_INFERRED` (honest confidence badge). |
| **2. Self-Hosted OSS on Budget VPS (+ Optional Proxy)** *(Production Scale)* | Self-hosted **AfterShip/email-verifier** (MIT) or custom Node `net` worker on **Hetzner CX22/CX23** (€3.79–€4.51/mo) or **Contabo** ($5.28–$6.00/mo), or **OCI Always Free** (2 OCPU, 12 GB RAM). Optional residential proxy ($0.50–$1.50/GB; 1k SMTP checks ≈ 5–10 MB = <$0.02). | **~$0.50 – $6.00 / 1,000** *(amortized at 1k–10k checks/mo; approaches **$0.10/1k** at 50k/mo)* | **~$4.10 – $6.00 / mo** (or **$0** on OCI Always Free) | Requires 30-day account age + ticket to unblock Port 25 on Hetzner/Contabo/OCI, or SOCKS5 proxy routing. |
| **3. MillionVerifier** *(Low-Cost Verification SaaS)* | Pay-as-you-go verification credits (credits never expire); requires separate sourcing/permutation. | **$3.90 / 1,000** (10k pack = $39)<br>**$1.49 / 1,000** (100k pack = $149) | $0 monthly subscription | Does not charge credits for `unknown` or `catch-all` results. |
| **4. Reacher Managed SaaS** | Hosted Reacher verification API. | **~$7.50 / 1,000** (€6.90/1k on €69/mo for 10k) | €69 / mo | Handles IP reputation & Port 25 proxies for you. |
| **5. NeverBounce / ZeroBounce / Hunter.io** | Verification-only PAYG or subscription APIs. | **$8.00 / 1,000** (NeverBounce PAYG; $4.90/1k Growth)<br>**$8.00–$12.90 / 1,000** (ZeroBounce)<br>**$11.00 / 1,000** (Hunter standalone API) | $0 PAYG to $49–$99 / mo | High reliability, but verification-only (Hunter bundles discovery at 0.5 verify credits). |
| **6. Instantly.ai** *(Sending + Built-in Verifier)* | Outreach plans ($30–$286/mo) + Data/Leads credits; verification costs **0.25 credits/check**. | **~$2.00 – $10.00 / 1,000** *(verification portion inside $47+/mo data tier)* | $30–$97+/mo outreach + $47+/mo leads | Built-in warmup & rotation; flags catch-alls based on strictness toggle. |
| **7. Smartlead** *(Sending + Warmup Engine)* | Flat fee by volume ($39/mo for 6k emails → $94/mo for 90k → $174/mo for 150k); external/add-on verification (~$59/mo). | **~$1.04 – $6.50 / 1,000 sends** *(sending infra only)* | $39 – $174 / mo | Best-in-class multi-inbox rotation, but still needs verification for catch-all heavy startup lists. |
| **8. Prospeo / Apollo.io** *(Sourcing + Verification)* | Per-credit B2B database enrichment (1 credit ≈ 1 verified email). | **$16.60 – $39.00 / 1,000** (Prospeo)<br>**~$49.00 – $100.00 / 1,000** equiv. (Apollo $49–$119/mo tiers; 10k free credits capped on exports) | $49 – $119+ / mo | Apollo raw exports frequently include unverified/catch-all leads (~88% US accuracy, lower in India). |
| **9. Clay** *(Enterprise Waterfall Enrichment)* | Dual-meter: **Actions** + **Data Credits**. Waterfall (find + verify) uses **0.95–1.5 data credits/lead**. | **~$75.00 – $185.00+ / 1,000** *(Launch plan $185/mo for 2,500 data credits / 15,000 actions)* | $185 – $495+ / mo | Highest match coverage via multi-provider waterfall, but 100x+ more expensive than self-hosted OSS. |

### Bottom Line Math for Proofr
- Using commercial tools (Apollo + Clay + Smartlead) to source, verify, and sequence **1,000 Indian startup founders** costs **$125 – $300+/month**.
- Our **open-source waterfall** (public YC/Peak XV/Inc42/GitHub cohort ingestion + deterministic pattern permutation + Node `dns.resolveMx` + Port 25 SMTP probe + PostgreSQL jittered queue + Mailpit/user SMTP) achieves **$0.00 / 1,000** locally and **~$0.50–$6.00 / 1,000** on a single €4/month VPS in production—a **>95% cost reduction** while keeping every verification state transparent.
