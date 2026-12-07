# mpped.com Complete Reverse-Engineering Audit (REA)

**Source Artifacts Verified:**
- HTML pages (`pages/`): `home.html`, `pricing.html`, `blog.html` (`/blog/whats-new-november-2026`), `whats-new-october-2026.html`, `ideal-template-for-emails.html`, `what-is-mapped.html`, `faq.html`, `resources.html`, `login.html`, `register.html`
- Stylesheets (`css/`): `91185af9d45db9a8.css` (global tokens & `ns-*` UI primitives), `412029218287825e.css` (landing-v2, glassmorphism, setup/people/review mockups, meetings/inbox follow-up), `d10a76539fb3f097.css` & `612c6c48dda31471.css` (EB Garamond font faces)
- Client JS chunks (`chunks/`): `1814-5ddc2e7daab72d49.js` (brand config, plans, landing demo data, API fetch/CSRF helper), `page-e01fc130fb1a9561.js` (CloudSky, HeroVideo, HowPlayer, ReachGlobe, ProfilePreparingCube), `2184-99649853c1e7a82f.js` (authenticated route registry & telemetry), `layout-40e0433c9e338826.js` (ThemeScript, WebVitals), `layout-1c3e0db858698e95.js` (SiteHeaderV2)

---

## 1. Exact Route Inventory

### 1.1 Public & Legal Routes
Observed in `pages/*.html` and `<nav>` / `<footer>` links:
- `/` — Marketing Landing V2 (`AI-Powered Outreach for Investment Banking Recruiting | Mapped`)
- `/pricing` — Plan & usage limits (`Pricing | Mapped`, last updated December 4, 2026)
- `/blog` — Renders latest post (`/blog/whats-new-november-2026`) + 4-post sidebar
- `/blog/whats-new-november-2026` — November 5, 2026 release notes
- `/blog/whats-new-october-2026` — October 22, 2026 release notes
- `/blog/ideal-template-for-emails` — October 21, 2026 template anatomy + 71-send / 12-reply case study
- `/blog/what-is-mapped` — October 1, 2026 product overview
- `/faq` — Interactive `<details>` FAQ accordion (22 questions across Getting Started, Billing, Profile, People, Outreach, Connections, Privacy)
- `/resources` — 10 curated external guides (WSO, M&I, UC Berkeley, Yale SOM)
- `/login` — Email/password + Google + Microsoft OAuth sign-in (`returnTo=/app/analytics`)
- `/register` — First name + email + password (minLength 12) + Google + Microsoft OAuth (`returnTo=/app/analytics`)
- `/forgot-password` — Password reset link from `/login`
- `/contact`, `/privacy`, `/privacy/requests`, `/terms`, `/subscription-policy`, `/acceptable-use` — Footer & FAQ compliance links

### 1.2 Authenticated Workspace Routes (`/app/*`)
Recovered verbatim from `chunks/2184-99649853c1e7a82f.js` (module `45798` route set) and deep-links in `faq.html` / `pricing.html` / `login.html`:

