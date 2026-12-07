# Section 07 — Split-Pane Inbox, Template Editor & Safe Sender (`SPEC.md`)

> **Routes Covered:** `/app/inbox`, `/app/settings/email-template`, `/app/settings/account` (`#outreach`), `POST /api/outreach/send`, `GET/POST /api/unsubscribe/[token]`  
> **Primary Goal:** Deliver `mpped.com`'s exact split-pane **Aptos 12pt** draft & outbox experience, custom template/signature editor, and an **enterprise-safe, Mailpit-first SMTP sender** with jittered IST send windows and a hard-bounce circuit breaker.

---

## 1. What `mpped.com` Did in This Section (Verified REA)

From `412029218287825e.css`, `whats-new-october-2026.html`, and `whats-new-november-2026.html`:
1. **Split-Pane Reading & Editing (`/app/inbox`):**
   - **Left Pane:** Draft/Outbox list + rich email composer set in **`Aptos 12pt`** (`--ns-font-email: Aptos, sans-serif; --ns-text-email: 12pt`), Subject input, `[ai.connection]` span highlighted in Cobalt tint (`rgb(0 50 255 / 18%)`), removable resume attachment pill, sender display name beside email, `Schedule send` (with confirmation modal), `Send now`, and `Email me a copy` (Nov 2026).
   - **Right Pane (`236px`–`440px`):** Recipient context sidebar showing avatar, name, graduation-cap alumni badge, primary connection pill (`• Men's Lacrosse [+2]`), grouped **Experience** vertical timeline, and **Education** cards.
2. **Drafts & Outbox Lifecycle (Oct/Nov 2026):**
   - Save batches to Drafts and edit inline; remove individual recipients.
   - Outbox supports infinite scroll with sticky reading pane, bulk-selecting scheduled emails to **Cancel** or **Move back to Drafts** (reschedules without losing quota), **Bounce marking + blocklisting**, and **automatic next-weekday retry** on transient send failures.
3. **Custom Template & Signature Editor (`/app/settings/email-template`):**
   - Subject + body editor with variable tokens, conditional text blocks, up to 3 `[ai.*]` blocks, live preview against any `/app/people` profile, apply-to-unedited-drafts button, and default signature (`Best,\n[First Name]`).
4. **Account Outreach Settings (`/app/settings/account`):**
   - Separate sending mailbox and calendar connections, inbox-reading sync toggle, and send-window configuration.

---

## 2. What We Build for Indian Startups & Founders

1. **Exact Split-Pane Composer (`TipTap` MIT StarterKit + `Aptos 12pt`):**
   - Renders subject, recipient verification badge (`VERIFIED` / `CATCH_ALL` / `MX_VALID`), inline editable body in `Aptos 12pt`, highlighted `[ai.connection]` grounding span with hover citation popover, resume PDF attachment pill, and live word-count/slop meter (`84 words · Slop-Free`).
   - Right sidebar displays the Indian founder's **Program Badge** (`YC F25`, `Surge 09`, `Accel Atoms`), **Archetype Tag**, **Alumni / Past-Company Connection Pills**, **Experience Timeline**, and **Education Cards**.
2. **Zero-Risk Safe Sending Architecture (`Mailpit` Default + Opt-In Live SMTP):**
   - **`safeModeEnabled = true` by default:** Every `Send now`, `Schedule send`, and `Email me a copy` routes via `nodemailer` to local **Mailpit** (`localhost:1025`), viewable immediately at `http://localhost:8025` OR via our embedded in-app Mailpit drawer (`GET http://localhost:8025/api/v1/messages`). **Zero accidental emails ever leave the machine.**
   - **Opt-In Live Mode (`SMTP_HOST` / Gmail App Password / Custom Domain Port 587 STARTTLS):**
     - **Daily Mailbox Cap:** Enforces **30–50 emails/day/mailbox** (warmup mode: **10–15/day** week 1).
     - **IST Send-Window Jittering:** Scheduled batches assign randomized **180–420 second** jitter delays strictly inside **09:30–17:30 IST** (next weekday retry if failed or outside window).
     - **Bounce Circuit Breaker:** Automatically pauses queued campaign sends if daily hard bounce rate reaches **1.5%–2.0%** (staying well under Gmail/Outlook `0.30%` spam ceiling).
     - **Standards Compliance:** Includes `Message-ID`, `In-Reply-To`/`References` for follow-up threading, and **RFC 8058** `List-Unsubscribe` + `List-Unsubscribe-Post: List-Unsubscribe=One-Click` pointing to `/api/unsubscribe/[token]`.
