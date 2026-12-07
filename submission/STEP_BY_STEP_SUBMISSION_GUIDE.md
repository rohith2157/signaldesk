# Step-by-Step Proofr Submission Guide (Before 6:00 PM IST)

Use this runbook to verify the live SignalDesk deployment, publish your methodology Google Doc, and submit the Proofr form cleanly without typos or broken permissions.

---

## 1. Folder Overview (`C:\Task_Intern\mapped\submission\`)

| File | What It Is For |
| :--- | :--- |
| **`README.md`** | Quick-launch index of the submission bundle, verified URLs, and grounded key metrics. |
| **`STEP_BY_STEP_SUBMISSION_GUIDE.md`** | This click-by-click execution runbook (Google Docs export, Proofr form checklist, and 60-second live QA test). |
| **`METHODOLOGY_GOOGLE_DOC.html`** *(and/or `.md`)* | Cleanly formatted Proofr Methodology & Architecture write-up ready to import into Google Docs and share publicly. |

> **Note:** If a companion form-answers file or PDF export is also placed in `submission/`, check it before pasting. The full source methodology and benchmark logs also live in [`../planning/04-proofr-methodology/METHODOLOGY_MASTER.md`](../planning/04-proofr-methodology/METHODOLOGY_MASTER.md) and [`../BENCHMARK_REPORT.md`](../BENCHMARK_REPORT.md).

---

## 2. Turn `METHODOLOGY_GOOGLE_DOC.html` (or `.md`) into a Public Google Docs Link

Follow these exact clicks in Google Drive (`drive.google.com`):

1. **Upload:** Click **+ New** -> **File upload** -> select `C:\Task_Intern\mapped\submission\METHODOLOGY_GOOGLE_DOC.html` *(prefer `.html` so headings, tables, and formatting convert cleanly; use `.md` only if you prefer plain markdown import)*.
2. **Open with Google Docs:** Right-click the uploaded file in Google Drive -> **Open with** -> **Google Docs**.
   - *(Tip: Once it opens as a Google Doc, rename it clearly—e.g. `Maheshwaram Rohith — SignalDesk Proofr Methodology`—and skim tables/code blocks for page breaks.)*
3. **Share:** Click the blue **Share** button (top right).
4. **Set Public Viewer Access:** Under **General access**, change `Restricted` -> **Anyone with the link**, and confirm the role dropdown on the right is set to **Viewer**.
5. **Copy Link:** Click **Copy link** -> **Done**.
6. **5-Second Permission Sanity Check:** Open a **New Incognito / Private Window**, paste the copied Google Docs URL, and confirm the full document loads without asking for Google sign-in.

---

## 3. Exact Proofr Form Checklist

Double-check every field before clicking Submit.

### A. Verified Contact, Links & Grounded Project Details

- [ ] **Full Name:** `Maheshwaram Rohith`
- [ ] **Email Address (CRITICAL TYPO CHECK):**
  - Type **`maheshwaramrohith2157@gmail.com`**
  - Verify letter-by-letter: `m-a-h-e-s-h-w-a-r-`**`a`**`-m-r-o-h-i-t-h-2-1-5-7@gmail.com`
  - **Do NOT submit** the typo `maheshwarmrohith2157@gmail.com` (missing the `a` after `r`).
- [ ] **Phone Number:** `+91 83330 35340`
- [ ] **GitHub Repository Link:** `https://github.com/rohith2157/signaldesk`
- [ ] **Live App / Demo URL:** `https://signaldesk-brown.vercel.app`
- [ ] **Methodology Document (Public Google Doc Link):** `[PASTE THE "Anyone with the link (Viewer)" URL FROM SECTION 2]`
- [ ] **Demo Access Note (if a notes/instructions field is present):** Mention 1-click **"Try Demo"** in the top navbar or **"Continue as Demo Evaluator"** on `https://signaldesk-brown.vercel.app/login` (no password or API keys required).
- [ ] **Grounded Technical / Cost Facts (reference if asked in short-answer fields):**
  - **Email-finding & verification cost per 1,000 founders:** **`$0.00 / 1,000`** locally using `node:dns` MX + `node:net` TCP `:25` `RCPT TO` + `disposable-email-domains` (degrades honestly to `MX_VALID_SMTP_BLOCKED` on Port-25-blocked clouds), or **`~$0.50–$6.00 / 1,000`** on a Port-25-open VPS (Hetzner CX22/CX23 €3.79–4.51/mo), vs. `$3.90–$12.90/1k` for MillionVerifier/ZeroBounce/Hunter and `$49–$185+/1k` for Apollo/Clay.
  - **Corpus & Stack:** `50` real Indian startups (`34` curated + `16` live `yc-oss/api`), `64` real founders, `80` canonical entities; Next.js 15 + PostgreSQL 18.1 + Prisma (`pg_trgm`) + `unpdf` + `Xenova/bge-small-en-v1.5` (384-d `q8` ONNX) + Ollama `qwen2.5:3b-instruct` with `<20ms` deterministic fallback + `100%` FActScore & Anti-Slop (`slopScore === 0`).