| Route | Screen / Module Role | Key Behaviors Recovered |
| :--- | :--- | :--- |
| `/app/analytics` | Default post-login home (`41100` in `1814`) | Daily activity heatmap; **Leads -> Sent -> Replied** conversion funnel over selectable date ranges; reply counts synced when inbox reading is enabled |
| `/app/profiler` | Onboarding & background profiler | 3-step setup (`Upload PDF <= 5 MB` -> `City/State & High School` -> `Open-ended activities/interests`) with live **"What Mapped read"** extracted fact rail + animated 3x3 **ProfilePreparingCube** & cycling status lines |
| `/app/people` | Ranked target directory | Table columns: `Rank`, `Person`, `Role`, `Firm`, `Location`, `Connection` (+ count badge e.g. `+2`). Filters preserve selections across filter changes; **Top N** selects only uncontacted people; executives hidden by default |
| `/app/inbox` | Draft review, Outbox & Follow-ups | Split-pane: left email composer (`Aptos 12pt`, Subject, highlighted `[ai.connection]` span, attachment pill, `Schedule send` / `Send now` / `Email me a copy`), right recipient profile sidebar (alumni cap badge, primary connection + `+N`, Experience rail with tenure timelines, Education). Includes Drafts & Outbox tabs, cancel/reschedule, bounce marking & blocklist |
| `/app/pipeline` | CRM Kanban / Outreach stages | Tracks every person from `Lead` -> `Contacted` -> `Replied` -> `Meeting Booked` -> `Completed`. Moving out of `Contacted` halts Day 7/14/21 follow-ups; `Add past chats` marks targets `Completed` |
| `/app/meetings` | Coffee chat scheduler & notes | Unified meeting detail view (`440px` right panel on desktop): time, calendar/video link, freeform meeting notes, and linked thank-you email draft. Supports removing canceled/finished meetings while keeping notes & Pipeline history |
| `/app/settings` | Workspace settings hub | General preferences, **Add past chats** (paste list or CSV upload with `name, firm, linkedin_url`), data export, account deletion |
| `/app/settings/account` | Account & `#outreach` connections | Separate **Sending email** (Gmail / Microsoft 365) and **Calendar** (Google Calendar / Outlook Calendar) OAuth connections; Outlook inbox-reading toggle |
| `/app/settings/email-template` | Custom template & signature editor | Subject + body editor with profile variable tokens, conditional text blocks, up to **3 `[ai.*]` instruction blocks**, live preview against any `/app/people` profile, apply-to-unedited-drafts button, and default email signature (`Best,\n[First Name]`) |
| `/app/settings/plan` | Subscription & usage limits | Usage counters (`1,000 drafts/month`, `250 in any 7 days` on Pro; `10 drafts/month`, `1,000 profiles` on Free); billing portal link |

### 1.3 API & Auth Endpoints Observed
- `GET /api/auth/session` — Session validation; returns `401` to trigger `/login?returnTo=...` redirect; pairs with CSRF cookie (`__Host-mapped-csrf` / `mapped-csrf-local` sent via `x-csrf-token` header)
- `POST /api/auth/login/password`, `POST /api/auth/login/google`, `POST /api/auth/login/microsoft`, `POST /api/auth/register`
- `GET /api/monitoring`, `POST /api/telemetry/vitals` (Web Vitals: `CLS`, `FCP`, `INP`, `LCP`, `TTFB`)

---

## 2. Exact Design System & CSS Tokens (`91185af9d45db9a8.css` & `412029218287825e.css`)

### 2.1 Typography
- **Landing Display & Editorial Serif:** `"EB Garamond"`, fallback `"EB Garamond Fallback"` (`local("Times New Roman")`, `ascent-override: 106.26%`, `descent-override: 31.44%`, `size-adjust: 94.77%`), applied via `[data-landing-v2] { --copy-font: var(--serif); }`.
- **Workspace & UI Sans-Serif:** `"Switzer"` (variable weight `100 900`, normal & italic), fallbacks `"Instrument Sans", "Segoe UI", system-ui, sans-serif`.
- **Email Composer & Preview Font:** `--ns-font-email: Aptos, sans-serif; --ns-text-email: 12pt;` — explicitly matched in Nov 2026 so the editor renders the exact typeface and size recipients see.
- **Numeric Formatting:** `font-feature-settings: "tnum"; font-variant-numeric: tabular-nums;` used across ranks, dates, analytics counts, and quotas.

### 2.2 Color Palette (Light & Dark Themes)

