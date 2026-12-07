# 8. Limitations and Trade-Offs (`08-limitations-and-trade-offs.md`)

> Deep-dive companion to `METHODOLOGY_MASTER.md` Section 8.

---

## 1. Honest Engineering Limitations & Conscious Trade-Offs

| Area | Limitation / Constraint | Conscious Trade-Off & Mitigation Built Into Code |
| :--- | :--- | :--- |
| **1. Port 25 Blocking on ISPs & Clouds** | Home broadband ISPs and AWS/Azure/GCP block outbound TCP Port 25, preventing live `RCPT TO` mailbox checks from a laptop. | **Trade-off:** Never fake a green `VERIFIED` badge. Complete Stages 1–3 (syntax, disposable, DNS MX over Port 53) and label honestly as `MX_VALID_SMTP_BLOCKED`. Flip `ENABLE_SMTP_PROBE=true` on a €3.79/mo Hetzner VPS with rDNS/PTR for live `RCPT TO`. |
| **2. Catch-All Domains (Workspace / Zoho)** | Many Indian startups configure Accept-All mail servers where `anything@startup.in` returns `250 OK`. | **Trade-off:** Random dummy-probe (`xq7v9mk2-probe@domain`) detects catch-all domains once per 14–30 days and labels them `CATCH_ALL` (`confidence = 55`), prioritizing publicly listed emails over guessed patterns. |
| **3. Local LLM Hardware Variance** | `qwen2.5:7b-instruct` (~4.7 GB) requires ~8–10 GB RAM and runs slower on CPU-only laptops. | **Trade-off:** Keep 85% of the email deterministic (`mpped.com` scaffold) so the LLM writes only 1 sentence (`<= 35` words), support `qwen3.5:4b` / `llama3.2:3b` tiers, and guarantee a `< 20 ms` deterministic template fallback if Ollama is off. |
| **4. Windows PostgreSQL 18 `pgvector` Gap** | Stock Windows PostgreSQL 18.1 ships `pg_trgm`/`unaccent`/`citext` but not `pgvector`. | **Trade-off:** Store 384-d vectors as `Float[]` in Postgres and compute dot products in Node V8 (`< 1 ms` for 1,000 rows). Above ~50k founders, migrating to Linux `pgvector` HNSW requires only a 1-line schema/query swap. |
| **5. Automated Reply & Bounce Sync** | True real-time Gmail/Outlook inbox polling requires Google CASA / Microsoft OAuth verification. | **Trade-off:** Ship full manual `"They replied"` and `"Mark Bounced"` triggers + Mailpit local verification today, keeping a clean `InboundSyncAdapter` interface for IMAP/OAuth post-MVP. |
| **6. Scanned Image Resumes** | `unpdf` extracts text layers natively and cannot OCR flat scanned PDFs without heavy Tesseract/VLM binaries. | **Trade-off:** Detect `< 50` extracted characters immediately, return a clear prompt to upload a text PDF or paste bio text, and keep optional `docling` out of the Next.js critical path. |
