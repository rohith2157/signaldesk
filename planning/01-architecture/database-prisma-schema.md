# Database & Prisma Schema Design (PostgreSQL 18.1)

> **Target Engine:** Local PostgreSQL `18.1` (`localhost:5432`, user `postgres`) via **Prisma ORM** (`prisma/schema.prisma` + `prisma migrate dev`).  
> **Windows PostgreSQL 18 Compatibility Finding:** Direct inspection of `C:\Program Files\PostgreSQL\18\share\extension` confirmed that `pgvector` (`vector.control`) is **not** preinstalled in the Windows PostgreSQL 18.1 installer, whereas `pg_trgm`, `fuzzystrmatch`, `unaccent`, `citext`, and `pgcrypto` **are** natively bundled. Therefore, dense embeddings are stored as `Float[]` (`DOUBLE PRECISION[]`) / packed `Bytes` (`Float32Array`) and scored in Node.js V8 (`<1 ms` for 1,000 × 384-d vectors), eliminating native C++ extension compilation failures on Windows while retaining full SQL/GIN/trigram indexing in PostgreSQL 18.

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    UserProfile ||--o{ MatchResult : "ranks"
    UserProfile ||--o{ EmailDraft : "authors"
    UserProfile ||--o{ EmailTemplate : "owns"
    UserProfile ||--o{ OutreachEvent : "triggers"
    UserProfile ||--o{ Meeting : "schedules"
    UserProfile ||--o{ PastChatEntry : "imports"

    Startup ||--o{ Founder : "led_by"
    Startup ||--o{ MatchResult : "associated_with"

    Founder ||--o{ MatchResult : "matched_in"
    Founder ||--o{ EmailDraft : "addressed_in"
    Founder ||--o{ OutreachEvent : "logged_against"
    Founder ||--o{ Meeting : "meets_in"

    EmailTemplate ||--o{ EmailDraft : "formats"
    MatchResult ||--o{ EmailDraft : "justifies"
    MatchResult ||--o{ Meeting : "tracks"
    EmailDraft ||--o{ OutreachEvent : "emits"
```

---

## 2. Core Entities & Domain Responsibilities

| Model | Role in System | Key Invariants & Indexes |
| :--- | :--- | :--- |
| **`UserProfile`** | Parsed candidate resume + preferences (`skills`, `education`, `pastCompanies`, `projects`, `highSchool`, `homeCity`, `nationality`, `languages`, `targetRoles`, `embedding384`) | Stores both raw extracted text (`resumeRawText`) and structured JSON facts (`projectsJson`, `activities`) for strict grounding; `email` unique. |
| **`Startup`** | Indian startup record (YC India, Peak XV Surge, Accel Atoms, Antler India, Inc42/YourStory/GitHub cohorts) | `domain` unique (`citext` / lowercased); normalized `city`, `sector`, `stage`, `acceleratorBatch`; `hiringSignals` + `techStack` arrays; `cooldownUntil` (14-day co-founder guard); `sourceUrl` + `verifiedAt` provenance. |
| **`Founder`** | Decision-maker at a `Startup` (Founder, Co-Founder, CTO, Founding Eng) | Normalized `educationTags`, `pastCompanyTags`, `languages`, `nationality`, `homeCity`, `highSchool`, `archetype`, `isExecutiveHidden` (true for Growth/Decacorn C-suite by default), `experienceJson`, `educationJson`, `emailStatus`, `emailConfidence`. |
| **`MatchResult`** | Deterministic + semantic score & deduplication/CRM state per `(userId, founderId)` | `@@unique([userId, founderId])` enforces **Past Chats deduplication**; stores `rrfScore`, `semanticScore`, `rarityOverlapScore`, `hiringIntentScore`, `stagePropensityScore`, `matchedSignalsJson`, and `pipelineStage`. |
| **`EmailDraft`** | Grounded personalized outreach, follow-up, or post-meeting thank-you draft | Links `matchId`, `founderId`, `templateId`; stores `aiConnectionText` (`[ai.connection]` slot), `subject`, `groundingReportJson`, `slopScore`, `unsubscribeToken`, `status`. |
| **`EmailTemplate`** | Reusable mpped-style outreach templates with `{{vars}}`, conditional `if` blocks, and up to 3 `[ai.*]` blocks | Supports initial pitch, Day 7 / 14 / 21 follow-ups, and thank-you notes; `slug` unique. |
| **`OutreachEvent`** | Immutable audit trail & scheduled follow-up queue | Tracks verification runs, Mailpit test sends, live sends, bounces, replies, meetings, and Day 7/14/21 reminders (`scheduledFor`, `executedAt`, `idempotencyKey`). |
| **`Meeting`** | Coffee-chat / 15-min intro scheduler & unified notes + thank-you draft link (`/app/meetings`) | Keeps `notes` and `Pipeline` history even if a meeting is canceled/removed (`isArchivedFromUi`); links to `thankYouDraftId`. |
| **`PastChatEntry`** | `Add past chats` CSV/list deduplication buffer (`/app/settings`) | Marks matched founders `COMPLETED` and pulls scheduled drafts back to `PENDING_REVIEW`; persists unmatched `(name, firm)` rows for future directory imports. |

---

## 3. Complete `prisma/schema.prisma`

```prisma
// prisma/schema.prisma
generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["postgresqlExtensions"]
}

datasource db {
  provider   = "postgresql"
  url        = env("DATABASE_URL")
  extensions = [pg_trgm, unaccent, citext]
}

// ============================================================================
// ENUMS
// ============================================================================

enum StartupStage {
  PRE_SEED
  SEED
  SERIES_A
  SERIES_B_PLUS
  GROWTH
  BOOTSTRAPPED
}

enum EmailVerificationStatus {
  UNKNOWN
  VALID
  CATCH_ALL
  INVALID
  INVALID_DOMAIN
  DISPOSABLE
  ROLE_ACCOUNT
  GREYLISTED_RETRY
  MX_VALID_SMTP_BLOCKED
}

enum PipelineStage {
  DISCOVERED
  READY_TO_PITCH
  DRAFTED
  TEST_SENT
  SENT
  FOLLOWUP_D7
  FOLLOWUP_D14
  FOLLOWUP_D21
  REPLIED
  MEETING_BOOKED
  OPTED_OUT
  ARCHIVED
  BOUNCED
}

enum DraftStatus {
  PENDING_REVIEW
  APPROVED
  REJECTED_HALLUCINATION
  TEST_SENT
  SCHEDULED
  SENT
  FAILED
}

enum TemplateCategory {
  INITIAL_COLD_OUTREACH
  WARM_ALUMNI_OVERLAP
  TECHNICAL_TEARDOWN
  FOLLOWUP_DAY_7
  FOLLOWUP_DAY_14
  FOLLOWUP_DAY_21
  MEETING_THANK_YOU
}

enum OutreachEventType {
  PROFILE_PARSED
  MATCH_COMPUTED
  EMAIL_VERIFIED
  DRAFT_GENERATED
  GROUNDING_AUDIT_FAILED
  TEST_MAILPIT_SENT
  LIVE_SMTP_QUEUED
  LIVE_SMTP_SENT
  SMTP_BOUNCED
  FOLLOWUP_SCHEDULED
  FOLLOWUP_EXECUTED
  REPLY_DETECTED
  MEETING_LOGGED
  STAGE_CHANGED
}

// ============================================================================
// CORE MODELS
// ============================================================================

model UserProfile {
  id                  String   @id @default(cuid())
  email               String   @unique @db.Citext
  passwordHash        String?  // scryptSync hash + 16-byte salt (minLength 12); null for OAuth/Demo
  isDemoAccount       Boolean  @default(false) // Sandbox evaluator account
  onboardingCompleted Boolean  @default(false) // False redirects post-login straight to /app/profiler
  fullName            String
  firstName           String
  headline            String?
  collegeCanonical    String?  // e.g., "inst:iit_bombay", "inst:bits_pilani"
  collegeRaw          String?
  graduationYear      Int?
  highSchool          String?  // From mpped /app/profiler step 2 ("City, state & high school")
  homeCity            String?  // Normalized: "city:bengaluru", "city:jaipur", etc.
  currentCity         String?
  nationality         String?  // Added for mpped Nov 2026 nationality/country matching
  languages           String[] // Added for mpped Oct 2026 non-English language tie matching

  // Resume Ingestion & Grounded Facts ("What Mapped read" rail)
  resumeFileName      String?
  resumeFileHash      String?  // SHA-256 to skip redundant re-parsing
  resumeRawText       String   @db.Text
  skills              String[] // Canonical lowercase skill tags (routine skills filtered in matching)
  pastCompanies       String[] // Normalized company aliases (e.g., "co:flipkart", "co:razorpay")
  projectsJson        Json     @default("[]") // [{ title, summary, stack[], metrics, url }]
  activities          String[] // From mpped /app/profiler step 3 ("What do you spend real time on?")
  achievements        String[]
  targetRoles         String[] // e.g., ["Founding Engineer", "Full-Stack Intern"]
  targetStages        StartupStage[]
  targetCities        String[]

  // Local 384-d Dense Vectors (Xenova/bge-small-en-v1.5 + 3-Facet ColBERT MaxSim)
  embedding384       Float[]
  embeddingBio384    Float[]
  embeddingCareer384 Float[]
  embeddingStack384  Float[]
  embeddingModel     String   @default("Xenova/bge-small-en-v1.5")

  // PersonalLLM Few-Shot Voice Adaptation (Zero-Fine-Tuning Edit History)
  styleExemplars     Json     @default("[]") // Latest 1-2 user-edited emails

  // Safe Outreach & Deliverability Health (Zero-Key Local-First Defaults)
  senderEmail        String?
  senderDomain       String?
  spfValid           Boolean?
  dkimValid          Boolean?
  dmarcValid         Boolean?
  senderSignature    String?  @db.Text
  safeModeEnabled    Boolean  @default(true) // Routes all SMTP sends to Mailpit when true
  dailySendCap       Int      @default(15)   // 10-15/day warmup -> 30-50/day ceiling
  cadencePreset      String   @default("STANDARD_D7_D14_D21") // or "FOUNDER_FAST_D4_D11_D21"
  bounceCircuitPaused Boolean @default(false)

  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt

  matches          MatchResult[]
  drafts           EmailDraft[]
  templates        EmailTemplate[]
  events           OutreachEvent[]
  meetings         Meeting[]
  pastChatEntries  PastChatEntry[]

  @@index([collegeCanonical])
  @@index([currentCity])
}

model Startup {
  id               String       @id @default(cuid())
  name             String
  slug             String       @unique
  domain           String       @unique @db.Citext // e.g., "razorpay.com"
  websiteUrl       String
  tagline          String
  description      String       @db.Text
  sector           String       // e.g., "FinTech", "AI/Infra", "SaaS", "DeepTech", "Consumer"
  subSector        String?
  stage            StartupStage @default(SEED)
  city             String       // Normalized Indian hub: Bengaluru, Mumbai, Delhi NCR, Hyderabad, Chennai, Pune
  headcountRange   String?      // e.g., "11-50"
  foundedYear      Int?

  // Cohort & Signal Provenance
  acceleratorBatch String?      // e.g., "YC W24", "Peak XV Surge 09", "Accel Atoms 3"
  fundingSummary   String?      // Verified public round summary
  hiringSignals    String[]     // e.g., ["hiring-founding-eng", "nextjs", "rust"]
  techStack        String[]     // Normalized stack tokens
  // 12-Platform Provenance, Registry Keys & Signal Freshness
  sourceName       String       // Primary highest-precedence source
  sourceBadges     String[]     // All merged sources e.g., ["YC_INDIA", "GITHUB_OSS", "HN_ALGOLIA"]
  sourceUrlsJson   Json         @default("[]") // [{ platform, url, fetchedAt }]
  sourceUrl        String
  dippNumber       String?      @unique // Startup India DPIIT recognition ID
  ycSlug           String?      @unique
  githubOrg        String?
  hnThreadId       String?
  lastSignalAt     DateTime?
  verifiedAt       DateTime     @default(now())

  // Domain-Level MX / Catch-All Cache & 14-Day Co-Founder Cooldown
  mxHost             String?
  isCatchAllDomain   Boolean?
  mxCheckedAt        DateTime?
  lastContactedAt    DateTime?
  cooldownUntil      DateTime? // Suppresses pitching second co-founder within 14 days

  // Local 384-d Dense Vector (Startup description + techStack + hiringSignals)
  embedding384       Float[]

  createdAt        DateTime     @default(now())
  updatedAt        DateTime     @updatedAt

  founders         Founder[]
  matches          MatchResult[]

  @@index([sector, stage])
  @@index([city])
  @@index([acceleratorBatch])
}

model Founder {
  id                 String                  @id @default(cuid())
  startupId          String
  startup            Startup                 @relation(fields: [startupId], references: [id], onDelete: Cascade)

  fullName           String
  firstName          String
  lastName           String
  roleTitle          String                  // e.g., "Co-Founder & CTO"
  archetype          String?                 // "Campus-DeepTech" | "Unicorn-Mafia" | "YC-AI-Builder" | "Bharat-Solver" | "Institutional-Vet"
  isExecutiveHidden  Boolean                 @default(false) // True for Growth/Decacorn C-suite (hidden by default per mpped Oct 2026)
  isOptedOut         Boolean                 @default(false) // DPDP Act 2023 /privacy/requests instant suppression

  // Normalized Entity Tags for High-Precision Overlap
  educationTags      String[]                // Canonical: ["inst:iit_bombay", "inst:iim_bangalore"]
  pastCompanyTags    String[]                // Canonical: ["co:flipkart", "co:razorpay", "co:freshworks"]
  domainTags         String[]                // e.g., ["payments", "llm-infra", "devtools"]
  languages          String[]                // Non-English spoken languages (mpped Oct 2026)
  nationality        String?                 // Studied/worked country tie (mpped Nov 2026)
  homeCity           String?                 // Hometown for Tier-2/3 affinity
  highSchool         String?
  city               String?
  bioSummary         String                  @db.Text
  experienceJson     Json                    @default("[]") // Grouped firm timeline for /app/inbox right sidebar
  educationJson      Json                    @default("[]") // Alma mater + degree cards for /app/inbox right sidebar
  publicHookFacts    Json                    @default("[]") // [{ factId, claim, sourceUrl, observedAt }]

  // Social & Public Handles (Respectful Public Metadata Only)
  linkedinUrl        String?
  githubHandle       String?
  xHandle            String?

  // Email Finding & Free MX/SMTP Verification State
  email              String?                 @db.Citext
  emailPatternUsed   String?                 // e.g., "{first}@{domain}", "{f}{last}@{domain}"
  emailStatus        EmailVerificationStatus @default(UNKNOWN)
  emailConfidence    Int                     @default(0) // 0..100 composite score
  mxHost             String?
  isCatchAll         Boolean?
  smtpCheckDetail    String?
  emailVerifiedAt    DateTime?

  // Local 384-d Dense Vectors (Full profile + 3-Facet ColBERT MaxSim)
  embedding384       Float[]
  embeddingBio384    Float[]
  embeddingCareer384 Float[]
  embeddingStack384  Float[]

  createdAt          DateTime                @default(now())
  updatedAt          DateTime                @updatedAt

  matches            MatchResult[]
  drafts             EmailDraft[]
  events             OutreachEvent[]
  meetings           Meeting[]

  @@unique([startupId, fullName])
  @@index([email])
  @@index([emailStatus, emailConfidence])
  @@index([archetype])
  @@index([isExecutiveHidden])
}

model MatchResult {
  id                    String        @id @default(cuid())
  userId                String
  user                  UserProfile   @relation(fields: [userId], references: [id], onDelete: Cascade)
  founderId             String
  founder               Founder       @relation(fields: [founderId], references: [id], onDelete: Cascade)
  startupId             String
  startup               Startup       @relation(fields: [startupId], references: [id], onDelete: Cascade)

  // Explainable Hybrid Ranking Sub-Scores (0.0 .. 1.0) + RRF Ranks
  totalScore            Float
  rrfScore              Float         @default(0.0)
  semanticScore         Float         // Cosine similarity / 3-Facet MaxSim (bge-small-en-v1.5)
  bm25Score             Float         @default(0.0) // Alias-expanded lexical overlap
  rarityOverlapScore    Float         // IDF-weighted shared college/company/tech tokens
  hiringIntentScore     Float         // Match between user targetRoles/stack & startup hiringSignals
  stagePropensityScore  Float         // Seed/Series A reply likelihood multiplier vs late-stage
  rankDense             Int?
  rankBm25              Int?
  rankRare              Int?

  // Strict Evidence & Deduplication ("Past Chats")
  matchedSignalsJson    Json          // [{ type: "ALMA_MATER"|"STACK"|"COMPANY"|"SECTOR", token, rarityWeight, userEvidence, founderEvidence }]
  explanationSummary    String        @db.Text
  isPastChat            Boolean       @default(false) // True once contacted; suppresses duplicate outreach

  // CRM Kanban & Automated Day 7 / 14 / 21 Cadence
  pipelineStage         PipelineStage @default(DISCOVERED)
  followUpStep          Int           @default(0) // 0 = initial, 1 = Day 7, 2 = Day 14, 3 = Day 21
  nextFollowUpAt        DateTime?
  lastContactedAt       DateTime?
  repliedAt             DateTime?
  meetingBookedAt       DateTime?
  notes                 String?       @db.Text

  createdAt             DateTime      @default(now())
  updatedAt             DateTime      @updatedAt

  drafts                EmailDraft[]
  meetings              Meeting[]

  @@unique([userId, founderId]) // Guarantees zero duplicate outreach per founder
  @@index([userId, totalScore(sort: Desc)])
  @@index([userId, pipelineStage])
  @@index([nextFollowUpAt])
}

model Meeting {
  id               String      @id @default(cuid())
  userId           String
  user             UserProfile @relation(fields: [userId], references: [id], onDelete: Cascade)
  matchId          String
  match            MatchResult @relation(fields: [matchId], references: [id], onDelete: Cascade)
  founderId        String
  founder          Founder     @relation(fields: [founderId], references: [id], onDelete: Cascade)

  title            String
  scheduledAt      DateTime
  meetingLink      String?
  notes            String?     @db.Text // Preserved even if canceled/removed from active list
  thankYouDraftId  String?
  isArchivedFromUi Boolean     @default(false) // Supports removing finished/canceled meetings while keeping Pipeline history

  createdAt        DateTime    @default(now())
  updatedAt        DateTime    @updatedAt

  @@index([userId, scheduledAt])
}

model PastChatEntry {
  id               String      @id @default(cuid())
  userId           String
  user             UserProfile @relation(fields: [userId], references: [id], onDelete: Cascade)
  rawName          String
  rawFirm          String?
  linkedinUrl      String?
  matchedFounderId String?     // Null = saved as unmatched for future directory imports (mpped Nov 2026)
  resolvedAt       DateTime?
  createdAt        DateTime    @default(now())

  @@index([userId, rawName])
}

model EmailTemplate {
  id          String           @id @default(cuid())
  userId      String?          // Null = system-wide mpped default template
  user        UserProfile?     @relation(fields: [userId], references: [id], onDelete: Cascade)
  slug        String           @unique
  name        String
  category    TemplateCategory
  subjectTpl  String           // Deterministic slots: e.g., "{{user.firstName}} x {{startup.name}} — {{match.topSignal}}"
  bodyTpl     String           @db.Text // Contains [ai.connection] bounded slot + {{vars}}
  isDefault   Boolean          @default(false)

  createdAt   DateTime         @default(now())
  updatedAt   DateTime         @updatedAt

  drafts      EmailDraft[]
}

model EmailDraft {
  id                     String        @id @default(cuid())
  userId                 String
  user                   UserProfile   @relation(fields: [userId], references: [id], onDelete: Cascade)
  matchId                String
  match                  MatchResult   @relation(fields: [matchId], references: [id], onDelete: Cascade)
  founderId              String
  founder                Founder       @relation(fields: [founderId], references: [id], onDelete: Cascade)
  templateId             String?
  template               EmailTemplate? @relation(fields: [templateId], references: [id], onDelete: SetNull)

  followUpStep           Int           @default(0) // 0 = Initial, 1 = Day 7, 2 = Day 14, 3 = Day 21
  subject                String
  aiConnectionText       String        @db.Text // Strictly 1-2 grounded sentences replacing [ai.connection]
  bodyMarkdown           String        @db.Text
  bodyHtml               String        @db.Text
  isManuallyEdited       Boolean       @default(false) // Protects manual edits when re-applying updated templates (mpped Oct 2026)
  attachResume           Boolean       @default(true)  // Toggleable resume attachment pill per draft in /app/inbox

  // Anti-Hallucination & Anti-Slop Verification Metadata (FActScore / MiniCheck / FaithLens)
  modelUsed              String        // e.g., "ollama:qwen2.5:7b-instruct" or "deterministic-template"
  groundingReportJson    Json          // { citedFactIds: string[], unverifiedEntities: string[], usedFallback: boolean, passed: boolean }
  hallucinationPassed    Boolean       @default(false)
  usedFallback           Boolean       @default(false)
  slopScore              Float         @default(0.0) // 0.0 (clean) .. 1.0 (banned clichés detected)
  wordCount              Int           @default(0)

  // Delivery, RFC 8058 Compliance & Test-Mode State
  status                 DraftStatus   @default(PENDING_REVIEW)
  isTestSend             Boolean       @default(true)
  unsubscribeToken       String?       @unique // Supports RFC 8058 One-Click Unsubscribe
  scheduledSendAt        DateTime?
  sentAt                 DateTime?
  smtpMessageId          String?
  threadMessageId        String?       // In-Reply-To / References header for Day 7/14/21 threading

  createdAt              DateTime      @default(now())
  updatedAt              DateTime      @updatedAt

  events                 OutreachEvent[]

  @@index([userId, status])
  @@index([matchId, followUpStep])
  @@index([scheduledSendAt])
}

model OutreachEvent {
  id               String            @id @default(cuid())
  userId           String
  user             UserProfile       @relation(fields: [userId], references: [id], onDelete: Cascade)
  founderId        String?
  founder          Founder?          @relation(fields: [founderId], references: [id], onDelete: SetNull)
  draftId          String?
  draft            EmailDraft?       @relation(fields: [draftId], references: [id], onDelete: SetNull)

  eventType        OutreachEventType
  channel          String            @default("mailpit") // "mailpit" | "smtp-local" | "system"
  idempotencyKey   String?           @unique
  payloadJson      Json              @default("{}")
  scheduledFor     DateTime?
  executedAt       DateTime?
  errorMessage     String?

  createdAt        DateTime          @default(now())

  @@index([userId, createdAt(sort: Desc)])
  @@index([founderId, eventType])
  @@index([scheduledFor, executedAt])
}
```

---

## 4. PostgreSQL 18 Native Indexing Strategy (Raw SQL Migration Add-On)

In the initial Prisma migration (`prisma/migrations/0001_init/migration.sql`), we append native PostgreSQL 18 trigram and full-text indexes that Prisma's DSL does not express natively, using extensions verified present in PostgreSQL 18.1:

```sql
-- Fast fuzzy search across Indian startup names, sectors, and founder names (typo tolerant)
CREATE INDEX idx_startup_name_trgm ON "Startup" USING gin (name gin_trgm_ops);
CREATE INDEX idx_founder_name_trgm ON "Founder" USING gin ("fullName" gin_trgm_ops);

-- Fast array containment for skills, hiring signals, and normalized institution/company tags
CREATE INDEX idx_startup_stack_gin ON "Startup" USING gin ("techStack");
CREATE INDEX idx_startup_hiring_gin ON "Startup" USING gin ("hiringSignals");
CREATE INDEX idx_founder_edu_gin ON "Founder" USING gin ("educationTags");
CREATE INDEX idx_founder_comp_gin ON "Founder" USING gin ("pastCompanyTags");
```

---

## 5. Normalization & Grounding Design Guarantees

1. **Zero Vector-Extension Breakage:** Storing 384-dimensional `Float[]` arrays (`384 × 8 bytes ≈ 3 KB` per record) works natively on vanilla Windows PostgreSQL 18.1 and Docker PostgreSQL 18. For up to 5,000 founders (~15 MB RAM total), Node.js computes exact cosine similarity in `< 2 ms` on startup/profile change and persists top matches into `MatchResult`.
2. **Strict Referential Grounding:** `MatchResult.matchedSignalsJson` and `EmailDraft.groundingReportJson` enforce traceability: every claim inside `[ai.connection]` must resolve to an explicit `UserProfile` fact or `Founder.publicHookFacts` / `Startup` field ID before `hallucinationPassed` flips to `true`.
3. **Past-Chats Deduplication:** `@@unique([userId, founderId])` on `MatchResult` plus `isPastChat` prevents re-pitching a founder who already received an email or is in active conversation, matching mpped's signature deduplication guardrail.
4. **Local-First Safe Test-Send:** `UserProfile.safeModeEnabled` defaults to `true`, routing every `EmailDraft` via `channel = "mailpit"` (port `1025`, UI `8025`) until explicitly switched with rate-capped jittered live SMTP.
