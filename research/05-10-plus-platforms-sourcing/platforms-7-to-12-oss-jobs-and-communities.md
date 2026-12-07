# Platforms 7 to 12: OSS, Jobs, Hacker News, Registries & Maker Communities

While Platforms 1–6 tell us **who** the startup and founders are, Platforms 7–12 provide the **live engineering stack, real-time hiring intent, and maker proof-of-work** that make cold outreach hyper-relevant and verifiable.

---

## Platform 7: Wellfound (formerly AngelList Talent, `wellfound.com`)

### Overview & Target URLs
- **Public Directory:** `https://wellfound.com/jobs` / `https://wellfound.com/company/{slug}`
- **Robots Policy:** `https://wellfound.com/robots.txt`

### Data Fields Exposed (On Public Pages)
- Startup name, company tagline, funding stage (`Seed`, `Series A`), employee count bracket, India office locations (`Bengaluru`, `Delhi`, `Mumbai`), active job titles (`Founding Engineer`, `Full Stack Intern`), and compensation/equity ranges.

### Legal & ToS Compliance Strategy (Strict Anti-Bypass)
- Wellfound enforces strict `robots.txt` directives and anti-bot protections on dynamic job/applicant/GraphQL routes to prevent automated harvesting.
- **How We Support Wellfound Legally (`$0` & Zero Violations):**
  1. **Never** run headless Playwright/Puppeteer bots to bypass login walls or anti-bot challenges on `wellfound.com`.
  2. **User-Initiated Import (`/app/settings` or `/app/startups/import`):** Candidates logged into Wellfound can paste a public Wellfound company URL or upload their own exported/saved startup shortlist CSV (`company, domain, role, stage, location`).
  3. **Cross-Linked Public Career Pages:** For startups discovered via Platform 1 (`yc-oss/api`) or Platform 10 (`HN`), fetch only the startup's **own first-party `/careers` or `/jobs` page** (where `robots.txt` permits) to extract active engineering roles without touching Wellfound's guarded endpoints.

---

## Platform 8: Product Hunt India & Launches (`producthunt.com`)

### Overview & Target URLs
- **Zero-Key Public Atom/RSS Feeds:**
  - Main daily feed: `https://www.producthunt.com/feed`
  - Category feeds: `https://www.producthunt.com/feed?category=artificial-intelligence`, `?category=developer-tools`, `?category=fintech`, `?category=saas`
- **Free Non-Commercial GraphQL API v2 (Optional):**
  - Endpoint: `https://api.producthunt.com/v2/api/graphql`
  - Auth: Free Developer App OAuth Bearer Token (free for personal/open-source non-commercial use).

### Data Fields Exposed
- **RSS / Atom:** Product `title`, `link`, tagline (`content`), launch timestamp (`published`), `author` / maker name.
- **GraphQL v2 (if token provided):** `posts(order: NEWEST/VOTES)` -> `name`, `tagline`, `website`, `votesCount`, `topics`, `makers { name, headline, twitterUsername, websiteUrl }`.

### Legal Extraction of Indian Launches & Makers
1. **Zero-Key Mode (Default):** Poll `https://www.producthunt.com/feed` + category feeds (`artificial-intelligence`, `developer-tools`) daily via standard XML parser.
2. **India Cross-Match:** Join launched `website` domains and `maker` names against our canonical `Startup` index (YC India, Antler, Surge, Peerlist, GitHub India) + check `makers` metadata or landing page `/about` for India hubs (`Bengaluru`, `Pune`, `Mumbai`, `NCR`, `Chennai`, `Hyderabad`).
3. **Outreach Signal:** Adds `"Launched on Product Hunt (<date>)"` to `Startup.hiringSignals`—founders who launched within the last 30–60 days are actively seeking early adopters, feedback, and builders.

---

## Platform 9: GitHub India OSS Organizations & Trending Builders (`api.github.com`)

### Overview & Target Endpoints
- **Free Official GitHub REST API v3:**
  - Search Indian founders/CTOs: `GET https://api.github.com/search/users?q=location:India+(CTO+OR+founder+OR+%22co-founder%22)+followers:>50`
  - Search by city + language: `GET https://api.github.com/search/users?q=location:Bengaluru+language:TypeScript+followers:>30`
  - Search Indian OSS startups/repos: `GET https://api.github.com/search/repositories?q=(topic:made-in-india+OR+topic:startupindia+OR+India)+stars:>50&sort=updated`
  - Org / Repo enrichment (for any startup with `github_url` from YC/HN/Peerlist): `GET https://api.github.com/orgs/{org}/repos?sort=pushed&per_page=10`
- **Rate Limits:** `60 req/hr` unauthenticated (`$0`); `5,000 req/hr` (`30 req/min` on `/search/*`) with a free personal GitHub PAT (`GITHUB_TOKEN`, optional).

