# Research Package 05: 12-Platform Indian Startup Sourcing & Login-to-Resume Dynamic Matching

**Owner:** Researcher 5 (`res-10-platforms`)  
**Scope:** Expand our open-source `mpped.com` replica for **Indian Startups & Founders** from the initial 66-startup curated cohort (`research/04-mpped-rea-and-india-data/`) into a multi-platform, continuously refreshable **12-platform sourcing engine** paired with the full **Login -> Resume Upload -> Live Extraction -> Multi-Platform Pool Ranking** architecture.  
**Constraints:** Zero paid API keys (`₹0 / $0`), strict `robots.txt` & Terms of Service compliance, zero auth-wall scraping, and full alignment with India's **DPDP Act 2023 (Section 3(c)(ii))** for publicly available founder/startup data.

---

## Files in This Folder

| File | Purpose | Key Contents |
| :--- | :--- | :--- |
| [README.md](file:///C:/Task_Intern/mapped/research/05-10-plus-platforms-sourcing/README.md) | 12-platform matrix, legal rules & deduplication | Master comparison table (URLs, fields, free APIs/feeds, ToS safety, Seed/Series A reply signal), canonical domain/entity deduplication, source precedence |
| [platforms-1-to-6-accelerators-and-media.md](file:///C:/Task_Intern/mapped/research/05-10-plus-platforms-sourcing/platforms-1-to-6-accelerators-and-media.md) | Accelerators & Indian Startup Media (Platforms 1–6) | **YC India (`yc-oss/api`)**, **Peak XV Surge**, **Accel Atoms**, **Antler India**, **YourStory Tech30**, **Inc42 30 Startups to Watch** — exact URLs, JSON/RSS schemas, ingest code |
| [platforms-7-to-12-oss-jobs-and-communities.md](file:///C:/Task_Intern/mapped/research/05-10-plus-platforms-sourcing/platforms-7-to-12-oss-jobs-and-communities.md) | OSS, Jobs, Registries & Maker Communities (Platforms 7–12) | **Wellfound**, **Product Hunt**, **GitHub India OSS**, **Hacker News (Algolia API)**, **Startup India/DPIIT + Tracxn**, **Peerlist + Cutshort/Instahyre** — legal extraction of founder + stack + hiring signals |
| [login-to-resume-dynamic-matching.md](file:///C:/Task_Intern/mapped/research/05-10-plus-platforms-sourcing/login-to-resume-dynamic-matching.md) | End-to-End Login -> Resume -> Match Blueprint | Auth.js v5 (`next-auth@5`) + 1-click Demo Evaluator bypass, 3-step `/app/profiler` PDF extraction, IDF rarity + RRF ranking across all 12 platforms, Mermaid sequence & worked example |

---

## 1. Master 12-Platform Comparison Matrix

| # | Platform | Primary URL / Public Endpoint | Core Data Fields Exposed | Free Ingestion Method (Zero Paid Keys) | ToS & `robots.txt` Safety | Seed / Series A Reply Signal |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Y Combinator Directory (`yc-oss/api`)** | `https://www.ycombinator.com/companies?regions=India`<br>`https://yc-oss.github.io/api/companies/all.json` | `name`, `website`, `batch`, `regions`, `locations`, `team_size`, `is_hiring`, `tags`, `industries`, `one_liner`, `long_description`, `github_url`, `founders[]` | **Free Public JSON API** (`yc-oss/api` daily Algolia mirror + `changes/latest.json`), filtered client-side for `India` | **High (Safe):** Community OSS mirror of public YC directory; no auth bypass | **Very High (9/10):** Verified `is_hiring` flag, small teams (`2–25`), founders read cold emails directly |
| **2** | **Peak XV Surge** | `https://surge.peakxv.com/companies`<br>*(legacy `surgeahead.com` redirects here)* | Company name, Surge Cohort (`01–12+`), sector, founder names, short bios, India/SEA HQ | Curated portfolio JSON snapshot + respectful HTML metadata check (`<= 1 req/s`, `robots.txt` check) | **High (Safe):** Public portfolio showcase; no login wall | **Very High (9/10):** Early-stage ($500k–$5M seed) with high founder responsiveness |
| **3** | **Accel Atoms** | `https://atoms.accel.com` | Startup name, thematic cohort (`Bharat`, `AI`, `Atoms X`), founder names, sector, description | Public cohort announcements & directory pages -> normalized JSON seed import | **High (Safe):** Public pre-seed showcase; no scraping behind auth | **Very High (9/10):** Pre-seed 0-to-1 builders actively recruiting founding engineers/interns |
| **4** | **Antler India** | `https://www.antler.co/india`<br>`https://www.antler.co/portfolio` | Startup name, location (`Bengaluru`/`NCR`/`Mumbai`/`Jaipur`), sector, founders, residency cohort | Public portfolio directory + curated JSON sync (`<= 1 req/s`, honest UA) | **High (Safe):** Public portfolio directory; no login wall | **Very High (9/10):** Day-Zero / Pre-Seed founders actively looking for first 5 hires |
| **5** | **YourStory / Tech30** | `https://yourstory.com/feed` (RSS)<br>`https://yourstory.com` (Tech30 cohorts) | Article title, publish date, startup name, founders, deep-tech/sector summary, funding/launch context | **Public RSS XML feed** + annual Tech30 cohort list import | **High (Safe):** Official RSS feed; never bypass paywalled content | **High (8/10):** Strong for DeepTech, hardware, space, and AI startups unveiled at TechSparks |
| **6** | **Inc42 (30 Startups to Watch)** | `https://inc42.com/feed/` (RSS)<br>`https://inc42.com/tag/30-startups-to-watch/` | Monthly cohort editions, startup name, founders, city, sector, early traction/sub-$2M round | **Public RSS XML feed** + local entity extraction (`Ollama` / regex) with `sourceUrl` citation | **High (Safe):** Official RSS feed; no automated crawling of member-only Inc42+ DataLabs | **High (8/10):** Rolling monthly discovery of newly funded Seed startups |
| **7** | **Wellfound (AngelList)** | `https://wellfound.com`<br>`https://wellfound.com/robots.txt` | Startup summary, open roles, team size, funding stage, location, compensation range | **Strict No-Bot Policy:** User-initiated CSV/bookmark import or public sitemap metadata only; **never** bypass login walls or anti-bot gates | **Restricted (Caution):** Strict `robots.txt` & anti-bot protections on job/candidate routes | **High (8/10):** Direct hiring intent when sourced via user import or cross-linked YC/GitHub career pages |
| **8** | **Product Hunt (India & AI)** | `https://www.producthunt.com/feed` (RSS)<br>`https://api.producthunt.com/v2/api/graphql` | Product name, tagline, launch URL, topics/categories, maker names, launch timestamp, ranking | **Zero-key Atom/RSS feeds** (`/feed`, `?category=artificial-intelligence`) + optional free non-commercial GraphQL v2 (OAuth bearer token) | **High (Safe):** Official RSS feeds & documented GraphQL API | **High (8/10):** Founders launching on PH actively monitor inbox/DMs during launch week |
| **9** | **GitHub India OSS Orgs & Builders** | `https://api.github.com/search/users`<br>`https://api.github.com/search/repositories` | Org/user login, bio, location (`India`/`Bengaluru`), blog/company URL, public email (if opted-in), repo languages, topics, stars, recent commit date | **Official Free GitHub REST API** (`60 req/hr` unauth, `5,000 req/hr` w/ free personal PAT) | **High (Safe):** Official API; respects DPDP Sec 3(c)(ii) (only user-published profile fields) | **Very High (9.5/10):** Technical CTO/founders respond strongly to specific repo/PR/stack references |
| **10** | **Hacker News (Algolia HN API)** | `https://hn.algolia.com/api/v1/search_by_date`<br>`https://hn.algolia.com/api/v1/search` | Story/comment text, `author` (HN username), `objectID`, `created_at`, `"Launch HN"` startups, `"Ask HN: Who is hiring?"` pipe-delimited roles/stacks | **100% Free, Zero-Key Public JSON API** (`hn.algolia.com/api/v1`) | **High (Safe):** Official public search API; zero auth required | **Very High (9.5/10):** Direct founder/CTO hiring posts with explicit tech stack & contact instructions |
| **11** | **Startup India (DPIIT) & Tracxn Public** | `https://www.startupindia.gov.in`<br>OGD / Dataful DPIIT CSV mirrors<br>`https://tracxn.com` (public pages) | Entity name, DIPP recognition ID, CIN/LLPIN, state, city, industry, sector, incorporation date, DeepTech flag | **Open Gov Data / Dataful CSV & Parquet downloads** for DPIIT; low-rate metadata verification on public summary pages (no auth bypass) | **High for OGD/Dataful; Caution on Tracxn:** Never scrape behind Tracxn subscription walls | **Medium-High (7/10):** Authoritative legal entity verification & Tier-2/DeepTech discovery |
| **12** | **Peerlist (+ Cutshort / Instahyre)** | `https://peerlist.io/launch`<br>`https://peerlist.io/{username}`<br>`https://cutshort.io`, `https://www.instahyre.com` | Maker name, Peerlist Launchpad projects, verified work history, GitHub/Substack links, tech stacks, Indian hub hiring roles | **No public Peerlist API:** User-assisted URL/CSV import & respectful `robots.txt`-checked public Launchpad metadata; note **`toplyne.io` has shut down** (excluded) | **Moderate (Respect `robots.txt`):** Respect Peerlist/Cutshort `robots.txt` & `llms.txt`; never harvest candidate PII | **High (8.5/10):** Peerlist is heavily populated by Pune/Bengaluru/NCR indie founders & Seed CTOs |

---

## 2. Legal, ToS & DPDP Act 2023 Guardrails Across All 12 Platforms

1. **Zero Auth-Wall / Anti-Bot Bypass:** Never automate headless browsers against login walls, CAPTCHAs, Cloudflare Turnstile, or anti-bot protections (explicitly applies to Wellfound authenticated routes, Tracxn paid profiles, and Cutshort/Instahyre candidate portals). Where a platform restricts scraping (`Wellfound`, `Peerlist`, `Tracxn`), we either use **user-initiated CSV/URL import** or cross-reference **open-API mirrors** (`yc-oss/api`, `hn.algolia.com`, `api.github.com`, `producthunt.com/feed`, `yourstory.com/feed`, `inc42.com/feed/`, `dataful.in` / `data.gov.in` DPIIT CSVs).
2. **`robots.txt` Enforcement & Rate Limiting:** Every HTTP ingestion worker runs a mandatory `robots-parser` check against `https://<host>/robots.txt`, identifies itself with an honest `User-Agent` (e.g., `MappedOpenIndiaBot/1.0 (+local-research)`), caches responses on disk, and enforces `>= 1,000 ms` delay per host (`<= 1 req/sec`).
3. **DPDP Act 2023 Section 3(c)(ii) Compliance:** Only store personal data *voluntarily made publicly available* by founders/builders (e.g., YC/Surge/Antler founder bios, public GitHub profile `blog`/`company`/`email`, public HN "Who is Hiring" / "Launch HN" posts, Peerlist Launchpad maker cards). Never purchase third-party data broker dumps. Every `/privacy/requests` opt-out immediately suppresses the founder and domain in PostgreSQL (`EmailBlocklist` + `Founder.isOptedOut`).

---

## 3. Cross-Platform Deduplication & Entity Resolution Strategy

Ingesting across 12 overlapping platforms creates duplicate entries (e.g., **Bolna AI** appears in YC India, Launch HN/Product Hunt, GitHub OSS, and Inc42; **Composio** appears in GitHub OSS, YC/VC news, and HN). Our PostgreSQL 18.1 + Prisma pipeline resolves duplicates deterministically at ingest time:

### 3.1 Four-Stage Canonical Entity Resolution
1. **Primary Key — Normalized Root Domain (`Startup.domain` `citext` unique):**
   - Strip scheme, `www.`, `app.`, `hq.`, `careers.`, `jobs.`, trailing slashes, and query strings (`https://www.bolna.ai/careers` -> `bolna.ai`).
   - Treat shared hosting domains (`github.com`, `notion.site`, `linkedin.com`, `vercel.app`, `substack.com`, `peerlist.io`) as **non-canonical**, falling back to Stage 2/3 before merging.
2. **Secondary Key — Fuzzy Name + Normalized HQ City (`pg_trgm`):**
   - Normalize legal suffixes (`Pvt Ltd`, `Private Limited`, `Technologies`, `Labs`, `India`, `Inc`) via `unaccent(lower(name))`.
   - If `similarity(normName_A, normName_B) >= 0.85` AND normalized city matches (`Bangalore`/`BLR` -> `Bengaluru`), merge into the existing `Startup` row rather than creating a duplicate.
3. **Tertiary Key — Official Registry / External IDs:**
   - Match on DPIIT `dippNumber` / MCA `cin`, `ycSlug`, `githubOrg`, or `hnThreadId`.
4. **Founder Deduplication (`Founder` composite matching):**
   - Match within the same `startupId` using normalized `fullName` (`pg_trgm >= 0.88`) OR shared `githubHandle` OR shared `linkedinSlug`.

### 3.2 Source Precedence & Multi-Source Signal Merging
Instead of overwriting higher-trust fields with noisier media snippets, updates follow a **field-level precedence hierarchy**:

| Field Group | Precedence Order (Highest -> Lowest) | Merge Behavior |
| :--- | :--- | :--- |
| **Legal Entity / City / Incorporation** | DPIIT Registry > YC OSS > Surge/Atoms/Antler > Media (`YourStory`/`Inc42`) | Highest-precedence overwrites; lower fills `null` only |
| **Tech Stack (`techStack[]`)** | **GitHub OSS** (`languages`, `topics`) > **HN Who is Hiring** > **Peerlist** > YC/Media | **Union merge** (deduplicated lowercase canonical tokens) |
| **Hiring Signals (`hiringSignals[]`)** | **HN Who is Hiring** (last 30d) > **YC `is_hiring`** > **Wellfound/Cutshort user import** > Media | **Union merge with timestamp** (`lastSignalAt`) |
| **Founder Lineage (`almaMaters[]`, `pastCompanies[]`)** | Accelerator Bios (YC/Surge/Atoms/Antler) > Peerlist/GitHub > Media | **Union merge** + Indian Canonical Dictionary normalization |
| **Source Provenance (`sourceBadges[]`)** | All contributing platforms | Stored as array + `sourceUrlsJson` so `/app/people` can display `YC F25 · GitHub OSS · HN` |

### 3.3 Outreach Safety Guard (14-Day Domain Cooldown)
- Even when a startup is discovered across 4 platforms and has 3 co-founders, `MatchResult` + `Startup.cooldownUntil` guarantees **at most 1 active outreach thread per `Startup.domain` within any 14-day window**, and **Add Past Chats** (`PastChatEntry`) deduplicates by `(founderName, startupName)` or `linkedinUrl` across all 12 sources.
