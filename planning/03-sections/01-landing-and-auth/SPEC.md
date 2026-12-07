# Section 01 — Landing Page & Auth (`SPEC.md`)

> **Routes Covered:** `/` (Landing V2), `/pricing`, `/blog`, `/blog/*`, `/faq`, `/resources`, `/login`, `/register`, `/forgot-password`, `/contact`, `/privacy`, `/privacy/requests`, `/terms`, `/acceptable-use`  
> **Primary Goal:** Reproduce `mpped.com`'s high-craft editorial + Cobalt (`#0032ff`) landing experience and clean workspace auth flow, adapted 100% for **Indian Startups & Founders** with **zero paid tiers (`₹0 / $0` open-source)** and **local/optional auth**.

---

## 1. What `mpped.com` Did in This Section (Verified REA)

From `home.html`, `login.html`, `register.html`, `pricing.html`, `faq.html`, `blog.html`, `91185af9d45db9a8.css`, `412029218287825e.css`, and client chunks (`1814-*.js`, `page-*.js`, `2184-*.js`):
1. **Dusk Sky Hero (`/`):** Procedural WebGL/Canvas `CloudSky` (`variant="dusk"`) with radial keep-out masks behind H1 (`clamp(44px, 6.4vw, 92px)` **EB Garamond** serif) `"AI-Powered Outreach for Investment Banking Recruiting"`, primary Cobalt `#0032ff` CTA `"Try it out ->"`, and a `1440/904` demo video showcasing Resume -> Ranked Bankers -> 60 Drafts -> Coffee Chats.
2. **Social Proof Marquee:** `"Trusted by students at"` + 27 US university logos scrolling continuously over `58s`.
3. **3-Step Sticky Scroll Showcase (`#how`):**
   - Step 1 (*Add your background*): Interactive glassmorphism card (`backdrop-filter: blur(24px) saturate(1.8)`) with progress bar (`6% -> 34% -> 62% -> 90% -> 100%`) and live **"What Mapped read"** extraction preview.
   - Step 2 (*Find the right bankers*): Mocked `People` table (`24,478 ranked for you`) with `#e9edff` selected row & `3px solid #0032ff` left accent bar.
   - Step 3 (*Review and send emails*): Animated 3x3 `ProfilePreparingCube` sliding-tile loader transitioning into the split-pane **Aptos 12pt** email review UI with highlighted `[ai.connection]` (`rgb(0 50 255 / 18%)`).
4. **Reach & Pricing Bands:** 3D WebGL `ReachGlobe` (`"20,000+ bankers"`), single Pro pricing card (`$49.99/mo`, `$35.99/wk`, `$112.49/3mo`; hidden Free tier `10 drafts/mo`), 5-question FAQ accordion (`22` Qs on `/faq`), and `#0b1330` night closing CTA `"Upload your resume and see your map."`
5. **Auth System (`/login`, `/register`, `/api/auth/session`):** Email/password (`minLength: 12`) + Google + Microsoft OAuth, CSRF double-submit cookie (`__Host-mapped-csrf` / `mapped-csrf-local` via `x-csrf-token`), redirecting authenticated users to `/app/analytics`.

---

## 2. What We Build for Indian Startups & Founders

1. **Rebranded Editorial Copy & Visual Fidelity (Exact `mpped.com` Tokens):**
   - Preserve exact palette: `--brand-color-accent: #0032ff`, hover `#0028cc`, tint `#e9edff`, canvas `#f3f5f8`, surface `#ffffff`, ink `#14171c`, muted `#5f6672`, border `#e6e9ee`, night `#0b1330`, plus `[data-theme="dark"]` (`#050505` / `#111111`).
   - Preserve typography: **`EB Garamond`** (landing display/editorial), **`Switzer`** (UI sans with `tabular-nums` on numbers), **`Aptos 12pt`** (email composer/preview).
   - Replace US IB copy with **Indian Startup Outreach**: H1 `"AI-Powered Outreach for Indian Startup Founders"`, subcopy targeting Seed & Series A founders across Bengaluru, Delhi NCR, Mumbai, Chennai, and Hyderabad.
2. **Indian Campus & Ecosystem Marquee:**
   - Replace US business schools with **Indian Institutions & Communities** (`IIT Bombay`, `IIT Madras`, `IIT Delhi`, `BITS Pilani`, `IIIT Hyderabad`, `NIT Trichy`, `IIM Ahmedabad`, `DTU`, `SRCC`, `VIT`, `PES University`), and display **66+ curated Indian startups** across YC India, Peak XV Surge, Accel Atoms, Antler India, and YourStory Tech30.
3. **Interactive Live Sandbox Demo on `/` (No Login Wall to Preview):**
   - Visitors & Proofr evaluators can inspect the 3-step showcase and click **"Launch Local Workspace ->"** (`POST /api/auth/demo-session` or auto-seeded local workspace user) in 1 click without hitting a Stripe paywall or mandatory OAuth cloud secret.
