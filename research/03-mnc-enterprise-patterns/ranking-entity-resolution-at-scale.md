# Two-Stage Retrieval, Rarity Ranking & Entity Resolution at Scale

> **Purpose:** Translate enterprise search architectures (LinkedIn **Galene**, Yahoo **Vespa**, **Google/Uber** two-stage retrieval + re-ranking, and **Fellegi-Sunter / Splink** entity resolution) into a fast, deterministic-first hybrid matching engine inside **PostgreSQL 18 + `pg_trgm` + Transformers.js** for Indian Startups & Founders.

---

## 1. Enterprise Reference Architecture: Two-Stage Retrieval & Re-Ranking

Running a cross-encoder or complex LLM over tens of thousands of founder profiles for every student query fails both latency (<100 ms) and cost ($0) budgets. LinkedIn (**Galene** on Lucene, and modern neural/lexical stacks), **Vespa**, **Google**, and **Uber** all solve this using a **two-stage funnel**:

```
  User Profile / Query (Skills, Alma Mater, Past Cos, Target Stage/Role)
         │
         ▼
 ┌───────────────────────────────────────────────────────────────────────┐
 │ STAGE 1: FAST RETRIEVAL / CANDIDATE GENERATION (High Recall, <15 ms)  │
 │  • Hard SQL filters: exclude already-contacted / cooldown domains     │
 │  • Branch A (Lexical): BM25 / Postgres tsvector + pg_trgm aliases     │
 │  • Branch B (Semantic): Dense Bi-Encoder (BGE-small-en-v1.5 384-d)    │
 │  → Output: Top K = 100 candidate founders                             │
 └───────────────────────────────────────────────────────────────────────┘
         │
         ▼
 ┌───────────────────────────────────────────────────────────────────────┐
 │ STAGE 2: PRECISION RE-RANKING (Deep Context & Business Logic, <25 ms) │
 │  • Reciprocal Rank Fusion (RRF, k = 60) across lexical & semantic     │
 │  • Rarity-Weighted IDF Overlap (rare alma mater/stack > generic)      │
 │  • Explicit Graph Signals (shared college, ex-company, city, stage)   │
 │  • Diversity & Co-Founder Deduplication (max 1–2 per startup/batch)   │
 │  → Output: Ranked Top 20–50 Founders + Human-Readable Match Reasons   │
 └───────────────────────────────────────────────────────────────────────┘
```

### Why Two Stages Matter for an Indian Startup Replica
1. **Exact Token Precision (BM25 / Lexical):** If a candidate knows `"ClickHouse"`, `"Rust"`, `"ONDC"`, or `"UPI"`, semantic embeddings alone can drift toward generic `"backend databases"` or `"payments"`. Lexical retrieval guarantees exact-token recall.
2. **Vocabulary Mismatch Recovery (Dense Bi-Encoder):** If a student's resume says `"Built distributed order matching engine in Go"` and a founder's profile says `"Scaling high-throughput fintech infra"`, dense embeddings (`BAAI/bge-small-en-v1.5` via local Transformers.js) bridge the synonym gap without keyword overlap.
3. **Explainability in Stage 2:** Unlike opaque neural black boxes, Stage 2 computes explicit feature contributions (`shared_alma_mater`, `rarity_skill_idf`, `stage_reply_prior`) so the UI can display **transparent match badges** (*"IIT Bombay + Rust + Seed FinTech"*) and feed verified facts directly into the grounded `[ai.connection]` slot.

---

## 2. Hybrid Fusion & Rarity-Weighted Scoring Formulas

### 2.1 Reciprocal Rank Fusion (RRF, $k = 60$)
From Cormack, Clarke & Büttcher (SIGIR 2009), standard across Elasticsearch, OpenSearch, Qdrant, and Vespa-style hybrid pipelines, **RRF** combines heterogeneous rankers without fragile min-max score calibration (since unbounded BM25 scores and `[-1, 1]` cosine similarities have incompatible scales):

$$\text{RRF}(f) = \sum_{r \in \{\text{lex}, \text{vec}, \text{graph}\}} \frac{w_r}{k + \text{rank}_r(f)}, \qquad k = 60$$

