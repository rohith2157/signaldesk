# API Contracts & Server Actions Specification

> **Runtime:** Next.js 15 App Router (`src/app/api/**/route.ts` + `src/actions/*.ts`), validated end-to-end with **Zod** and backed by **Prisma Client** on local PostgreSQL 18.1.  
> **Design Rule:** Heavy binary uploads (PDF resumes), streaming/long-running AI calls (Ollama inference, batch email verification), and external webhooks/cron ticks use **REST Route Handlers** (`/api/*`). Fast UI mutations (Kanban stage moves, draft edits, template selection) use **Next.js Server Actions** with `revalidatePath`.

---

## 1. API Surface Overview

| Layer | Endpoint / Action | Purpose | Auth / Safety Guard |
| :--- | :--- | :--- | :--- |
| REST | `GET /api/health` | Check PostgreSQL 18, Mailpit (`:8025`), Ollama (`:11434`), and cached ONNX embedder | Read-only local status |
| REST | `GET /api/auth/session` / `POST /api/auth/[...nextauth]` | Auth.js v5 (`next-auth@5`) session validation, `scrypt` Credentials, optional Google/MS OAuth | `401` triggers `/login?returnTo=...`; CSRF token (`x-csrf-token`) |
| REST | `POST /api/auth/register` | Create `UserProfile` with `scryptSync` + 16-byte random salt (`password minLength: 12`) | Forces `onboardingCompleted = false` -> `/app/profiler` |
| REST | `POST /api/auth/demo-session` | **1-Click Demo Evaluator Bypass** (issues signed session + 3 sample Indian resumes) | Zero signup required; sandboxed demo user |
| REST | `POST /api/profile/resume` | Upload PDF resume (`unpdf` parse + PII scrub + Ollama JSON + substring audit + 3-facet BGE-small 384-d) | `multipart/form-data`, max 5 MB, PDF magic-bytes, sets `onboardingCompleted = true` |
| REST | `GET /api/profile` / `PATCH /api/profile` | Read or manually edit normalized user profile & preferences | Recomputes `embedding384` + 3 facets on skill/role edit |
| REST | `GET /api/startups` | Query & filter 12-platform Indian startup/founder directory (`pg_trgm` fuzzy search, stage, city, sector, platform) | Pagination cursor (`limit <= 100`) |
| REST | `POST /api/startups/sync` | Run zero-key 12-platform sync adapters (`yc-oss/api`, YourStory/Inc42 RSS, PH RSS, GitHub OSS, HN Algolia) | Enforces `robots-parser`, `>= 1,000 ms` delay & 4-stage canonical dedup |
| REST | `POST /api/startups/import` | User-initiated CSV/URL import for Wellfound, Peerlist Launchpad/Profile, Cutshort, or DPIIT datasets | Idempotent 4-stage merge by `Startup.domain` / `pg_trgm` / registry ID |
| REST | `POST /api/matches/recompute` | Run two-stage hybrid ranking (`RRF k=60` + IDF rarity + Hiring Intent + StageReplyPrior) across 12-platform pool | Excludes `isOptedOut`, `isPastChat`, `isExecutiveHidden`, & 14d `cooldownUntil` |
| REST | `GET /api/matches` | Retrieve ranked founders with diagnostic match badges (`matchedSignalsJson`), `sourceBadges`, & `pipelineStage` | Filterable by `minScore`, `stage`, `city`, `platform`, `excludePastChats` |
| REST | `POST /api/email-finder/verify` | Run 5-stage waterfall (syntax/disposable -> DNS MX -> catch-all probe -> SMTP `RCPT TO`) | Cached domain catch-all TTL (14d), per-MX rate limit, graceful `MX_VALID_SMTP_BLOCKED` |
| REST | `POST /api/drafts/generate` | Generate deterministic template + grounded `[ai.connection]` (`qwen2.5:7b-instruct` + 4-layer audit) | Anti-slop linter (`65–120` words) + fail-closed deterministic fallback |
| REST | `POST /api/templates/apply` | Preview or retroactively apply updated `EmailTemplate` to unsent drafts where `isManuallyEdited = false` | Never overwrites manually edited drafts (`mpped Oct 2026`) |
| REST | `POST /api/outreach/send` | Send single email (`Send now`), self-preview (`Email me a copy`), or jittered batch (Mailpit / live SMTP) | Idempotency key + `dailySendCap` + `1.5%` bounce circuit breaker |
| REST | `POST /api/outreach/bounce` | Mark bounced address, add domain/email to blocklist, and allow corrected-email resend | Prevents future outreach to bounced email (`mpped Oct 2026`) |
| REST | `POST /api/outreach/past-chats` | Upload CSV/list (`name, firm, linkedin_url`), mark matches `COMPLETED`, unschedule pending drafts | Stores unmatched rows in `PastChatEntry` (`mpped Nov 2026`) |
| REST | `POST /api/outreach/followups/tick` | Process due Day 7 / 14 / 21 (or Day 4 fast-bump) follow-ups inside `09:30–17:30 IST` | Skips `REPLIED`, `MEETING_BOOKED`, `OPTED_OUT`, `BOUNCED` |
| REST | `GET` / `POST /api/meetings` | Create/update unified meeting (`time`, `meetingLink`, `notes`, linked `thankYouDraftId`) or archive from view | Preserves notes & `Pipeline` history (`mpped Oct 2026`) |
| REST | `GET /api/analytics` | Compute daily outreach activity heatmap & `Leads -> Sent -> Replied` conversion funnel | Filterable by date range (`mpped Oct 2026`) |
| REST | `GET` / `POST /api/unsubscribe/[token]` | **RFC 8058** One-Click Unsubscribe handler (`List-Unsubscribe-Post`) | Marks `OPTED_OUT` within 48h & cancels future follow-ups |
| Action | `updatePipelineStageAction` | Move `MatchResult` across Kanban columns + log `OutreachEvent` | Optimistic UI + server Zod validation |
| Action | `saveEmailDraftAction` | Save manual user edits to `subject` / `bodyMarkdown` + re-run slop/word-count lint | Preserves audit provenance |
| Action | `toggleSafeModeAction` | Toggle `UserProfile.safeModeEnabled` (Mailpit vs Live SMTP) | Requires explicit confirmation flag |

