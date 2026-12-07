# Section 09 — Models & Tools (`MODELS_AND_TOOLS.md`)

| Upgrade Capability | Exact Tool / Technique | License | WHY Chosen | WHERE in Codebase | HOW Implemented |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Grounding & Anti-Slop Telemetry** | `FActScore` entity audit + regex linter + optional `MiniCheck` (`llama3.2:3b`) | **MIT** / **Llama 3.2** | Turns AI safety into a visible, inspectable UX artifact (`Slop Score: 0`, `100% Grounded`) | `src/components/inbox/GroundingInspector.tsx` | Reads persisted `EmailDraft.groundingReport` JSON and renders DB-to-span links |
| **In-App Mailpit Bridge** | `axllent/mailpit` REST API (`/api/v1/messages`) | **MIT** | Lets reviewers verify MIME headers, attachments, and HTML rendering right inside `/app/inbox` | `src/app/api/mailpit/route.ts` | Proxies `GET http://localhost:8025/api/v1/messages` with graceful offline notice |
| **DPDP PII Scrubber** | Custom Regex Redactor (`PAN`, `Aadhaar`, `+91` phone) | **MIT (In-house)** | Prevents sensitive personal identifiers in resumes from hitting LLM context or logs | `src/lib/security/piiScrubber.ts` | Runs immediately after `unpdf` extraction before Ollama JSON call |
| **Post-MVP Verifier Worker** | `AfterShip/email-verifier` (Go) | **MIT** | Ready-to-deploy Port-25 sidecar for €3.79/mo VPS scaling beyond local dev | `services/aftership-verifier/` | Activated via `VERIFIER_SIDECAR_URL` env variable |
