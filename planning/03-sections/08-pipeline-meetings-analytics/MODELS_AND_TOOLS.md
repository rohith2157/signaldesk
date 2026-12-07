# Section 08 — Models & Tools (`MODELS_AND_TOOLS.md`)

| Layer / Need | Exact Library / Tool | License | WHY Chosen | WHERE in Codebase | HOW Implemented |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Kanban Drag-and-Drop** | `clauderic/dnd-kit` (`@dnd-kit/core`, `@dnd-kit/sortable`) | **MIT** | Accessible, keyboard-friendly, React 19 compatible, lightweight drag-and-drop without heavy wrapper overhead | `src/components/pipeline/KanbanBoard.tsx` | Optimistic UI column state synced via Next.js Server Action `updatePipelineStageAction` |
| **Charts & Activity Heatmap** | Custom Declarative **SVG Components** | **Zero deps** | Avoids bloated chart libraries (`recharts`/`chart.js` bundle weight) for crisp `mpped.com` Cobalt `#0032ff` heatmaps & funnels | `src/components/analytics/ActivityHeatmap.tsx`, `ConversionFunnel.tsx` | Pure React `<svg>` cells & bars with CSS hover tooltips & `tabular-nums` |
| **Past-Chats Fuzzy Dedupe** | `krisk/Fuse` (`fuse.js`) + PostgreSQL `pg_trgm` | **Apache-2.0** | Handles noisy user CSVs (`"Razorpay"` vs `"RazorpayX"`, `"Arjun M"` vs `"Arjun Maheswaran"`) cleanly | `src/app/api/settings/past-chats/route.ts` | Tokenized fuzzy match threshold `<= 0.3` on `(founderName, startupName)` |
| **Follow-Up Threading & Queue** | PostgreSQL `OutreachEvent` + `nodemailer` | **Apache-2.0** / **MIT-0** | Durable local queue without needing Redis/BullMQ on Windows (`100%` self-contained in Postgres 18) | `src/app/api/outreach/followups/tick/route.ts` | Queries `scheduledFor <= now()` with `idempotencyKey` preventing duplicate sends |