### Data Fields Exposed (100% Public & DPDP Sec 3(c)(ii) Compliant)
- **User / Founder Profile (`/users/{login}`):** `name`, `company`, `blog` (startup website), `location`, `email` (only if the founder explicitly published it on their public GitHub profile!), `bio`, `twitter_username`, `public_repos`, `followers`.
- **Org / Repo Stack (`/orgs/{org}/repos`):** `language` (e.g., `Rust`, `Go`, `TypeScript`, `Python`, `Haskell`), `topics[]` (`llm`, `webrtc`, `clickhouse`, `kubernetes`, `risc-v`), `stargazers_count`, `pushed_at` (live engineering velocity!), `open_issues_count` (opportunities for candidate OSS PRs before emailing!).

### Legal Ingestion Snippet (Tech Stack & Founder Contact Signals)
```ts
// scripts/ingest/github-india-oss.ts — Official GitHub REST API (zero key or optional free PAT)
export async function enrichStartupFromGithub(orgOrUser: string, token?: string) {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "MappedOpenIndia/1.0",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const reposRes = await fetch(
    `https://api.github.com/orgs/${encodeURIComponent(orgOrUser)}/repos?sort=pushed&per_page=10`,
    { headers }
  );
  if (!reposRes.ok) return null;
  const repos = (await reposRes.json()) as Array<{
    name: string;
    language: string | null;
    topics?: string[];
    stargazers_count: number;
    pushed_at: string;
  }>;

  const languages = [...new Set(repos.map((r) => r.language).filter(Boolean))] as string[];
  const topics = [...new Set(repos.flatMap((r) => r.topics ?? []))];
  const latestPush = repos[0]?.pushed_at ?? null;

  return {
    techStack: [...languages, ...topics].map((t) => t.toLowerCase()),
    topRepo: repos[0]?.name ?? null,
    totalRecentStars: repos.reduce((s, r) => s + r.stargazers_count, 0),
    activeLast30Days: latestPush ? Date.now() - Date.parse(latestPush) < 30 * 86400_000 : false,
  };
}
```
- **Why Highest Reply Signal:** Lets the candidate's `[ai.connection]` reference a real non-routine technical stack (`Rust + ClickHouse` at SigNoz, `WebRTC + ASR` at Bolna AI, `TypeScript/Java` at Appsmith) or even cite an actual GitHub issue/PR they read.

---

## Platform 10: Hacker News via Algolia HN API (`hn.algolia.com/api/v1`)

### Overview & Exact Zero-Key Endpoints
The **Algolia Hacker News Search API** is 100% free, requires **no API key or OAuth**, and returns clean JSON:
1. **Find Latest Monthly "Who is Hiring?" Thread:**
   `GET https://hn.algolia.com/api/v1/search_by_date?tags=story&query=Ask%20HN%20Who%20is%20hiring`
2. **Fetch Individual Job Comments in That Thread:**
   `GET https://hn.algolia.com/api/v1/search?tags=comment,story_<THREAD_OBJECT_ID>&hitsPerPage=100&page=0`
3. **Find "Launch HN" Indian/Diaspora Startups:**
   `GET https://hn.algolia.com/api/v1/search_by_date?tags=story&query=%22Launch%20HN%22&hitsPerPage=50`
   (Filtered locally for India hubs/mentions: `India|Bengaluru|Bangalore|Mumbai|Delhi|Gurugram|Hyderabad|Chennai|Pune|IIT|BITS`).
4. **Full Thread + Nested Comments:**
   `GET https://hn.algolia.com/api/v1/items/<OBJECT_ID>`

### Extracting Founder, Stack & Hiring Signals
- **"Who is Hiring?" Comment Header Parsing:** Most HN hiring comments follow the standard pipe-delimited header on line 1:
  `Company Name | Role (e.g. Founding Engineer) | Location (Bengaluru / Remote India) | Tech Stack (TypeScript, Rust, Postgres)`
  Regex/split parsing on `|` extracts `companyName`, `roles[]`, `location`, `remoteIndiaFlag`, and `techStack[]`, plus any founder `mailto:` or careers URL explicitly posted in the comment body.
