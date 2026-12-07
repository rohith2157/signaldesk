# Section 07 — Models & Tools (`MODELS_AND_TOOLS.md`)

| Layer / Need | Exact Library / Tool | License | WHY Chosen | WHERE in Codebase | HOW Implemented |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Rich-Text Email Editor** | `ueberdosis/tiptap` (`@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`) | **MIT** | Clean extensible ProseMirror editor for inline bold/links/paragraphs in `Aptos 12pt`; strictly MIT core only (no paid Tiptap Pro) | `src/components/inbox/EmailComposer.tsx` | Custom mark/decoration highlights `[ai.connection]` spans in `rgb(0 50 255 / 18%)` |
| **SMTP Transport** | `nodemailer/nodemailer` + `@types/nodemailer` | **MIT-0** | Industry-standard Node SMTP client supporting attachments, `In-Reply-To`, `List-Unsubscribe-Post`, and pooled STARTTLS | `src/lib/email/mailer.ts` | Singleton `nodemailer.createTransport()` routed by `safeModeEnabled` |
| **Local SMTP Capture Sandbox** | `axllent/mailpit` (Docker: `axllent/mailpit:latest`) | **MIT** | Captures 100% of test/demo emails safely on `1025` SMTP and exposes Web UI + JSON API on `8025` | `docker-compose.yml`, `src/app/api/mailpit/route.ts` | Default `SMTP_HOST=localhost`, `SMTP_PORT=1025`; live message preview via `:8025/api/v1/messages` |
| **Zero-Docker Fallback Sandbox** | `nodemailer/ethereal` | **MIT-0** | Ephemeral test SMTP accounts if Docker/Mailpit isn't running on reviewer's machine | `src/lib/email/mailer.ts` | `nodemailer.createTestAccount()` fallback when Mailpit `:1025` is unreachable |
| **Date / IST Window Math** | Native `Intl.DateTimeFormat` (`Asia/Kolkata`) | **JS Built-in** | Zero extra timezone library needed (`moment` / `luxon` avoided per Ponytail) | `src/lib/email/scheduler.ts` | Computes next `09:30–17:30 IST` weekday slot + random `180–420s` jitter |