---

## 2. Detailed REST Route Handler Contracts

### 2.0 Auth.js v5 & Demo Evaluator Endpoints (`POST /api/auth/demo-session`, `POST /api/auth/register`)
- **`POST /api/auth/register`:** Validates `{ firstName, fullName, email, password }` (`password.length >= 12`), hashes password with `node:crypto` `scryptSync` + 16-byte random salt, creates `UserProfile` (`onboardingCompleted: false`), and returns `201` with `redirectTo: "/app/profiler"`.
- **`POST /api/auth/demo-session`:** Accepts `{ personaId?: "aarav" | "diya" | "rohan" }`, binds an HTTP-only Auth.js session for the sandboxed evaluator user, and lets Proofr reviewers test either instant pre-seeded resumes (`< 3s` re-rank) or upload their own PDF on `/app/profiler`.

---

### 2.1 `POST /api/profile/resume`
Uploads a candidate PDF resume (or applies a selected Demo Sample Resume), extracts raw text via `unpdf` (`export const runtime = 'nodejs'`), scrubs Indian PII (Aadhaar/PAN/phone), parses canonical JSON facts via local Ollama (`qwen2.5:7b-instruct` with substring grounding & Indian Canonical Dictionary fallback), flags routine skills (`isRoutineSkill: true` for `Python`/`React`/`SQL`), computes 3-facet 384-d `Xenova/bge-small-en-v1.5` embeddings (`background`, `project`, `combined`), updates `UserProfile` (`onboardingCompleted = true`), and triggers `/api/matches/recompute` across the 12-platform pool.

- **Request:** `multipart/form-data`
  - `file`: `File` (`application/pdf`, `<= 5 MB`) or `demoPersonaId`: `"aarav" | "diya" | "rohan"`
  - `userId`: `string` (derived from verified Auth.js session)
- **Response (`200 OK`):**
```json
{
  "ok": true,
  "profile": {
    "id": "cm4x9abc...",
    "fullName": "Aarav Sharma",
    "collegeCanonical": "inst:iit_bombay",
    "homeCity": "city:jaipur",
    "currentCity": "city:bengaluru",
    "languages": ["hindi", "marathi"],
    "skills": [
      { "token": "rust", "isRoutineSkill": false },
      { "token": "webrtc", "isRoutineSkill": false },
      { "token": "typescript", "isRoutineSkill": true }
    ],
    "pastCompanies": ["co:razorpay"],
    "projects": [
      {
        "title": "WebRTC Voice-Latency Router",
        "summary": "Reduced p95 jitter by 38% across real-time audio streams",
        "stack": ["rust", "webrtc"]
      }
    ],
    "targetRoles": ["Founding Engineer", "Full-Stack Intern"],
    "onboardingCompleted": true,
    "extractionEngine": "unpdf+ollama:qwen2.5:7b-instruct",
    "embeddingModel": "Xenova/bge-small-en-v1.5",
    "embeddingDims": 384
  }
}
```
- **Error Responses:**
  - `400 BAD_REQUEST`: Invalid MIME/magic bytes or empty/scanned-image PDF with `< 50` extracted characters (UI surfaces `"Paste resume text instead"` fallback).
  - `413 PAYLOAD_TOO_LARGE`: File exceeds 5 MB.