3. **Full Custom Template & Signature Editor (`/app/settings/email-template`):**
   - Supports `{{founder.firstName}}`, `{{startup.name}}`, `{{your.headline}}`, `{{#if sharedSchool}}...{{/if}}` conditionals, up to 3 `[ai.*]` instruction blocks, live founder selector preview, per-type signature inheritance (`Initial`, `Follow-Up`, `Thank You`), and **"Apply to Unedited Drafts"**.

---

## 3. Codebase Placement & Implementation Blueprint

| File Path | Responsibility | Key Details |
| :--- | :--- | :--- |
| `src/app/app/inbox/page.tsx` | Split-pane Drafts & Outbox workspace | Sticky reading pane, bulk Outbox cancel/return-to-Drafts, Bounce button, Mailpit drawer |
| `src/components/inbox/EmailComposer.tsx` | TipTap MIT `StarterKit` composer in `Aptos 12pt` | `[ai.connection]` Cobalt highlight, word/slop pill, `Send now` / `Schedule` / `Email me a copy` |
| `src/components/inbox/FounderSidebar.tsx` | `236px–440px` right profile rail | Alumni cap badge, connection pills, vertical Experience timeline, Education cards |
| `src/app/app/settings/email-template/page.tsx` | Custom template + signature editor | Variable chips, conditional syntax, 3 `[ai.*]` blocks, live preview against any founder |
| `src/lib/email/mailer.ts` | `nodemailer` transport router | Defaults to Mailpit (`localhost:1025`) or Ethereal; attaches RFC 8058 & threading headers |
| `src/lib/email/scheduler.ts` | IST jitter queue & circuit breaker | 180–420s jitter inside `09:30–17:30 IST`, 30–50/day cap, 1.5% bounce pause, next-weekday retry |
| `src/app/api/outreach/send/route.ts` | Idempotent send/schedule endpoint | Checks `EmailBlocklist`, `safeModeEnabled`, `cooldownUntil`, logs `OutreachEvent` |
| `src/app/api/unsubscribe/[token]/route.ts` | RFC 8058 One-Click Unsubscribe endpoint | Sets `OPTED_OUT`, halts pending follow-ups within milliseconds (`<= 48h` SLA) |

---

## 4. Acceptance Criteria & Brownie-Point Upgrades

### Acceptance Criteria
- [ ] Clicking `Send now` or `Email me a copy` delivers a real MIME message (with PDF resume attachment if toggled) to **Mailpit (`localhost:8025`)** in `< 500 ms`.
- [ ] Outbox batch cancellation moves scheduled rows back to `Drafts` without decrementing quota, and `Bounce` blocklists the email.
- [ ] Scheduled emails compute staggered `scheduledFor` timestamps with 180–420s jitter inside `09:30–17:30 IST`.
- [ ] `POST /api/unsubscribe/[token]` immediately updates `MatchResult.pipelineStage = OPTED_OUT` and cancels all queued follow-ups.

### "Get Selected at Any Cost" Brownie-Point Upgrades
1. **In-App Mailpit Live Inspector Drawer:** Queries Mailpit's local REST API (`http://localhost:8025/api/v1/messages`) so reviewers see the exact rendered HTML, MIME headers (`List-Unsubscribe-Post`, `In-Reply-To`), and PDF attachment without leaving `/app/inbox`.
2. **Pre-Send Safety Confirmation Modal:** Displays exact recipient count, verification breakdown (`3 Verified, 2 Catch-All, 0 Blocklisted`), destination (`Mailpit Local Sandbox`), and jittered IST delivery span before confirming.
3. **1-Click "Apply Template to Unedited Drafts":** Mirrors `mpped.com` Oct 2026 release while preserving any draft where `isManuallyEdited = true`.