- **Why $k = 60$:** Prevents #1 on one list ($1/1 = 1.0$) from completely drowning out a document ranked #2 ($1/2 = 0.5$). With $k = 60$, rank #1 contributes $\frac{1}{61} \approx 0.0164$ and rank #2 contributes $\frac{1}{62} \approx 0.0161$, rewarding candidates that appear consistently across lexical, semantic, and graph signals.
- If a founder is absent from a retriever's Top-100 list, that term contributes $0$.

### 2.2 Rarity-Weighted Overlap (IDF Weighting)
In founder–candidate matching, **common traits carry near-zero signal**: knowing `"Python"`, `"React"`, or `"Bengaluru"` matches 60%+ of Indian tech profiles, whereas sharing `"BITS Goa"`, `"Zero-Knowledge Proofs"`, `"Razorpay"`, or `"eBPF"` is a high-signal warm hook.

For any normalized attribute token $t$ (college, past employer, niche skill, domain vertical) across a corpus of $N$ founders where $\text{df}(t)$ founders possess $t$:

$$\text{IDF}(t) = \ln\left(\frac{N + 1}{\text{df}(t) + 1}\right) + 1$$

The **Rarity-Weighted Match Ratio** between candidate token set $T_u$ and founder token set $T_f$ is:

$$\text{RarityOverlap}(u, f) = \frac{\sum_{t \in T_u \cap T_f} \text{IDF}(t)}{\sum_{t \in T_u} \text{IDF}(t)} \in [0, 1]$$

**Concrete Example ($N = 100$ Indian founders):**
- Shared `"React"` ($\text{df} = 45$): $\text{IDF} = \ln(101/46) + 1 = 1.79$
- Shared `"IIT Bombay"` ($\text{df} = 8$): $\text{IDF} = \ln(101/9) + 1 = 3.42$
- Shared `"ClickHouse"` ($\text{df} = 3$): $\text{IDF} = \ln(101/4) + 1 = 4.23$
- Sharing `"IIT Bombay + ClickHouse"` outweighs sharing `"React + Bengaluru"` by more than **2x**, matching real-world cold outreach reply behavior.

### 2.3 Final Stage-2 Composite Score
$$\text{FinalScore}(u, f) = 0.45 \cdot \widehat{\text{RRF}}_{k=60}(u, f) + 0.35 \cdot \text{RarityOverlap}(u, f) + 0.12 \cdot \text{StageReplyPrior}(f) + 0.08 \cdot \text{FreshnessHiring}(f)$$

Where:
- $\widehat{\text{RRF}}_{k=60}$ is normalized to $[0, 1]$ by dividing by $\sum_r \frac{w_r}{61}$.
- $\text{StageReplyPrior}(f)$ models empirical responsiveness: **Pre-Seed / Seed (1.0)** > **Series A (0.85)** > **Series B (0.60)** > **Growth/Decacorn (0.35)** (early-stage founders read their own inbox).
- $\text{FreshnessHiring}(f)$ rewards active hiring signals, recent funding (<12 months), or recent GitHub/blog activity.

---

## 3. Enterprise Entity Resolution & Normalization Pipeline

At Uber, Google, and LinkedIn, multi-source ingestion (YC directory + Inc42 + GitHub + user CSVs) creates duplicate or misspelled entities. Without canonicalization, `"IITB"`, `"IIT Bombay"`, and `"Indian Institute of Technology, Bombay"` never match!

Enterprise pipelines follow **5 deterministic-to-probabilistic stages** (exemplified by **Fellegi-Sunter** and **Splink**):

1. **Normalization (Preprocessing):** Lowercase, strip punctuation/diacritics, remove legal suffixes (`Pvt Ltd`, `Private Limited`, `Technologies`, `Software`, `Inc.`, `Labs`), canonicalize domains (`https://www.zeptonow.com/` → `zeptonow.com`), and apply domain-specific alias maps.
2. **Blocking (Avoiding $O(N^2)$ Comparisons):** Only compare records sharing a cheap blocking key—e.g., exact root `company_domain`, exact `linkedin_slug`, or `(city_canonical, first_3_chars_of_name)`. This turns $10{,}000^2 = 10^8$ comparisons into $<5{,}000$.
3. **Field Comparison:**
   - **PostgreSQL `pg_trgm`:** Break strings into 3-character trigrams using GIN/GiST indexes (`similarity(a, b) > 0.45` or `<->` distance) for sub-10 ms fuzzy matching inside SQL.
   - **Jaro-Winkler Similarity:** Ideal for short Indian person names and typos (weights matching prefixes higher, e.g., `Karthik` vs `Karthick`).