---

### 2.2 `POST /api/matches/recompute` & `POST /api/startups/sync`
`POST /api/matches/recompute` runs Stage-1 guardrails (`!isOptedOut`, `!isPastChat`, `cooldownUntil` expired, `!isExecutiveHidden`) + Stage-2 hybrid explainable ranking across the **12-platform** `Startup` & `Founder` pool for a `UserProfile`, updating `MatchResult` without overwriting active `pipelineStage` or `isPastChat` flags.

- **Request Body (`application/json`):**
```json
{
  "userId": "cm4x9abc...",
  "filters": {
    "stages": ["PRE_SEED", "SEED", "SERIES_A"],
    "cities": ["city:bengaluru", "city:mumbai", "city:delhi_ncr"],
    "sectors": ["AI/Infra", "FinTech", "SaaS/DevTools"],
    "platforms": ["YC_INDIA", "SURGE", "ACCEL_ATOMS", "ANTLER_INDIA", "GITHUB_OSS", "HN_ALGOLIA"]
  },
  "weights": {
    "semantic": 0.40,
    "rarityOverlap": 0.30,
    "hiringIntent": 0.20,
    "stagePropensity": 0.10
  }
}
```
- **Response (`200 OK`):**
```json
{
  "ok": true,
  "computedCount": 148,
  "skippedPastChats": 4,
  "durationMs": 56,
  "topMatches": [
    {
      "matchId": "cm4xmatch01",
      "founderId": "cm4xfndr01",
      "founderName": "Soham Ganatra",
      "startupName": "Composio",
      "sourceBadges": ["YC_INDIA", "GITHUB_OSS"],
      "stage": "SERIES_A",
      "totalScore": 0.931,
      "subScores": {
        "semanticScore": 0.89,
        "rarityOverlapScore": 0.94,
        "hiringIntentScore": 0.92,
        "stagePropensityScore": 0.88
      },
      "matchedSignals": [
        {
          "type": "ALMA_MATER",
          "token": "IIT Bombay",
          "rarityWeight": 0.94,
          "userEvidence": "B.Tech CSE, IIT Bombay (2026)",
          "founderEvidence": "Alumnus, IIT Bombay CSE"
        }
      ],
      "isPastChat": false
    }
  ]
}
```

- **`POST /api/startups/sync`** executes zero-key adapters (`yc-oss/api`, YourStory/Inc42 RSS, Product Hunt RSS, GitHub REST API, HN Algolia API) with `robots-parser` validation, `>= 1,000 ms` per-host pacing, and 4-stage canonical deduplication (`{ inserted, merged, skippedRobots }`).
- **`POST /api/startups/import`** ingests user-supplied Wellfound, Peerlist Launchpad/Profile URLs, Cutshort CSVs, or DPIIT OGD/Dataful CSV exports through the same 4-stage canonical merge pipeline.

---

### 2.3 `POST /api/email-finder/verify`
Runs the zero-cost 5-stage verification waterfall (reproducing MIT `AfterShip/email-verifier` logic in Node `node:dns` + `node:net`): syntax/role filter -> `disposable-email-domains` -> `dns.resolveMx` -> domain catch-all dummy probe (cached 14 days on `Startup`) -> target `RCPT TO` + immediate `QUIT`.

- **Request Body (`application/json`):**
```json
{
  "founderId": "cm4xfndr01",
  "forceRefresh": false
}
```
- **Response (`200 OK`):**
```json
{
  "ok": true,
  "founderId": "cm4xfndr01",
  "bestCandidate": {
    "email": "rohan@startup.in",
    "pattern": "{first}@{domain}",
    "status": "VALID",
    "confidence": 95,
    "mxHost": "aspmx.l.google.com",
    "isCatchAll": false
  },
  "candidatesTested": [
    { "email": "rohan@startup.in", "code": 250, "status": "VALID" },
    { "email": "rohan.gupta@startup.in", "code": 550, "status": "INVALID" }
  ],
  "costUsd": 0.0
}
```
- **Notes:**
  - If the random dummy probe (`__nonexistent_9f8a2c1b__@domain`) returns `250 OK`, `status` is tagged `CATCH_ALL` (`confidence: 55–70`) rather than falsely claiming `VALID`.
  - If receiving MX replies `450`/`421` (greylisting), `status` returns `GREYLISTED_RETRY` for deferred backoff instead of discarding the candidate.
  - If outbound Port 25 is blocked by local residential ISP or cloud firewall, the endpoint returns `status: "MX_VALID_SMTP_BLOCKED"` (`confidence: 45–65` when pattern + MX align) without crashing.

---

