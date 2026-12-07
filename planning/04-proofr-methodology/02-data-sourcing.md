# 2. Data Sourcing (`02-data-sourcing.md`)

> Deep-dive companion to `METHODOLOGY_MASTER.md` Section 2.

---

## 1. Legal & Ethical Guardrails (DPDP Act 2023 Compliance)

Under **India's Digital Personal Data Protection (DPDP) Act, 2023**, corporate email addresses (`first.last@startup.in`) are personal data without a blanket B2B carve-out, while **Section 3(c)(ii)** explicitly excludes personal data *voluntarily made publicly available by the individual or under legal obligation*.

Accordingly, our sourcing pipeline enforces four non-negotiable rules:
1. **Public Directories Only:** Ingest exclusively from public accelerator cohorts, editorial startup lists, company `/about` & `/careers` pages, and open GitHub datasets. **Zero purchased data-broker lists; zero authenticated LinkedIn scraping.**
2. **Respectful Fetch Discipline:** Any optional refresh script obeys `robots.txt`, sends an honest User-Agent, caches HTTP responses locally, and throttles to `<= 1 req/sec` per host.
3. **Provenance Tracking:** Every `Startup` row stores `sourceUrl` and `verifiedAt` so reviewers and users can trace where every record originated.
4. **Instant Suppression & Erasure:** `/privacy/requests` and `/api/unsubscribe/[token]` allow any founder or domain to opt out or erase their record immediately via `EmailBlocklist`.

---

## 2. 12 Verified Zero-Paid-Key Public Data Sources

| # | Platform | Public URL / Endpoint | Ingestion Method & Safety | Core Signals Extracted |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **Y Combinator India** | `yc-oss.github.io/api/companies/all.json` | Free OSS JSON API (`India` filtered) | `website`, `batch`, `team_size`, `is_hiring`, `tags`, `github_url`, `founders[]` |
| **2** | **Peak XV Surge** | `surge.peakxv.com/companies` | Curated JSON + `robots.txt` check (`<= 1 req/s`) | Cohorts 01–12+, founder bios, India/SEA HQ |
| **3** | **Accel Atoms** | `atoms.accel.com` | Public cohort JSON import | Bharat, AI (Google AIFF), Atoms X (Prosus) pre-seed |
| **4** | **Antler India** | `antler.co/india`, `/portfolio` | Public directory JSON (`<= 1 req/s`) | Day-Zero / Pre-seed founders across Bengaluru, NCR, Mumbai, Jaipur |
| **5** | **YourStory / Tech30** | `yourstory.com/feed` | Official RSS XML (`fast-xml-parser`) + Tech30 list | DeepTech, space, AI & launch summaries |
| **6** | **Inc42 Tracker** | `inc42.com/feed/`, `/tag/30-startups-to-watch/` | Official RSS XML + local extraction (no Inc42+ paywall) | Rolling monthly Seed cohorts & early traction |
| **7** | **Wellfound** | `wellfound.com` | Strict no-bot: user CSV/URL import + `/careers` links | Hiring roles, team size, funding stage |
| **8** | **Product Hunt** | `producthunt.com/feed` | Zero-key Atom/RSS + optional free GraphQL v2 | Launch week traction, maker names, AI categories |
| **9** | **GitHub India OSS** | `api.github.com/search/users`, `/orgs/{org}/repos` | Official REST API (DPDP Sec 3(c)(ii) public fields) | Live `techStack[]`, commit cadence, CTO/founder links |
| **10** | **Hacker News (Algolia)** | `hn.algolia.com/api/v1/search_by_date` | Zero-key JSON API (`Launch HN`, `Who is Hiring`) | Pipe-delimited tech stacks, direct founder contact |
| **11** | **DPIIT & Tracxn Public** | `data.gov.in` / Dataful DPIIT CSVs, `tracxn.com` | Open Gov Data CSV/Parquet + public summary check | `DIPP`, `CIN/LLPIN`, HQ city, DeepTech flag |
| **12** | **Peerlist + Cutshort/Instahyre** | `peerlist.io/launch`, `cutshort.io`, `instahyre.com` | User-assisted URL/CSV import (`robots.txt` respected; `toplyne.io` excluded) | Indie/Seed maker profiles, GitHub links, active hiring |

### Cross-Platform Deduplication & Source Precedence
Overlapping entries across the 12 platforms (e.g., *Bolna AI* on YC, Product Hunt, GitHub, and Inc42) merge deterministically:
1. **Primary Key:** Normalized root domain (`Startup.domain` `citext` unique; excludes `github.com`/`notion.site`/`peerlist.io`).
2. **Secondary Key:** `unaccent(lower(name))` + PostgreSQL `pg_trgm` (`similarity >= 0.85`) + normalized city.
3. **Tertiary Key:** DPIIT `dippNumber`/`cin`, `ycSlug`, `githubOrg`, or `hnThreadId`.
4. **Precedence Hierarchy:** Legal Entity/City (`DPIIT > YC > Surge/Atoms/Antler > Media`), Tech Stack (`GitHub OSS > HN > Peerlist > YC` union), Hiring (`HN > YC is_hiring > Wellfound/Cutshort import`), Lineage (`Accelerators > Peerlist/GitHub > Media`), accumulating all contributing badges in `sourceBadges[]`.

---

## 3. Curated 66-Startup Seed Cohort Distribution (85+ With Reserve)

| Sector | Count | Representative Startups in Seed Dataset |
| :--- | :---: | :--- |
| **AI, Voice & Dev Infra** | 16 | Adalat AI, Rowboat Labs, Bolna AI, Smallest.ai, Navana.AI, Inferless, Dodge AI, K-Dense, Simplismart, Murf.ai, Composio, Portkey, TrueFoundry, Neysa, Sarvam AI, Soket AI |
| **FinTech & Payments** | 16 | Dodo Payments, Covrzy, Kodo, Yenmo, xPay, Paasa, FinBox, Bureau, Karbon Card, FamPay, Plum, Jar, Smallcase, Setu, Juspay, Razorpay |
| **B2B SaaS & DevTools** | 14 | StepChange, SigNoz, Rocketlane, Appsmith, Atomicwork, Scrut Automation, Sprinto, Hasura, Atlan, Leena AI, DevRev, Darwinbox, Clear, Postman |
| **Consumer, D2C & EdTech** | 10 | Gladful, HouseEazy, Elivaas, Supertails, Mokobara, Ultrahuman, Bhanzu, Country Delight, Licious, Zepto |
| **DeepTech, Space & EV** | 10 | Mindgrove Technologies, EtherealX, GalaxEye Space, Praan, Dognosis, CynLr, Detect Technologies, Agnikul Cosmos, Pixxel, Exponent Energy |

*(Reserve verified pool of 19+ additional startups—Skyroot Aerospace, ideaForge, Battery Smart, Yulu, Log9, Cashfree, Jupiter, BrowserStack, LambdaTest, CRED, etc.—brings total capacity to 85+ startups on day 1.)*
