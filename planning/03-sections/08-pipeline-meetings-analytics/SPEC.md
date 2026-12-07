# Section 08 — Kanban Pipeline, Automated Follow-Ups, Meetings & Analytics (`SPEC.md`)

> **Routes Covered:** `/app/pipeline`, `/app/meetings`, `/app/analytics`, `/app/settings` (Add Past Chats), `POST /api/outreach/followups/tick`, `updatePipelineStageAction`  
> **Primary Goal:** Complete the post-send recruiting CRM loop with `@dnd-kit` drag-and-drop stages, a deterministic **Day 7 / 14 / 21 threaded follow-up engine**, unified **Meetings + Thank-You Notes**, **"Add past chats" CSV deduplication**, and an **Activity Heatmap + Conversion Funnel**.

---

## 1. What `mpped.com` Did in This Section (Verified REA)

From `2184-99649853c1e7a82f.js`, `whats-new-october-2026.html`, and `whats-new-november-2026.html`:
1. **CRM Pipeline (`/app/pipeline`):** Tracks every target across `Lead -> Contacted -> Replied -> Meeting Booked -> Completed`. Moving a person out of `Contacted` automatically halts scheduled follow-ups; `Add past chats` marks targets `Completed`.
2. **3-Week Follow-Up Sequence (Nov 2026):** Drafts threaded reply follow-ups at **Day 7, Day 14, and Day 21** while in `Contacted` (free, doesn't consume draft credits; each follow-up replaces the previous unsent one; stops on reply or stage change; restarts if booked meeting is canceled; includes manual `They replied` button).
3. **Past Chats Import (`/app/settings`, Nov 2026):** Paste names or upload CSV (`name, firm, linkedin_url`) -> matches directory -> marks `Completed` -> pulls queued emails back to Drafts -> saves unmatched rows for future imports.
4. **Unified Meetings Detail (`/app/meetings`, Oct 2026):** `440px` detail panel combining **meeting time + video link + freeform notes + linked thank-you email draft**; deleting a canceled meeting preserves notes & Pipeline history while discarding only unsent thank-you drafts.
5. **Analytics (`/app/analytics`, default home):** Daily **activity heatmap** + **Leads -> Sent -> Replied** conversion funnel across selectable date ranges (`tabular-nums`).

---

## 2. What We Build for Indian Startups & Founders

1. **@dnd-kit CRM Kanban Board (`/app/pipeline`):**
   - 5 clean visual columns mapped to Prisma `PipelineStage` enums:
     1. **Leads** (`DISCOVERED`, `READY_TO_PITCH`, `DRAFTED`)
     2. **Contacted** (`TEST_SENT`, `SENT`, `FOLLOWUP_D7`, `FOLLOWUP_D14`, `FOLLOWUP_D21`)
     3. **Replied** (`REPLIED`)
     4. **Meeting Booked** (`MEETING_BOOKED`)
     5. **Completed / Closed** (`ARCHIVED` / `Completed`, plus filterable `BOUNCED` / `OPTED_OUT` badges)
   - Optimistic drag-and-drop backed by `updatePipelineStageAction` (logs immutable `OutreachEvent`, cancels queued follow-ups when leaving `Contacted`, or triggers thank-you draft creation when entering `MEETING_BOOKED`).
   - Quick `"They Replied"` and `"Mark Bounced"` inline actions on every card.
2. **Deterministic Day 7 / Day 14 / Day 21 Follow-Up Engine (+ Day 4 Fast-Bump Toggle):**
   - Whenever an initial email is sent (`SENT`), the scheduler queues `FOLLOWUP_D7` (`+7 days` inside `09:30–17:30 IST`), or `+4 days` if the user enables **Seed Fast-Bump Mode** (since Seed founders move fast).
   - `POST /api/outreach/followups/tick` (triggered via UI `"Process Due Follow-Ups"` button or local cron) checks all `Contacted` matches:
     - **Threaded (`In-Reply-To` / `References`):** Uses same subject (`Re: ...`) and concise 35–55 word nudge (zero new `[ai.connection]` fluff; **No-Repeat Rule** ensures follow-up #2/#3 adds a fresh 1-line proof point or exits politely on Day 21).
     - **Replace-Previous Rule:** Generating Day 14 automatically archives an unsent Day 7 draft so a founder is never double-nudged.
     - **Auto-Halt:** Stops immediately if `pipelineStage` moves to `REPLIED`, `MEETING_BOOKED`, `OPTED_OUT`, `BOUNCED`, or `Completed`.
3. **Unified Meetings Workspace (`/app/meetings`):**
   - Master list on left + `440px` right detail panel combining:
     - Meeting timestamp (IST), Google Meet / Zoom link, founder archetype & shared ties summary
     - Auto-saved Markdown **Meeting Notes** (with Indian startup prep prompts: *"What are they shipping next? What hiring bottlenecks did they mention?"*)
     - Auto-generated **Thank-You Email Draft** (`Aptos 12pt`, referencing meeting notes or keeping polite `15-min chat` gratitude, routed through Mailpit/SMTP).
   - Deleting a meeting keeps Pipeline history & notes intact and deletes only an unsent thank-you draft.
4. **Past Chats Deduplication (`/app/settings`):**
   - Paste or upload CSV (`name, startup_name, domain_or_linkedin`). Uses `Fuse.js` + `pg_trgm` fuzzy linkage to match existing `Founder` rows, sets `isPastChat = true` + `pipelineStage = Completed`, pulls any `SCHEDULED` emails back to `PENDING_REVIEW` drafts, and stores unmatched names in `UnmatchedPastChat` for future startup imports.
5. **Analytics Command Center (`/app/analytics`):**
   - **KPI Strip (`tabular-nums`):** `Founders Matched`, `Verified / MX-Valid`, `Emails Sent`, `Reply Rate (%)`, `Meetings Booked`, `Cost Saved vs Clay/Apollo ($0.00)`.
   - **GitHub-Style Daily Outreach Activity Heatmap:** Interactive 12-week SVG heatmap computed from `OutreachEvent`.
   - **Conversion Funnel:** `Leads -> Drafted -> Sent -> Replied -> Meeting Booked` across `7d / 30d / All-Time` ranges, plus breakdown by **Startup Stage** (`Seed` vs `Series A` vs `Growth`) and **Sector**.

---

## 3. Codebase Placement & Implementation Blueprint

| File Path | Responsibility | Key Details |
| :--- | :--- | :--- |
| `src/app/app/pipeline/page.tsx` & `KanbanBoard.tsx` | `@dnd-kit` Kanban CRM | Drag-and-drop across 5 stages + `"They Replied"` & `"Mark Bounced"` actions |
| `src/actions/pipeline.ts` | `updatePipelineStageAction` | Transactional stage update + `OutreachEvent` audit + follow-up cancel/re-arm |
| `src/app/api/outreach/followups/tick/route.ts` | Day 7 / 14 / 21 (or Day 4) follow-up processor | Enforces `Contacted`-only guard, no-repeat copy, and `In-Reply-To` threading |
| `src/app/app/meetings/page.tsx` | Meetings list + `440px` unified detail panel | Time, Meet link, auto-saved notes, inline thank-you email draft |
| `src/app/app/analytics/page.tsx` | Default post-login home dashboard | SVG daily activity heatmap + Funnel + Stage reply breakdown + `$0` cost tracker |
| `src/app/app/settings/page.tsx` | Past chats CSV importer & data export | Fuzzy links past chats (`isPastChat = true`), cancels scheduled drafts, JSON export |

---

## 4. Acceptance Criteria & Brownie-Point Upgrades

### Acceptance Criteria
- [ ] Dragging a card from `Contacted` to `Replied` in `/app/pipeline` persists to PostgreSQL and cancels any pending Day 7/14/21 follow-up `OutreachEvent`.
- [ ] Importing a CSV via `Add past chats` marks matched founders `Completed` and prevents them from appearing in `Select Top N` or new batches.
- [ ] Creating a meeting in `/app/meetings` auto-creates a linked `Thank-You` draft and persists notes independently if the meeting is removed.
- [ ] `/app/analytics` renders accurate live counts from PostgreSQL (`OutreachEvent` + `MatchResult`) with zero hardcoded fake metrics.

### "Get Selected at Any Cost" Brownie-Point Upgrades
1. **1-Click "Simulate Time Travel (+7 Days)" Demo Control:** Inside `/app/pipeline` or `/app/analytics`, a clearly labeled local-demo button runs `POST /api/outreach/followups/tick?simulateDays=7` so a Proofr reviewer can watch the **Day 7 threaded follow-up** generate and land in Mailpit in 3 seconds!
2. **Stage Reply-Rate Proof Chart:** Live bar chart comparing reply rates across `Seed`, `Series A`, and `Growth` to visually prove our Seed/Series A targeting thesis.
3. **Full Workspace JSON/CSV Export:** 1-click export of all matched founders, drafts, and outreach history from `/app/settings` (zero vendor lock-in).