| Token | Light Theme (`:root` / `.ns-theme-light`) | Dark Theme (`[data-theme="dark"]`) | Usage |
| :--- | :--- | :--- | :--- |
| `--brand-color-accent` / `--ns-color-accent` | `#0032ff` | `#0032ff` | Primary CTA, Cobalt progress bar, active row border |
| `--ns-color-accent-active` / `--ns-color-accent-hover` | `#0028cc` | `#2748ff` / `#9db1ff` | Button hover, links, connection dot |
| `--ns-color-accent-tint` | `#e9edff` | `#172452` | Selected table row, filter active chip, `[ai.connection]` underline tint (`rgb(0 50 255 / 16-18%)`) |
| `--ns-color-canvas` | `#f3f5f8` | `#050505` | App background canvas |
| `--ns-color-surface` | `#ffffff` | `#111111` | Cards, tables, inputs, dialogs |
| `--ns-color-surface-muted` | `#eef1f5` | `#1c1c1c` | Table header `--ns-color-head` (`#f1f3f7`), subtle wells |
| `--ns-color-surface-raised` | `#ffffff` | `#222222` | Popovers, dropdowns, toasts |
| `--ns-color-ink-strong` | `#14171c` | `#f5f5f5` | Headings, labels, primary text |
| `--ns-color-ink-muted` | `#5f6672` | `#a8a8a8` | Subtitles, metadata, secondary text |
| `--ns-color-faint` | `#99a0ab` | `#8a8a8a` | Placeholders, chevrons |
| `--ns-color-border` / `-strong` | `#e6e9ee` / `#cfd5dd` | `#2a2a2a` / `#444444` | Hairline 1px borders (`--ns-border-hairline`) |
| `--ns-color-info` / `-surface` | `#0057b8` / `#e6effa` | `#82b1ec` / `#122540` | Success/info pills (`sent` badge, links) |
| `--ns-color-warning` / `-surface` | `#a8720d` / `#fff5df` | `#f1bc62` / `#362a15` | Warning notices & suggestion dashed left border |
| `--ns-color-danger-strong` / `-surface` | `#b34752` / `#fbecef` | `#ff8b94` / `#391f22` | Failed send pills, bounce alerts, danger buttons |
| `--ns-color-pro` / `-tint` | `#b7791f` / `#fdf4e3` | `#f0b458` / `rgb(240 180 88 / 14%)` | Pro tier badges |
| `--night` (Landing Closing & Footer) | `#0b1330` | `#0b1330` | Dusk-to-night gradient (`#050a1d` -> `#0b1638` -> `#1b2d63` -> `#2b3f7d`) & footer |

### 2.3 Radii, Spacing, Shadows & Motion
- **Radii:** `--ns-radius-sm: 8px`, `--ns-radius-md: 10px`, `--ns-radius-lg: 14px` (landing cards `20px`, glass bands `clamp(24px, 3vw, 40px)`).
- **Motion:** `--ns-motion-fast: 160ms`, `--ns-motion-standard: 200ms`, `--ns-ease-standard: cubic-bezier(0.2, 0, 0, 1)`; landing uses `--ease: cubic-bezier(0.22, 0.61, 0.36, 1)` and `--rise: cubic-bezier(0.16, 1, 0.3, 1)`.
- **Shadows:** `--ns-shadow-low: 0 4px 18px -12px rgb(20 23 28 / 28%)`, `--ns-shadow-popup`, `--ns-shadow-float`.
- **Glassmorphism (`.glass_glass__pIBO_`):** Multi-stop radial/linear white/ice-blue gradient + `backdrop-filter: blur(24px) saturate(1.8)` + masked 4px gradient specular border.

---

## 3. UI Screen Specs & Interactive Copy (Recovered from Landing V2 + App Styles)

### 3.1 Landing Page (`/`) Structure
1. **Dusk Sky Hero:** Procedural canvas `CloudSky` (`variant="dusk"` with radial keep-out masks around H1 & subcopy), H1 `"AI-Powered Outreach for Investment Banking Recruiting"` (`clamp(44px, 6.4vw, 92px)` EB Garamond), primary button `"Try it out ->"`, hero demo video (`1440/904` wide, `9/16` mobile) showing resume -> ranked list -> 60 drafted/scheduled emails -> booked coffee chats.
2. **Social Proof Marquee:** `"Trusted by students at"` + 27 university logos (Penn Wharton, NYU Stern, Columbia, Michigan Ross, Cornell, UChicago, etc.) scrolling continuously over 58s.
3. **3-Step Sticky Scroll Showcase (`#how`):**
   - **Step 1 — Add your background:** Left setup card with progress track (`6%` -> `34%` -> `62%` -> `90%` -> `100%`) across 3 panes:
     - Pane 0: `"Hey, upload your resume."` (PDF dropzone <= 5 MB, thumbnail preview)
     - Pane 1: `"Where did you grow up, and where did you go to high school?"` (`City, state`, `School name`)
     - Pane 2: `"What do you spend real time on outside school or work?"` (live keyword highlighting as user types)
     - Right live card: **"What Mapped read"** grouped into `From your resume` (`School`, `Major`, `Organization`) and `From your answers` (`Hometown`, `High school`, `Activities`, `Community`, `Interests`).
   - **Step 2 — Find the right bankers:** Table header `People` + `24,478 ranked for you` (`Rank` | `Person` | `Role` | `Firm` | `Location` | `Connection`). Selected row #1 highlighted in `#e9edff` with `3px solid #0032ff` left bar.
   - **Step 3 — Review and send emails:** Transitions from `"Your emails are generating"` (`ProfilePreparingCube` 8-tile sliding puzzle + Cobalt progress bar) into the **Split-Pane Review UI**:
     - **Left Pane (Email Draft):** Recipient chip (`Logan Pryor` + role at firm), `Subject` line, body in `Aptos 12pt` with `[ai.connection]` underlined/highlighted in `rgb(0 50 255 / 18%)`, resume attachment pill (`Austin Smith Resume.pdf`), `"Schedule send"` Cobalt CTA.
     - **Right Pane (Profile Context Sidebar, `236px`–`440px`):** Avatar, name, graduation-cap alumni badge (`"This person also went to NYU Stern"`), role/firm/location, primary connection pill (`• Men's Lacrosse [+2]`), **Experience** vertical timeline rail (grouped multi-role cards at same firm), and **Education** cards.