- **"Launch HN" Extraction:** Extracts `title` (e.g., `Launch HN: Swipe (YC S21)`, `Launch HN: Inri (YC W23)`, `Launch HN: Almanac (YC S26)`), `url` (startup domain), `author` (founder's HN username), `story_text` (problem + architecture + founder alma mater/background).

```ts
// scripts/ingest/hn-algolia.ts — 100% free, zero-key public JSON API
const HN_BASE = "https://hn.algolia.com/api/v1";
const INDIA_OR_REMOTE_RE = /\b(india|bengaluru|bangalore|mumbai|delhi|gurugram|hyderabad|chennai|pune|remote)\b/i;

export async function fetchLatestHnHiringIndia() {
  const storyRes = await fetch(`${HN_BASE}/search_by_date?tags=story&query=Ask%20HN%20Who%20is%20hiring&hitsPerPage=3`);
  const storyJson = await storyRes.json();
  const latestThread = storyJson.hits?.find((h: any) => /^Ask HN: Who is hiring\?/i.test(h.title));
  if (!latestThread) return [];

  const commentsRes = await fetch(
    `${HN_BASE}/search?tags=comment,story_${latestThread.objectID}&hitsPerPage=200&page=0`
  );
  const commentsJson = await commentsRes.json();

  return (commentsJson.hits ?? [])
    .filter((c: any) => INDIA_OR_REMOTE_RE.test(c.comment_text ?? ""))
    .map((c: any) => {
      const clean = String(c.comment_text ?? "").replace(/<[^>]+>/g, "\n");
      const firstLine = clean.split("\n")[0] ?? "";
      const parts = firstLine.split("|").map((s) => s.trim());
      return {
        sourcePlatform: "HN_WHO_IS_HIRING",
        hnItemId: c.objectID,
        sourceUrl: `https://news.ycombinator.com/item?id=${c.objectID}`,
        hnAuthor: c.author,
        companyHeader: parts[0] ?? "",
        locationOrRoleHints: parts.slice(1),
        rawText: clean.slice(0, 1200),
        postedAt: c.created_at,
      };
    });
}
```

---

## Platform 11: Startup India (DPIIT Public Registry) & Tracxn Public Pages

### 11A. Startup India / DPIIT Public Registry (`startupindia.gov.in` & Open Data CSVs)
- **Official Portal:** `https://www.startupindia.gov.in` (Bharat Startup Ecosystem Registry & DIPP certificate verification). Note: `startupindia.gov.in` does not expose an open bulk download REST API for all entities.
- **Zero-Cost Bulk Ingestion Path:** Use official **Open Government Data (`data.gov.in`)** and clean open-data mirrors (e.g., **Dataful** *"Startups Recognized by the DPIIT"* / Kaggle OGD mirrors in CSV/Parquet/XLSX).
- **Fields Exposed:** `entityName`, `dippNumber`, `cinOrLlpin`, `incorporationDate`, `state`, `city`, `industry`, `sector`, `deepTechFlag`, `recognitionYear`.
- **Use in Replica:** Authoritative **entity verification & Tier-2/3 city normalization** (confirming incorporation city like Jaipur, Kochi, Pune, Ahmedabad and DeepTech status), without hammering government portals.

### 11B. Tracxn Public Company Summaries (`tracxn.com`)
- **Public Surfaces:** Tracxn maintains SEO-indexed public company summary pages (company overview, HQ city, founded year, funding stage summary, key people names).
- **Strict Compliance Boundary:** Deep cap tables, analyst notes, and contact exports on Tracxn are paywalled. **Never** bypass Tracxn auth walls or run aggressive crawlers. Use Tracxn only as a manual/user-verified reference link (`sourceUrl`) or single-lookup verification when `robots.txt` permits.

---

## Platform 12: Peerlist (`peerlist.io`) & Indian Startup Job Boards (`cutshort.io`, `instahyre.com`)

### 12A. Peerlist (`peerlist.io` & `peerlist.io/launch`)
- **Why Critical for Indian Startups:** Co-founded in Pune by **Akash Bhadange** and **Yogini Bende**, Peerlist is the highest-signal "proof-of-work" network for Indian indie hackers, Seed founders, and engineering leaders.
- **Public Surfaces:**
  - `https://peerlist.io/launch` (Peerlist Launchpad — weekly Monday launches of SaaS, AI, DevTools, and "Make for India" products).
  - `https://peerlist.io/{username}` (Public profiles displaying verified work history, side projects, tech stack tags, and linked GitHub / Substack / personal websites).
- **API Status & Legal Ingestion:** Peerlist **does not offer a public REST/GraphQL API**. Respect `peerlist.io/robots.txt`; support **1-click Launchpad/Profile URL import** (or user-curated `data/cohorts/peerlist-india.json` of weekly India launches) and immediately resolve the maker's linked `github.com/{handle}` via **Platform 9 (GitHub REST API)** to extract live repositories and stack!

### 12B. Cutshort (`cutshort.io`) & Instahyre (`instahyre.com`) *(Note: Toplyne Excluded)*
- **Status Verification:** **`toplyne.io` has officially shut down** (founders wound down operations and returned investor capital); do **not** include Toplyne as a live data source.
- **Cutshort (`cutshort.io`) & Instahyre (`instahyre.com`):** Active Indian startup recruitment platforms heavily used across Bengaluru, Delhi NCR, Pune, and Hyderabad.
- **Compliance & Ingestion:** Cutshort governs bots explicitly via `robots.txt` and `llms.txt`. Do **not** scrape candidate profiles or bypass login walls. Instead:
  1. Allow users to paste/import public startup job-board links or CSVs of startups actively hiring for their target role.
  2. Tag matched startups in our database with `hiringSignals: ["Active Hiring (Cutshort/Instahyre)"]` and prefer fetching role details from the startup's own `domain/careers` page.