4. **Probabilistic Scoring (Fellegi-Sunter / Splink Logic):**
   Each field comparison contributes a log-likelihood weight $\log_2(m / u)$ where $m = P(\text{agree} \mid \text{same entity})$ and $u = P(\text{agree by chance} \mid \text{different entities})$.
   - Matching on `company_domain` has tiny $u$ ($\approx 0.001$) → huge positive weight.
   - Matching only on `city = bengaluru` has large $u$ ($\approx 0.35$) → near-zero weight.
5. **Clustering & Canonical Merge:** Connected components over pairs above threshold $\tau$ collapse duplicates into one canonical `Startup` / `Founder` record, preserving provenance links to all source URLs.

---

## 4. Indian Startup Ecosystem Normalization Dictionary (Blueprint)

This canonical mapping layer should run at **both** resume/profile ingestion time and startup dataset ingestion time:

### 4.1 Indian Institutions (`institution_canonical`)
| Canonical ID | Observed Raw Aliases & Variants |
| :--- | :--- |
| `iit_bombay` | `IITB`, `IIT-B`, `IIT Bombay`, `Indian Institute of Technology Bombay`, `IIT Mumbai` |
| `iit_delhi` | `IITD`, `IIT-D`, `IIT Delhi`, `Indian Institute of Technology Delhi` |
| `iit_madras` | `IITM`, `IIT-M`, `IIT Madras`, `Indian Institute of Technology Madras`, `IIT Chennai` |
| `iit_kanpur` | `IITK`, `IIT-K`, `IIT Kanpur`, `Indian Institute of Technology Kanpur` |
| `iit_kharagpur` | `IITKGP`, `IIT-KGP`, `IIT Kharagpur`, `Indian Institute of Technology Kharagpur` |
| `iit_roorkee` | `IITR`, `IIT-R`, `IIT Roorkee`, `University of Roorkee` |
| `iit_guwahati` | `IITG`, `IIT-G`, `IIT Guwahati` |
| `iit_hyderabad` | `IITH`, `IIT-H`, `IIT Hyderabad` |
| `bits_pilani` | `BITS`, `BITS Pilani`, `Birla Institute of Technology and Science, Pilani` *(optionally distinguish `bits_goa`, `bits_hyderabad`, or map parent `bits_pilani` as a hierarchy tag!)* |
| `nit_trichy` | `NITT`, `NIT Trichy`, `NIT Tiruchirappalli`, `REC Trichy` |
| `nit_surathkal` | `NITK`, `NIT Surathkal`, `NIT Karnataka` |
| `nit_warangal` | `NITW`, `NIT Warangal` |
| `iiit_hyderabad` | `IIITH`, `IIIT-H`, `IIIT Hyderabad`, `International Institute of Information Technology Hyderabad` |
| `iim_ahmedabad` | `IIMA`, `IIM-A`, `IIM Ahmedabad` |
| `iim_bangalore` | `IIMB`, `IIM-B`, `IIM Bangalore`, `IIM Bengaluru` |
| `iim_calcutta` | `IIMC`, `IIM-C`, `IIM Calcutta`, `IIM Kolkata` |
| `isb_hyderabad` | `ISB`, `Indian School of Business` |
| `dtu_delhi` | `DTU`, `Delhi Technological University`, `DCE`, `Delhi College of Engineering` |
| `nsut_delhi` | `NSUT`, `NSIT`, `Netaji Subhas University of Technology` |
| `srcc_du` | `SRCC`, `Shri Ram College of Commerce` |

