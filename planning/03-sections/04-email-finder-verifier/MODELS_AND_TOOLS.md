# Section 04 — Models & Tools (`MODELS_AND_TOOLS.md`)

| Tool / Library | GitHub / Package | License | WHY Chosen | WHERE in Codebase | HOW Implemented |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Native Node DNS & TCP** | `node:dns/promises`, `node:net` | **Node Core (MIT)** | Zero extra binary dependencies; runs inside Next.js Node runtime with full control over 4s timeouts, `450`/`421` greylisting, and Port 25 fallback | `src/lib/email/verifyEmail.ts` | Async socket line-reader sending `EHLO` -> `MAIL FROM:<probe@local>` -> `RCPT TO` -> `QUIT` (never `DATA`) |
| **MIT Go Verifier (Optional Sidecar)** | `AfterShip/email-verifier` (`https://github.com/AfterShip/email-verifier`) | **MIT** | Battle-tested Go verifier with syntax, MX, role, disposable, catch-all, and SMTP checks; clean MIT license (unlike AGPL `ReacherHQ/check-if-email-exists`) | `services/aftership-verifier/` | Optional Docker/Go sidecar for Port-25-unblocked VPS deployments |
| **Disposable Domain List** | `disposable-email-domains` | **CC0-1.0** | Maintained open-source JSON list of burner domains; instant O(1) local rejection | `src/lib/email/disposableCheck.ts` | Loaded once into a module-level `Set<string>` |
| **PostgreSQL MX Cache** | `prisma/prisma` (`DomainMxCache` / `Startup`) | **Apache-2.0** | Prevents probing the same domain twice for catch-all status across co-founders (14-30 day TTL) | `prisma/schema.prisma` | Keyed by root `domain` with `mxHost`, `mxProvider`, `isCatchAll`, `checkedAt` |

### Cost Per 1,000 Founders Math (Verified Benchmark)
| Tier / Approach | Cost / 1,000 Founders | Notes |
| :--- | :--- | :--- |
| **Our Local OSS Waterfall (Node DNS + SMTP + Mailpit)** | **$0.00 / 1k** | Runs on developer laptop or existing app server; graceful `MX_VALID_SMTP_BLOCKED` if Port 25 closed |
| **Self-Hosted VPS (`AfterShip` / Node Worker)** | **~$0.50 – $6.00 / 1k** | Amortized Hetzner CX22/CX23 (€3.79–4.51/mo) or Contabo ($5.28–6/mo) or OCI Always Free + <$0.02 proxy bandwidth |
| **Commercial SaaS Benchmarks** | **$3.90 – $185+ / 1k** | MillionVerifier $3.90/1k; NeverBounce/ZeroBounce $8–12.90/1k; Hunter $11/1k; Prospeo $16.60–39/1k; Apollo ~$49–100/1k; Clay ~$75–185+/1k |