4. **Honest Open-Source `/pricing` & `/methodology` Transparency:**
   - `/pricing` showcases **$0 / ₹0 Open-Source Local Edition** vs. commercial outreach SaaS (`Apollo ~$49–$100/1k`, `Clay $75–$185+/1k`, `mpped.com Pro $49.99/mo`) and explains Mailpit safe-mode & zero paid API keys.
   - Public `/privacy`, `/privacy/requests` (DPDP Act 2023 Sec 3(c)(ii) public-data compliance & instant opt-out/erasure), and `/acceptable-use` (anti-spam pacing, no bulk blasts).
5. **Local-First Auth.js v5 (`next-auth@5`) + Post-Login Resume Gate:**
   - **Auth.js v5 + `@auth/prisma-adapter`:** Email/password Credentials (`minLength: 12`, Node `node:crypto` `scryptSync` + 16-byte salt + `timingSafeEqual`) backed by PostgreSQL 18.1, plus optional Google & Microsoft Entra ID OAuth buttons rendered only when env keys are present (`$0` offline default).
   - **1-Click Demo Evaluator Bypass (`POST /api/auth/demo-session`):** Prominent secondary CTA on `/` and `/login` (*"Continue as Demo Evaluator — No Signup Required"*) signs an HTTP-only session for a seeded demo candidate with a 3-persona Sample Resume Picker so Proofr reviewers never hit a signup or PDF wall.
   - **Post-Login Gate (`middleware.ts`):** Mirrors `mpped.com`'s exact onboarding behavior—first-time login (`onboardingCompleted === false`) routes straight to `/app/profiler` (Resume Upload -> Live Extraction -> 12-Platform Ranking); returning users (`onboardingCompleted === true`) route to `/app/analytics` (or `returnTo`).

---

## 3. Codebase Placement & Implementation Blueprint

| File Path | Responsibility | Key Details |
| :--- | :--- | :--- |
| `src/app/globals.css` | Exact `mpped.com` CSS variables & `ns-*` primitives | Light + `[data-theme="dark"]`, `#0032ff`, `tabular-nums`, glassmorphism `.ns-glass` |
| `src/app/layout.tsx` | Font loading (`EB Garamond`, `Switzer`) & `ThemeScript` | Zero-FOUC theme hydration (`localStorage` + `prefers-color-scheme`) |
| `src/app/page.tsx` | Landing V2 (`[data-landing-v2]`) | Dusk `CloudSky` CSS/Canvas backdrop, 3-step sticky `#how` showcase, India hub arcs, FAQ, Night footer |
| `src/components/landing/CloudSky.tsx` | Lightweight GPU-friendly Canvas dusk sky | Radial keep-out mask behind hero text; respects `prefers-reduced-motion` |
| `src/components/landing/StickyShowcase.tsx` | Interactive 3-step `#how` preview | Live `"What Mapped read"` + ranked Indian founders preview + `ProfilePreparingCube` |
| `src/app/(auth)/login/page.tsx` & `register/page.tsx` | Auth pages + Demo Quick-Start | `minLength: 12` password validation, `returnTo=/app/analytics`, 1-click Demo Evaluator button |
| `src/lib/auth/auth.ts` & `src/middleware.ts` | Auth.js v5 (`next-auth@5`) + Post-Login Gate | `scryptSync` Credentials + `@auth/prisma-adapter` + `!onboardingCompleted -> /app/profiler` gate |
| `src/app/api/auth/demo-session/route.ts` | Zero-friction evaluator session endpoint | Issues signed demo session & lets reviewers pick 3 sample personas or upload own PDF |
| `src/app/privacy/requests/page.tsx` | DPDP Act 2023 Opt-Out & Erasure Request form | Writes directly to `EmailBlocklist` / `Founder` suppression in PostgreSQL |

---

## 4. Acceptance Criteria & Brownie-Point Upgrades

### Acceptance Criteria
- [ ] `/` renders in `< 1.0s` LCP with exact Cobalt `#0032ff`, `EB Garamond` H1, `Switzer` UI, and `#0b1330` night closing band.
- [ ] Both light mode and `[data-theme="dark"]` toggle cleanly without contrast failures (`>= 4.5:1`).
- [ ] `/login` and `/register` enforce 12-char passwords, CSRF protection, and offer a **1-click Demo Evaluator Login** that routes straight to `/app/analytics` or `/app/profiler`.
- [ ] `/privacy/requests` allows any founder/domain to request instant outreach suppression in PostgreSQL.

### "Get Selected at Any Cost" Brownie-Point Upgrades
1. **Interactive Landing Step-1 Live Parser Mini-Preview:** Typing activities into Step 1 on `/` highlights Indian entities (`IITB`, `Razorpay`, `WebRTC`) live in real time just like `mpped.com`'s interactive demo.
2. **India Startup Hub SVG/Canvas Arc Map:** Lightweight interactive SVG/Canvas map of India (`Bengaluru <-> Delhi NCR <-> Mumbai <-> Chennai <-> Hyderabad <-> Jaipur`) replacing generic WebGL globe bloat with instant 60fps rendering.
3. **Direct "For Proofr Reviewers" Methodology & Architecture Drawer:** A subtle header link `/blog/proofr-methodology` exposing our live system health (`PostgreSQL 18`, `Ollama`, `BGE-small`, `Mailpit :8025`) and unit-economics comparison directly in-app.
