# Platforms 1 to 6: Accelerators, Cohorts & Indian Startup Media

These six platforms form the **Institutional & Editorial Backbone** of our Indian startup index. They deliver verified founder identities, alma mater & past-company lineage, stage classification (`PRE_SEED`, `SEED`, `SERIES_A`), and clean corporate domains with zero paid API keys.

---

## Platform 1: Y Combinator Directory (`ycombinator.com` & `yc-oss/api`)

### Overview & Target URLs
- **Human Directory:** `https://www.ycombinator.com/companies?regions=India`
- **Free Public JSON API (`yc-oss/api` GitHub Pages Mirror):**
  - Metadata & index: `https://yc-oss.github.io/api/meta.json`
  - Complete dataset: `https://yc-oss.github.io/api/companies/all.json`
  - Actively hiring subset: `https://yc-oss.github.io/api/companies/hiring.json`
  - Daily diff changelog: `https://yc-oss.github.io/api/changes/latest.json`
  - Granular subsets: `/batches/{batch}.json`, `/industries/{industry}.json`, `/tags/{tag}.json`
- **Note on Region Endpoints:** `yc-oss/api` does **not** expose `/regions/india.json`. Instead, fetch `companies/all.json` (or `hiring.json`) once per day and filter client-side.

### Exact JSON Fields Exposed
Each object in `companies/all.json` provides:
- Identity & URLs: `id`, `name`, `slug`, `former_names`, `small_logo_url`, `website`, `cb_url`, `github_url`, `twitter_url`, `linkedin_url`
- Geography: `country` (e.g., `"IN"`), `continent`, `regions` (`string[]`, e.g., `["India", "South Asia"]`), `locations` (`string[]`), `all_locations`
- Stage & Operations: `batch` (`"Summer 2024"`, `"Fall 2025"`, etc.), `status` (`"Active"`, `"Acquired"`, `"Inactive"`), `stage` (`"Early"`, `"Late"`), `team_size`, `year_founded`, `launched_at`, `is_hiring` (`boolean`)
- Semantics & People: `one_liner`, `long_description`, `tags[]`, `industries[]`, `founders[]` (`full_name`, bio, social links where present in mirror)

### Legal Ingestion Implementation (TypeScript / Node.js)
```ts
// scripts/ingest/yc-india.ts — Zero API keys, ~1 request/day
const YC_ALL_URL = "https://yc-oss.github.io/api/companies/all.json";
const INDIA_CITIES = /bengaluru|bangalore|mumbai|delhi|gurugram|gurgaon|noida|hyderabad|chennai|pune|jaipur|india/i;

export interface YcCompany {
  id: number;
  name: string;
  slug: string;
  website?: string;
  batch: string;
  status: string;
  stage?: string;
  country?: string;
  regions?: string[];
  locations?: string[];
  all_locations?: string;
  team_size?: number;
  is_hiring?: boolean;
  tags?: string[];
  industries?: string[];
  one_liner?: string;
  long_description?: string;
  github_url?: string;
  linkedin_url?: string;
  founders?: Array<{ full_name?: string; bio?: string; linkedin_url?: string }>;
}

export async function fetchYcIndiaCompanies(): Promise<YcCompany[]> {
  const res = await fetch(YC_ALL_URL, { headers: { "User-Agent": "MappedOpenIndia/1.0" } });
  if (!res.ok) throw new Error(`YC OSS fetch failed: ${res.status}`);
  const all = (await res.json()) as YcCompany[];

  return all.filter((c) => {
    if (c.status !== "Active") return false;
    const inRegions = c.regions?.some((r) => /india/i.test(r)) ?? false;
    const inCountry = c.country === "IN";
    const inLocations =
      INDIA_CITIES.test(c.all_locations ?? "") ||
      (c.locations?.some((l) => INDIA_CITIES.test(l)) ?? false);
    return inRegions || inCountry || inLocations;
  });
}
```
- **Stage Mapping:** `team_size <= 25` or recent batches (`2023–2026`) -> `SEED`; `26–120` -> `SERIES_A`; `> 120` -> `GROWTH`.
- **Signal Quality:** `is_hiring: true` + `github_url` gives immediate technical hiring + OSS stack verification (e.g., **Bolna AI**, **Rowboat Labs**, **Adalat AI**, **SigNoz**, **Kodo**, **FamPay**, **Razorpay**).

---

## Platform 2: Peak XV Surge (`surge.peakxv.com/companies`)