### B. 4 Subjective / Honest Fields — Rohith Must Type Himself

Do **not** copy-paste AI-generated filler here. Type your own honest, specific answers directly in the form:

- [ ] **1. Hours spent:** `[FILL YOUR ANSWER — enter your honest total hours spent building, testing, and deploying SignalDesk]`
- [ ] **2. Show title:** `[FILL YOUR ANSWER — enter your genuine show title]`
- [ ] **3. Favourite protagonist & reason:** `[FILL YOUR ANSWER — name your genuine favourite protagonist and write your real reason in your own voice]`
- [ ] **4. Top 3 shows:** `[FILL YOUR ANSWER — list your real top 3 shows]`

---

## 4. Pre-Submit 60-Second Live Verification Test

Run this quick end-to-end check on **`https://signaldesk-brown.vercel.app`** right before submitting:

### `0:00 – 0:20` · Open Live Site & Test String-Tie Footer (Open / Close)
1. Open **`https://signaldesk-brown.vercel.app`** in a clean browser tab (confirm hero loads with `Launch Demo Workspace` and `Upload Your Resume`).
2. Scroll to the bottom footer (`Thank You` / `Looking Forward to Connect with You!`).
3. Click the **blue String-Tie Disc** (or the **`CLICK CIRCLE TO UNTIE P.S. NOTE`** pill button):
   - **Pass check:** The SVG cord loosens, the pill updates to **`UNTIED · P.S. NOTE OPEN`**, and the warm cream postcard (`P.S. · TO YASH & TEAM PROOFR`) unfurls smoothly.
   - **Email check in footer:** Confirm the displayed email reads **`maheshwaramrohith2157@gmail.com`**.
4. Click **`Tie it back up`** (or click the disc again):
   - **Pass check:** The postcard collapses cleanly back into the closed state.

### `0:20 – 0:35` · Test 1-Click Demo Login
1. Click **`Try Demo`** in the fixed top navbar (or click **`Launch Demo Workspace`** -> `/login` -> **`Continue as Demo Evaluator`**).
2. **Pass check:** `POST /api/auth/demo-session` succeeds without error and redirects directly into **`/app/people`** showing the ranked Indian founders table.

### `0:35 – 1:00` · Test PDF Resume Upload (`/app/profiler`)
1. Click **`Profiler`** in the top navigation bar (or open **`https://signaldesk-brown.vercel.app/app/profiler`**).
2. Under **`1. Upload your resume PDF (< 5MB)`**, drag-and-drop or click **`Drop your PDF resume here, or click to browse`** and select your PDF resume (e.g. `Maheshwaram_Rohith_Resume.pdf`, under `5 MB`).
   - *(Optional fast check: you can also verify the 1-click **`Load Sample: Full-Stack AI Builder`** button.)*
3. Click **`Extract Facts & Rank Indian Founders`**.
4. **Pass check:**
   - The **`ProfilePreparingCube`** progress overlay advances through `unpdf` extraction, OWASP LLM02 PII scrubbing, and 3-facet `Xenova/bge-small-en-v1.5` vector ranking.
   - The right-hand **`What Mapped Read`** card populates with extracted school, skills, and projects.
   - The page redirects cleanly to **`/app/people`** with updated ranked Indian founders and zero error banners.

---

## Final Go / No-Go Check Before Clicking Submit

- [ ] `https://signaldesk-brown.vercel.app` live test passed (String-Tie Footer open/close, Demo login, Resume upload)
- [ ] Google Doc shared as **Anyone with the link -> Viewer** and tested in Incognito
- [ ] Email spelled **`maheshwaramrohith2157@gmail.com`**
- [ ] All **4 personal fields** (`Hours spent`, `Show title`, `Favourite protagonist & reason`, `Top 3 shows`) honestly filled in by Rohith
- [ ] Submitted before **6:00 PM IST**