4. **Reach Band (`#reach`):** Interactive 3D WebGL `ReachGlobe` with city-to-city arcs + `"20,000+ bankers"`.
5. **Pricing Band (`#pricing`):** Single **Pro** tier card (`$49.99 / month`, plus `$35.99 / week` and `$112.49 / 3 months` on `/pricing`): `1,000 drafts a month (Up to 250 in any 7 days)`, `Access to 20,000+ profiles`, `Your own email templates`, `Advanced analytics`. (Free tier discovered in `43881` JS module: `10 drafts/month`, `1,000 profiles`, default templates only).
6. **FAQ (`#faq`) & Night Closing:** 5-question accordion + night-sky closing `"Upload your resume and see your map."`

### 3.2 Default Cold Email Template & Empirical Case Study (`/blog/ideal-template-for-emails`)
Exact template tokens and fixed text recovered from `ideal-template-for-emails.html`:

```text
Subject: [connection] Connection | [your.headline] Interested in [banker.group_and_firm]

Hi [banker.first_name],

I hope all is well. My name is [your.name], and I'm [your.introduction].

[ai.connection]

Would you be open to a 15-20-minute call to discuss your experience in [banker.group_and_firm]? I would greatly appreciate your time and any insights you could share.

I've attached my resume for reference.

Best,
[your.first_name]
```

**Design Principles & Empirical Results:**
- **Connection-First Subject & Opening:** Putting the specific shared detail (`Teaching Assistant Connection`, `Automation Engineering Connection`, `GreatAmerica Connection`, `Linn-Mar`) at the very start of the subject line and immediately after the 1-line intro triggers curiosity before the ask.
- **Anti-Slop Rule:** Almost all text is fixed, human-written scaffolding. The AI only writes **one sentence** (`[ai.connection]`) grounded strictly in a verified shared detail present in both profiles (never generic firm praise).
- **Low-Friction Ask:** Explicitly bounded `15-20-minute call` about *their* experience (no referral/interview ask, no resume summary).
- **Benchmark:** Non-target engineering student (UIowa CS, 1 grade older than typical cycle) sent to **71 bankers** in October 2026 -> **12 replies (17% reply rate)** across analysts to VPs, most within 24 hours, 100% converting to coffee chats.

---

## 4. October & November 2026 Feature Specs (Full Parity Checklist)

### October 22, 2026 Release (`/blog/whats-new-october-2026`)
1. **Matching Upgrades:**
   - Shared **non-English languages** count as valid connections.
   - Improved **university alias normalization** (recognizing different names/abbreviations for the same school).
   - **Stopped matching on routine skills** (e.g., generic Excel/Python/PowerPoint skills no longer surface as a connection reason).
   - Cleaned firm names, roles, and locations; **executives hidden by default**.
   - Filter search matches name variants; selections persist when filters change; **`Top N` selects only from uncontacted people**.
2. **Custom Template Editor (Pro):**
   - Edit subject and body directly; insert profile variable tokens; add **conditional text blocks** (render only when a field/condition is met); include **up to 3 AI instruction blocks** (`[ai.*]`).
   - **Live preview** against any real profile from People before saving.
   - **Apply updated template** retroactively to unsent drafts not yet manually edited.