### Overview & Target URLs
- **Official Portfolio Directory:** `https://surge.peakxv.com/companies` *(Note: the legacy `surgeahead.com` domain from the Sequoia India era redirects to Peak XV's ecosystem).*
- **Coverage:** Surge Cohorts `01` through `12+` ($500k–$5M Seed checks across India and Southeast Asia).

### Data Fields Exposed
- Company name, company logo, Surge Cohort number (`Surge 01`..`Surge 12`), sector tags (`SaaS`, `FinTech`, `DeepTech`, `Consumer`, `Developer Tools`), one-line summary, website URL, founder names & background lineage.
- Verified India examples already seeded in our cohort: **Rocketlane**, **Appsmith**, **Atlan**, **DevRev**, **Elivaas**, **Bhanzu**, **Mindgrove Technologies** (Surge 09), **EtherealX** (Surge 09).

### Legal Ingestion Method
- **No official public JSON API.**
- **Compliant Pattern:**
  1. Check `https://surge.peakxv.com/robots.txt` before any automated HTTP fetch.
  2. Maintain a versioned, curated `data/cohorts/peakxv-surge.json` checked into the repository (updated semi-annually when new Surge cohorts are publicly announced via Peak XV press releases).
  3. Cross-enrich Surge startups with **Platform 9 (GitHub)** and **Platform 10 (HN Algolia)** using their canonical domain (`appsmith.com`, `mindgrovetech.in`, `etherealx.space`) to obtain live tech stacks and open engineering roles without repeated scraping of `surge.peakxv.com`.

---

## Platform 3: Accel Atoms (`atoms.accel.com`)

### Overview & Target URLs
- **Official Portal:** `https://atoms.accel.com`
- **Coverage:** Accel India's flagship pre-seed `0-to-1` scaling program for Indian and Indian-origin founders across:
  - **Bharat Cohorts:** Fintech, e-commerce, healthtech, consumer for next-billion users.
  - **AI & Industry 5.0:** Generative AI infra, deep-tech, automation (e.g., *Skoob, Arivihan, Tune AI, Asets*).
  - **Atoms AI (with Google AI Futures Fund):** Agentic & enterprise AI builders (e.g., *Dodge AI, K-Dense*).
  - **Atoms X (with Prosus Ventures):** Long-horizon deep-tech, space, climate, frontier healthcare (e.g., *Praan, Dognosis*).

### Data Fields Exposed
- Startup name, cohort track (`Atoms Bharat`, `Atoms AI`, `Atoms X`), founder names, vertical/sub-vertical, website domain, and thematic thesis summary.

### Legal Ingestion Method
- **No public REST API.**
- **Compliant Pattern:** Public cohort announcement pages on `accel.com` / `atoms.accel.com` are ingested into `data/cohorts/accel-atoms.json` per cohort announcement (semi-annual cadence), mapping every company to `stage: PRE_SEED` and `programBadge: "Accel Atoms"`.
- **Why High-Signal for Candidates:** Pre-seed Atoms teams typically have 2–8 employees; cold emails referencing the specific cohort track (*"saw your Atoms AI x Google AIFF launch"*) plus a matching project achieve exceptional founder reply rates.

---

## Platform 4: Antler India (`antler.co/india`)

### Overview & Target URLs
- **India Hub:** `https://www.antler.co/india`
- **Global Filterable Portfolio:** `https://www.antler.co/portfolio`
- **Coverage:** ~80–115+ active Day-Zero & AI Residency startups backed by Antler's Bengaluru-anchored India fund across AI/SaaS (*Infer.so, Adaptive, HireBound, Inferless, Navana.AI*), FinTech (*Dodo Payments, Covrzy, Blink Money, Resollect*), Consumer (*Gladful, Bizup, Freshcon, ReplyAll*), and Climate/Mobility (*Sustvest, Meine Electric, Inamo, Armory, Milo Drive, HouseEazy, StepChange*).

### Data Fields Exposed
- Startup name, `India` region tag, sector category, short summary, founder names, and primary company URL.

### Legal Ingestion Method
- **Compliant Pattern:** Check `https://www.antler.co/robots.txt`, fetch only public portfolio index pages with `>= 1,500 ms` polite delay or maintain a quarterly curated `data/cohorts/antler-india.json` snapshot enriched via **Platform 9 (GitHub)** and **Platform 12 (Peerlist)**—since many Antler India Day-Zero founders maintain active Peerlist and GitHub profiles.
- **Stage Mapping:** Default `PRE_SEED` or `SEED`; `hqCity` defaults across `Bengaluru`, `Delhi NCR`, `Mumbai`, `Jaipur`.

---

## Platform 5: YourStory & Tech30 (`yourstory.com`)

### Overview & Target URLs
- **Official Public RSS Feed (Zero Key):** `https://yourstory.com/feed`
- **Annual DeepTech Flagship:** YourStory **Tech30** (unveiled annually at *TechSparks*), spotlighting 30 early-stage Indian startups building core IP, space-tech, defense, semiconductors, robotics, drones, climate-tech, and advanced AI.

### Data Fields Exposed
- **From RSS XML (`<item>`):** `title`, `link`, `pubDate`, `dc:creator`, `category[]` (e.g., `Startups`, `Funding`, `DeepTech`, `Tech30`), `description` / `content:encoded` snippet.
- **From Tech30 Cohort Lists:** Startup name, founders, deep-tech domain, city, and core IP summary.

### Legal Ingestion Method (RSS XML -> Local Entity Extraction)
- **Strictly RSS + Public Tech30 Lists:** Subscribe to `https://yourstory.com/feed` via standard Node `fast-xml-parser` (zero browser automation, zero paywall bypass).
- **Filter & Extract:** Keep only `<item>` entries matching `/tech30|raises|seed|pre-seed|launches|deep-tech|ai startup/i` in `title` or `category`. Pass the public RSS summary through local `Ollama qwen2.5:7b-instruct` (or regex fallback) to extract `{ startupName, founders[], city, sector, stageSignal, sourceUrl: item.link }` and store `hiringSignals: ["Recent YourStory Feature / Funding"]` on `Startup`.

---

## Platform 6: Inc42 Startup Tracker & 30 Startups to Watch (`inc42.com`)

### Overview & Target URLs
- **Official Public RSS Feed (Zero Key):** `https://inc42.com/feed/`
- **Series Archive Path:** `https://inc42.com/tag/30-startups-to-watch/`

### Data Fields Exposed
- **Monthly "30 Startups To Watch" Franchise:** Rolling monthly showcase of 30 early-stage Indian startups across AI, FinTech, Consumer/D2C, SaaS, EV, and ClimateTech.
- **RSS Payload:** `title` (e.g., *"30 Startups To Watch: Startups That Caught Our Eye..."* or daily Seed/Pre-Seed funding items), `link`, `pubDate`, `category[]`, `description`.

### Legal Ingestion Method
- **Compliance Boundary:** Use **only** the public RSS feed (`https://inc42.com/feed/`) and public editorial posts. **Never** automate scraping of paid/login-gated Inc42+ DataLabs databases.
- **RSS Ingestion & Provenance Snippet (Shared for Platforms 5 & 6):**
```ts
// scripts/ingest/indian-media-rss.ts — Legal RSS ingestion for YourStory & Inc42
import { XMLParser } from "fast-xml-parser";

const FEEDS = [
  { platform: "YOURSTORY_RSS", url: "https://yourstory.com/feed" },
  { platform: "INC42_RSS", url: "https://inc42.com/feed/" },
] as const;

const SIGNAL_RE = /30 startups to watch|tech30|seed|pre-seed|raises|funding|ai startup|founder/i;

export async function fetchMediaStartupSignals() {
  const parser = new XMLParser({ ignoreAttributes: false });
  const results = [];

  for (const feed of FEEDS) {
    const res = await fetch(feed.url, { headers: { "User-Agent": "MappedOpenIndia/1.0" } });
    if (!res.ok) continue;
    const xml = await res.text();
    const parsed = parser.parse(xml);
    const items = parsed?.rss?.channel?.item ?? [];

    for (const item of Array.isArray(items) ? items : [items]) {
      const title = String(item.title ?? "");
      const desc = String(item.description ?? "").replace(/<[^>]+>/g, " ");
      if (!SIGNAL_RE.test(title) && !SIGNAL_RE.test(desc)) continue;

      results.push({
        sourcePlatform: feed.platform,
        title,
        sourceUrl: String(item.link ?? ""),
        publishedAt: item.pubDate ? new Date(item.pubDate).toISOString() : null,
        summarySnippet: desc.slice(0, 600).trim(),
      });
    }
  }
  return results;
}
```
- **Signal Quality:** Captures newly emerging startups **months before** they appear in static GitHub CSVs, giving candidates an immediate, timely hook for `[ai.connection]` (*"Congrats on being featured in Inc42's 30 Startups to Watch..."* paired with a verified technical/alumni overlap).