### 2.4 `POST /api/drafts/generate`
Produces an email draft for a `MatchResult` matching `mpped.com`'s exact empirically validated structure (`17%` reply rate case study in `/blog/ideal-template-for-emails`): deterministic fixed scaffold + **only** the bounded `[ai.connection]` slot (or up to 3 `[ai.*]` blocks on custom templates), followed by 4-layer entity-grounding and anti-slop verification.

- **Request Body (`application/json`):**
```json
{
  "matchId": "cm4xmatch01",
  "templateSlug": "mpped-indian-seed-default-v1",
  "followUpStep": 0,
  "tone": "founder-direct"
}
```
- **Response (`200 OK`):**
```json
{
  "ok": true,
  "draft": {
    "id": "cm4xdraft01",
    "subject": "IIT Bombay Connection | CS Senior Interested in Example AI Labs",
    "aiConnectionText": "Seeing your move from Flipkart's checkout infra to building Example AI Labs' Postgres-backed workflow engine stood out—I recently cut p95 Postgres query latency by 38% on a 120k-row TypeScript router.",
    "bodyMarkdown": "Hi Rohan,\n\nI hope all is well. My name is Aarav Sharma, and I'm a final-year CS student at IIT Bombay building backend infrastructure.\n\nSeeing your move from Flipkart's checkout infra to building Example AI Labs' Postgres-backed workflow engine stood out—I recently cut p95 Postgres query latency by 38% on a 120k-row TypeScript router.\n\nWould you be open to a 15-minute intro chat to discuss your work at Example AI Labs? I'd greatly appreciate any insights you could share.\n\nI've attached my resume for reference.\n\nBest,\nAarav",
    "wordCount": 91,
    "slopScore": 0.0,
    "hallucinationPassed": true,
    "usedFallback": false,
    "groundingReport": {
      "citedFactIds": ["user.college", "user.project.0", "founder.pastCompany.0", "startup.techStack.0"],
      "unverifiedEntities": [],
      "passed": true
    },
    "modelUsed": "ollama:qwen2.5:7b-instruct"
  }
}
```

---

### 2.5 `POST /api/outreach/send`
Executes safe delivery (`Send now`, `Email me a copy` self-test, or scheduled jittered batch) for an approved `EmailDraft`. Enforces `hallucinationPassed === true`, checks `isPastChat` deduplication (for `followUpStep === 0`), routes to local **Mailpit** (`localhost:1025`) whenever `UserProfile.safeModeEnabled === true`, or dispatches via jittered SMTP inside `09:30–17:30 IST` with RFC 8058 headers when safe mode is explicitly off, then schedules Day 7/14/21 follow-up events.

- **Request Body (`application/json`):**
```json
{
  "draftId": "cm4xdraft01",
  "mode": "send_now",
  "idempotencyKey": "send-cm4xdraft01-step0",
  "scheduleFollowUps": true
}
```
- *(Note: `mode` supports `"send_now"`, `"email_me_a_copy"`, or `"schedule_jittered"`; failed live sends automatically queue a next-weekday retry.)*
- **Response (`200 OK`):**
```json
{
  "ok": true,
  "channel": "mailpit",
  "smtpMessageId": "<cm4xdraft01@mapped.local>",
  "mailpitPreviewUrl": "http://localhost:8025",
  "pipelineStage": "TEST_SENT",
  "scheduledFollowUps": [
    { "step": 1, "label": "FOLLOWUP_D7", "scheduledFor": "2026-12-12T10:30:00.000+05:30" },
    { "step": 2, "label": "FOLLOWUP_D14", "scheduledFor": "2026-12-19T11:12:00.000+05:30" },
    { "step": 3, "label": "FOLLOWUP_D21", "scheduledFor": "2026-12-26T09:47:00.000+05:30" }
  ]
}
```

---

## 3. Next.js 15 Server Actions (`src/actions/*.ts`)

```typescript
// src/actions/pipeline.ts
export type UpdatePipelineStageInput = {
  matchId: string;
  nextStage: PipelineStage;
  notes?: string;
};

// src/actions/drafts.ts
export type SaveEmailDraftInput = {
  draftId: string;
  subject: string;
  bodyMarkdown: string;
};

// src/actions/settings.ts
export type ToggleSafeModeInput = {
  userId: string;
  safeModeEnabled: boolean;
  confirmationPhrase?: "ENABLE_LIVE_SMTP";
};
```

Every Server Action:
1. Validates input via `zod.safeParse()`.
2. Wraps DB mutation + `OutreachEvent` insertion inside `prisma.$transaction([...])` so Kanban moves and audit logs can never drift.
3. Calls `revalidatePath('/inbox')` and `revalidatePath('/pipeline')` before returning a typed `{ ok: true, data } | { ok: false, error }` union.