3. **Batch & Outbox Control:**
   - Save a generated batch to Drafts and return later; inline edit in reading pane; remove a recipient or resume attachment per draft; schedule individual emails separately from batch; **final confirmation modal** before scheduling.
   - Outbox: bulk-select scheduled emails to **cancel** or **move back to Drafts**; canceled emails **reschedule without consuming another draft credit**. Infinite scroll with sticky reading pane.
   - **Bounce recovery:** Mark bounced -> **block old address** from future sends -> correct email address -> resend.
4. **Analytics & Meetings:**
   - Daily outreach **activity heatmap** + **Leads -> Sent -> Replied** conversion funnel.
   - Redesigned Meetings detail view combining **time + notes + thank-you email draft**; remove canceled/finished meetings while preserving notes & Pipeline history (deletes only unsent thank-you draft).

### November 5, 2026 Release (`/blog/whats-new-november-2026`)
1. **Email Signatures & Editor Fidelity:**
   - Default signature (`Best,\n[First Name]`) configurable on `/app/settings/email-template`; inherited by initial drafts, follow-ups, and thank-you notes (unless overridden per type); editable inside individual drafts.
   - Composer uses **Aptos 12pt** matching recipient inbox typography; sender display name appears beside email address.
2. **Past Chats Deduplication (`Add past chats`):**
   - Paste names or upload CSV (`name, firm, linkedin_url`) in Settings.
   - Matches against directory and marks contacts **Completed**; automatically **pulls any scheduled emails back to Drafts** to prevent embarrassing double-outreach; stores unmatched names for future matching when new profiles enter the index.
3. **3-Week Automated Follow-Up Cadence:**
   - Drafts threaded reply follow-ups at **Day 7, Day 14, and Day 21** while target remains in `Contacted` (free, does not count against draft limits; each new follow-up replaces the previous unsent one; stops on reply/stage change, restarts if booked meeting is canceled; `They replied` button for manual Gmail tracking).
4. **Nationality & Global School Matching:**
   - Nationality field in Profiler; matches against people who studied or worked in that country, with **rarity weighting** (rarer ties score higher).
   - Worldwide city & high school search with country disambiguation.
5. **Smoother Sending & Retry:**
   - **Send now** (from Messages/Drafts) and **Email me a copy** (self-preview test send).
   - Failed sends automatically **retry on the next weekday** and display scheduled retry time.
   - Scheduled emails dispatch at **jittered random times** within user-configured send windows.

---

## 5. Adaptation Mapping: `mpped.com` (US IB) -> Our Replica (Indian Startups & Founders)

| `mpped.com` Concept | Indian Startups & Founders Replica Equivalent |
| :--- | :--- |
| Investment Bankers (Bulge Bracket, Elite Boutique, MM) | **Founders & Founding Engineers / CXOs** (Seed, Series A, Growth startups) |
| Firms (Goldman Sachs, Evercore, Morgan Stanley) | **Indian Startups** (Sarvam AI, Razorpay, Zepto, Composio, Agnikul, etc.) |
| Group (`FIG`, `TMT`, `Industrials`) | **Sector & Stage** (`AI/Infra · Seed`, `FinTech · Series A`, `DeepTech · Growth`) |
| US Schools (Wharton, NYU Stern, UIowa) | **Indian & Global Alma Maters** (IIT Bombay, IIT Madras, BITS Pilani, IIIT-H, NITs, IIMs, SRCC, DU) |
| US Hometown & High School (`Darien, CT`) | **Home City / State & School / Hometown** (`Jaipur`, `Pune`, `DPS R.K. Puram`, `Kochi`) |
| Varsity Lacrosse / Student Investment Fund | **College Clubs, Hackathons, Open-Source, Past Companies** (Flipkart/Swiggy/Razorpay mafia, GSOC, Shaastra/Techfest, E-Cell) |
| `"Coffee chat"` for IB recruiting | **"15-minute intro chat"** for Founding Engineer / Product / Intern / Analyst roles |
| `[banker.group_and_firm]` | `[founder.role_and_startup]` (e.g., `building voice AI infra at Bolna AI`) |
| `"20,000+ bankers"` | Curated Indian Startup & Founder Directory (66+ verified core cohort + expandable public datasets) |
| US-only (`18+ in US`), Stripe `$49.99/mo` | **100% Open-Source & Free (`₹0` / `$0`)**, local PostgreSQL 18 + Ollama + Mailpit sandbox |
