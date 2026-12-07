# Proofr Founding Tech Internship — Submission Index

**Candidate:** Maheshwaram Rohith  
**Verified Email:** `maheshwaramrohith2157@gmail.com` *(double-check the **`a`** in `maheshwaram` — never `maheshwarmrohith2157`)*  
**Phone:** `+91 83330 35340`  
**Product:** **SignalDesk** — Open-source, zero-paid-API Indian startup discovery & grounded cold-outreach engine  
**Deadline:** **6:00 PM IST** (Proofr Founding Full-Stack Tech Internship Submission)

---

## Submission Order (Under 5 Minutes)

Follow [`STEP_BY_STEP_SUBMISSION_GUIDE.md`](./STEP_BY_STEP_SUBMISSION_GUIDE.md) in this exact sequence:

1. **Run the 60-Second Live Verification Test** on [`https://signaldesk-brown.vercel.app`](https://signaldesk-brown.vercel.app) (String-Tie Footer open/close -> Demo login -> PDF Resume upload on `/app/profiler`).
2. **Publish the Methodology Google Doc** from `METHODOLOGY_GOOGLE_DOC.html` (or `.md`) -> Google Drive -> **Open with Google Docs** -> **Share: Anyone with the link (Viewer)** -> verify in Incognito.
3. **Fill the Proofr Submission Form** using the exact checklist in `STEP_BY_STEP_SUBMISSION_GUIDE.md`, manually typing the **4 honest personal fields** (`Hours spent`, `Show title`, `Favourite protagonist & reason`, `Top 3 shows`) and double-checking `maheshwaramrohith2157@gmail.com`.
4. **Submit before 6:00 PM IST.**

---

## Folder Contents (`C:\Task_Intern\mapped\submission\`)

| File | Purpose |
| :--- | :--- |
| [`README.md`](./README.md) | This submission index, verified links, and quick execution order. |
| [`STEP_BY_STEP_SUBMISSION_GUIDE.md`](./STEP_BY_STEP_SUBMISSION_GUIDE.md) | Exact click-by-click runbook: folder overview, Google Docs public share setup, full Proofr form checklist, and 60-second live test. |
| `METHODOLOGY_GOOGLE_DOC.html` *(and/or `.md`)* | Formatted Proofr Methodology & Architecture document ready to upload to Google Drive and convert into a public Google Docs link. |

*(Upstream canonical source docs in this repository: [`README.md`](../README.md), [`BENCHMARK_REPORT.md`](../BENCHMARK_REPORT.md), and [`planning/04-proofr-methodology/METHODOLOGY_MASTER.md`](../planning/04-proofr-methodology/METHODOLOGY_MASTER.md).)*

---

## Verified URLs & Grounded Quick Facts

| Item | Verified Value |
| :--- | :--- |
| **Live Deployed App** | [`https://signaldesk-brown.vercel.app`](https://signaldesk-brown.vercel.app) |
| **Demo Login Page** | [`https://signaldesk-brown.vercel.app/login`](https://signaldesk-brown.vercel.app/login) (`Continue as Demo Evaluator`) |
| **GitHub Repository** | [`https://github.com/rohith2157/signaldesk`](https://github.com/rohith2157/signaldesk) |
| **LinkedIn / Hugging Face** | `linkedin.com/in/rohith-maheshwaram-b2777531a` · `huggingface.co/rohith2157` |
| **Core Stack** | Next.js 15 (App Router, TypeScript, Tailwind CSS v4), PostgreSQL 18.1 + Prisma ORM (`pg_trgm`, `unaccent`, `citext`), `unpdf`, `@huggingface/transformers` (`Xenova/bge-small-en-v1.5`, 384-d `q8` ONNX), Ollama `qwen2.5:3b-instruct` + deterministic fallback, `@tanstack/react-table` + `@tanstack/react-virtual`, `@tiptap/react`, `@dnd-kit/core`, `nodemailer` + Mailpit |
| **Seeded Indian Corpus** | `50` real Indian startups (`34` curated + `16` live `yc-oss/api`), `64` real founders, `80` canonical entities, `6` email templates |
| **Email Verification Cost** | **`$0.00 / 1,000 founders`** locally (`node:dns` MX + `node:net` TCP `:25` `RCPT TO` + `disposable-email-domains`, degrading honestly to `MX_VALID_SMTP_BLOCKED` on Port-25-blocked networks); **`~$0.50–$6.00 / 1,000`** on a self-hosted Port-25-open VPS (Hetzner CX22/CX23) |
| **QA & Grounding Pass Rate** | `npx tsc --noEmit` (`0` errors), `pnpm build` (exit `0`), **`100%` (5/5)** FActScore & Anti-Slop (`slopScore === 0`), **`20/20`** concurrent `FOR UPDATE SKIP LOCKED` claims in `662.56 ms` (`0` duplicates) |