> **Pro Tip (Hierarchical Tags):** Store both exact campus (`bits_goa`) and umbrella network (`bits_alumni`, `iit_alumni`, `nit_alumni`, `iim_alumni`) so exact matches get full IDF weight while umbrella alumni networks receive a partial 0.4x tie-breaker!

### 4.2 Indian Cities & Hubs (`city_canonical`)
| Canonical ID | Observed Raw Aliases |
| :--- | :--- |
| `bengaluru` | `Bangalore`, `Bengaluru`, `BLR`, `Koramangala`, `Indiranagar`, `HSR Layout`, `Whitefield` |
| `mumbai` | `Mumbai`, `Bombay`, `BOM`, `Lower Parel`, `BKC`, `Powai`, `Navi Mumbai`, `Thane` |
| `delhi_ncr` | `Delhi`, `New Delhi`, `NCR`, `Delhi NCR`, `DEL`, `Gurgaon`, `Gurugram`, `Noida`, `Greater Noida`, `Faridabad` *(keep `gurugram`/`noida` sub-tags for local density)* |
| `hyderabad` | `Hyderabad`, `HYD`, `Cyberabad`, `HITEC City`, `Gachibowli` |
| `pune` | `Pune`, `PNQ`, `Hinjewadi`, `Baner`, `Koregaon Park` |
| `chennai` | `Chennai`, `Madras`, `MAA`, `Guindy`, `OMR` |

### 4.3 Company & Pedigree Aliases (`company_canonical`)
| Canonical ID | Observed Legal / Brand Variants |
| :--- | :--- |
| `razorpay` | `Razorpay`, `Razorpay Software`, `RazorpayX` |
| `cred` | `CRED`, `Dreamplug`, `Dreamplug Technologies` |
| `flipkart` | `Flipkart`, `Flipkart Internet`, `Flipkart Health+` |
| `swiggy` | `Swiggy`, `Bundl Technologies`, `Swiggy Instamart` |
| `zomato` | `Zomato`, `Eternal`, `Eternal Limited`, `Blinkit` (subsidiary tag) |
| `phonepe` | `PhonePe`, `PhonePe Private Limited` |
| `paytm` | `Paytm`, `One97`, `One 97 Communications` |
| `groww` | `Groww`, `Nextbillion Technology` |
| `zerodha` | `Zerodha`, `Zerodha Broking`, `Rainmatter` |
| `zoho` | `Zoho`, `Zoho Corp`, `ManageEngine` |
| `freshworks` | `Freshworks`, `Freshdesk` |
| `postman` | `Postman`, `Postdot Technologies` |
| `browserstack` | `BrowserStack` |
| `microsoft_idc` | `Microsoft`, `Microsoft India`, `Microsoft IDC`, `MSFT` |
| `google_india` | `Google`, `Google India`, `Alphabet` |
| `amazon_india` | `Amazon`, `Amazon India`, `AWS India`, `ADCI` |

---

## 5. Deduplication & "Past Chats" / Cooldown Guards

MNC outbound platforms (Apollo, Outreach, Smartlead) enforce strict multi-level deduplication before a candidate ever enters the send queue:

1. **Email & Thread Deduplication:** Unique index on `(user_id, lower(founder_email))` plus `Message-ID` / `In-Reply-To` tracking so an active conversation ("past chat" imported via Gmail/CSV or logged in our CRM) automatically suppresses new cold outreach (`status IN ('REPLIED', 'MEETING_BOOKED', 'OPTED_OUT', 'BOUNCED')`).
2. **Canonical Person Deduplication:** Match on normalized `linkedin_slug` OR `(normalized_name + company_domain)` so the same founder scraped from both YC India and Inc42 is never pitched twice under two emails (`first@` and `first.last@`).
3. **Domain / Startup Cooldown Window (Anti-Spam-Blast):** Never email two co-founders at the same `company_domain` simultaneously. Enforce a **14-day domain cooldown** (or max **1 active thread per startup domain** unless the user explicitly overrides), preventing the classic intern mistake of emailing both the CEO and CTO the exact same template on the same morning.
4. **Stage-1 Exclusion Pushdown:** Apply `NOT EXISTS` in PostgreSQL Stage-1 retrieval so suppressed/already-contacted founders do not consume Top-100 ranking slots.
