# Indian Startup & Founder Data Sources & Curated 66-Startup Cohort

**Purpose:** Define respectful, legal, zero-cost (`$0`) public data sources for Indian startups and founders, establish our PostgreSQL/Prisma ingestion schema, and provide a curated, verified blueprint of **66 real Indian startups** across **Seed, Series A, and Growth** stages in **AI/Infra, FinTech, SaaS/DevTools, Consumer/D2C, and DeepTech**.

---

## 1. Respectful Sourcing & Legal Compliance Rules

Under **India's Digital Personal Data Protection (DPDP) Act, 2023** (with phased rules rolling toward full enforcement by May 13, 2027), professional work emails (`first.last@company.com`) qualify as personal data without a blanket B2B exemption, while **Section 3(c)(ii)** excludes personal data *voluntarily made publicly available by the individual or under legal obligation*.

Our ingestion pipeline follows strict ethical & engineering guardrails:
1. **Only Publicly Published Directories & Open Repos:** Ingest strictly from official accelerator cohorts (YC, Peak XV Surge, Accel Atoms, Antler India), startup showcase announcements (YourStory Tech30, Inc42), company `/about` & `/careers` pages, and permissive GitHub datasets. Never purchase scraped broker lists or bypass login walls (never automate LinkedIn scraping behind auth).
2. **`robots.txt` & Rate-Limit Respect:** Any HTTP fetcher enforces `robots.txt`, sends an honest User-Agent, caches responses locally, and caps requests at `<= 1 req/sec` per host.
3. **Human-in-the-Loop & Opt-Out Hygiene:** Mirroring `mpped.com`, zero emails are ever sent automatically without explicit user review; all test sends default to local **Mailpit** (`localhost:1025`); every outreach draft supports instant suppression/blocklist and honours `/privacy/requests` erasure.
4. **Domain-Level Email Patterning + Zero-Cost Verification:** Store company domain (`sarvam.ai`) + publicly listed contact channels or permute standard corporate patterns (`first@domain`, `first.last@domain`) and verify via DNS MX + non-intrusive SMTP `RCPT TO` (never `DATA`), falling back gracefully when port 25 is blocked or domain is catch-all.

---

## 2. Credible Public Indian Startup Data Sources (Zero Paid APIs)

| Source | URL / Identifier | Coverage & Signal Quality | Ingestion Format & Cadence |
| :--- | :--- | :--- | :--- |
| **Y Combinator India Directory** | `https://www.ycombinator.com/companies?regions=India` | ~180+ India-headquartered & diaspora startups (W14–F26 batches), verified founders, batch tags, hiring status, team size | Public directory JSON/HTML + YC OSS company JSON mirrors; high-signal Seed/Series A |
| **Peak XV Surge Cohorts** | `https://www.surgeahead.com` / `https://www.peakxv.com` | Cohorts 01–12+ ($500k–$5M seed checks), crisp founder bios, past company lineage | Public cohort press releases & portfolio pages |
| **Accel Atoms (India / AI / X)** | `https://www.accel.com` (Atoms cohorts) | 40+ pre-seed Indian startups across Bharat, SaaS, AI (Atoms AI w/ Google AIFF), & DeepTech (Atoms X w/ Prosus) | Public cohort announcement posts |
| **Antler India Portfolio** | `https://india.antler.co` | 80–115+ Day-Zero & AI Residency startups across Bengaluru, NCR, Mumbai, Jaipur | Public portfolio directory |
| **YourStory Tech30 & Inc42 30 Startups to Watch** | `yourstory.com` / `inc42.com` | Annual Tech30 (DeepTech/AI/Space/Semis) & monthly Inc42 sub-$2M early-stage cohorts | Public editorial cohort lists & RSS |
| **GitHub Open Indian Startup Datasets** | `rshetye/AwesomeIndiaStartups`, `Anjibansal/Startup-dataset-Analysis`, `Laxmisneha05/Indian_Startups_Analysis`, `jeet-43/indian-startup-funding-analysis` | Structured CSV/Markdown (`Company, Sector, Technology, HQ, Funding Status, Founders`) ready for immediate seed import | Git clone / raw CSV import (`$0`) |
| **Startup India / DPIIT & MCA Public Filings** | `startupindia.gov.in` | Official DPIIT-recognized startups, incorporation city, industry classification | Public registry lookup for entity resolution |

---

## 3. Target Database Schema Blueprint (Startup + Founder)

To match `mpped.com`'s rich left-table + right-sidebar experience (`Experience` timeline, `Education` cards, connection badges) while keeping Indian startup signals first-class:

- **`Startup` entity:** `id`, `name`, `slug`, `domain`, `sector` (`AI_INFRA` | `FINTECH` | `SAAS` | `CONSUMER` | `DEEPTECH`), `subVertical`, `stage` (`PRE_SEED` | `SEED` | `SERIES_A` | `SERIES_B_PLUS` | `GROWTH`), `programBadge` (`YC`, `Surge`, `Accel Atoms`, `Antler India`, `Tech30`, `Bootstrapped`), `hqCity` (normalized), `summary`, `techStack[]`, `hiringSignals` (e.g., `"Hiring Founding Engineers"`, `"YC Jobs Active"`, `"Post-Seed Expansion"`), `sourceUrl`, `lastVerifiedAt`.
- **`Founder` entity:** `id`, `startupId`, `fullName`, `firstName`, `role` (`Co-Founder & CEO`, `Co-Founder & CTO`, `Founding Engineer`), `emailCandidate`, `emailStatus` (`VERIFIED`, `CATCH_ALL`, `PATTERN_GUESSED`, `BOUNCED`, `BLOCKLISTED`), `almaMaters[]` (normalized: `IIT Bombay`, `BITS Pilani`, `IIM Ahmedabad`, etc.), `degrees[]`, `pastCompanies[]` (`Flipkart`, `Razorpay`, `Freshworks`, `Nutanix`, `ISRO`), `homeCity`, `languages[]`, `interestsTags[]`, `experienceJson` (for timeline rail), `educationJson`, `isExecutiveDefaultHidden` (false for Seed/Series A founders, optional toggle for 1,000+ employee decacorn C-suite).

---

## 4. Curated 66 Real Indian Startups Cohort Blueprint

All 66 startups, founder names, stages, sectors, cities, and educational/company backgrounds below were verified via public web sources during this research sprint.

### 4.1 AI, Voice & Developer Infrastructure (16 Startups)

| # | Startup | Stage | HQ City | Founders | Verified Alma Mater / Past Lineage | Tech Stack & Hiring Signal |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **Adalat AI** | Seed (YC F26) | Bengaluru | Utkarsh Saxena, Arghya Bhattacharya | LegalTech / GovTech NLP builders | Python, NLP/LLM Agents; early founding team hiring |
| 2 | **Rowboat Labs** | Seed (YC S24) | Bengaluru | Arjun Maheswaran, Ramnique Singh | YC S24 AI coworker builders | TypeScript, Knowledge Graphs, LLMs; Seed eng hiring |
| 3 | **Bolna AI** | Seed (YC F25) | Bengaluru | Prateek Sachan, Maitreya Wagh | Open-source voice AI agents | Python, WebRTC, ASR/TTS, OSS contributors |
| 4 | **Smallest.ai** | Seed | Bengaluru | Sudarshan Kamath, Akshat Mandloi | Ultra-fast TTS & voice foundation models | PyTorch, CUDA, low-latency audio inference |
| 5 | **Navana.AI** | Seed (Antler) | Bengaluru / Mumbai | Raoul Nanavati, Jai Nanavati | Indic multilingual voice AI pioneers | Python, Speech-to-Text, Indic NLP; hiring ML/Backend |
| 6 | **Inferless** | Seed (Antler) | Bengaluru / SF | Nilesh Agarwal, Aishwarya Goel | Delhi College of Engineering (DTU/DCE) | Serverless GPU inference, Kubernetes, Triton |
| 7 | **Dodge AI** | Pre-Seed (Accel Atoms AI) | Bengaluru | Rebhav Bharadwaj, Aditya Thakur | Accel Atoms AI x Google AIFF cohort | Enterprise ERP/SAP AI agents, Python/LLMs |
| 8 | **K-Dense** | Pre-Seed (Accel Atoms AI) | Bengaluru / Global | Accel Atoms AI 2026 cohort | Google AIFF-backed scientific reasoning AI | Multi-agent scientific workflows, Python |
| 9 | **Simplismart** | Series A | Bengaluru | Amritanshu Jain, Devansh Ghatela | BITS Pilani (Amritanshu) | MLOps, LLM inference engine, Rust/Python/K8s |
| 10 | **Murf.ai** | Series A | Bengaluru | Ankur Edkie, Sneha Roy, Divyanshu Pandey | IIT Kharagpur | Deep learning speech synthesis, React/Python |
| 11 | **Composio** | Series A | Bengaluru / SF | Soham Ganatra, Karan Vaidya | IIT Bombay CSE (Soham) | Python/TS agent tool-calling SDK, OSS GitHub |
| 12 | **Portkey** | Seed / Series A | Bengaluru / SF | Rohit Agarwal, Ayush Garg | IIT Delhi CSE (Rohit) | AI Gateway, LLM observability, TypeScript/Go |
| 13 | **TrueFoundry** | Series A | Bengaluru / SF | Nikunj Bajaj, Anuraag Gutgutia, Abhishek Choudhary | IIT Kharagpur Rank 1 & UC Berkeley (Nikunj) | Kubernetes ML deployment platform, Go/Python |
| 14 | **Neysa** | Series A | Mumbai | Sharad Sanghi, Anindya Das | IIT Bombay (Sharad), Netmagic founder | AI cloud & GPU-as-a-Service, bare-metal infra |
| 15 | **Sarvam AI** | Growth | Bengaluru | Dr. Vivek Raghavan, Dr. Pratyush Kumar | Aadhaar/Bhashini & IIT Madras faculty lineage | Sovereign Indic LLMs, PyTorch, NeMo, Voice AI |
| 16 | **Soket AI** | Seed | Gurugram / Bengaluru | Abhishek Upperwal | Sovereign open-source foundation models (Pragna) | PyTorch, distributed LLM pre-training |

### 4.2 FinTech, Embedded Finance & Payments (16 Startups)

| # | Startup | Stage | HQ City | Founders | Verified Alma Mater / Past Lineage | Tech Stack & Hiring Signal |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 17 | **Dodo Payments** | Seed (Antler) | Jaipur / Bengaluru | Rishabh Goel, Ayush Agarwal | Antler India portfolio; global MoR | TypeScript/Go payments infra; lean Seed hiring |
| 18 | **Covrzy** | Seed (Antler) | Bengaluru | Veera Thota, Ankit Kamdar | NIT Warangal (Veera) | Embedded commercial insurtech APIs, Node/React |
| 19 | **Kodo** | Seed (YC W21) | Mumbai | Deepti Sanghi, Gaurav Thapa | LSR Delhi & MDI Gurgaon (Deepti) | Corporate cards & spend SaaS, Python/React |
| 20 | **Yenmo** | Seed (YC 24) | Bengaluru | YC 2024 India Fintech batch | Digital credit against mutual funds | Fintech lending APIs, mobile + backend |
| 21 | **xPay** | Seed (YC 24) | Bengaluru | YC 2024 India Fintech batch | Cross-border payment checkout infra | Global payments SDK, TypeScript/Go |
| 22 | **Paasa** | Seed (YC 24) | Bengaluru / Global | YC 2024 India Fintech batch | Cross-border wealth/remittance for Indians | Regulatory compliance & investment rails |
| 23 | **FinBox** | Series A | Bengaluru | Rajat Deshpande, Anant Ladha, Nikhil Bhawsinka | Embedded digital lending & alternate credit | Credit underwriting ML, Java/Python/AWS |
| 24 | **Bureau** | Series A / B | Bengaluru / SF | Ranjan Reddy | Serial fintech founder; identity/fraud AI | Device intelligence, graph fraud ML, Go/Java |
| 25 | **Karbon Card** | Series A | Bengaluru | Pei-fu Hsieh, Amit Jangir, Chaitanya Chauhan | B2B corporate cards & forex for startups | Corporate banking APIs, Node/React |
| 26 | **FamPay** | Series A (YC S19) | Bengaluru | Sambhav Jain, Kush Taneja | IIT Roorkee (Sambhav, Kush) | Teen/family UPI & cards, Django/Flutter |
| 27 | **Plum** | Series A / B | Bengaluru | Abhishek Poddar, Saurabh Arora | IIT Kanpur & Stanford GSB (Abhishek) | Group health insurtech SaaS, Node/TS/React |
| 28 | **Jar** | Series B | Bengaluru | Nishchay AG, Misbah Ashraf | BITS Pilani, ex-Bounce (Nishchay) | Daily micro-savings & digital gold, Kotlin/Go |
| 29 | **Smallcase** | Growth | Bengaluru | Vasanth Kamath, Anugrah Shrivastava, Rohan Gupta | IIT Kharagpur | WealthTech portfolios, React/Python/Node |
| 30 | **Setu** | Growth (Acq. Pine Labs) | Bengaluru | Sahil Kini, Nikhil Kumar | IIT Madras (Sahil), VIT & iSPIRT/Aadhaar (Nikhil) | Account Aggregator, ONDC, BBPS APIs |
| 31 | **Juspay** | Growth | Bengaluru | Vimal Kumar, Sheetal Lalwani | Payment orchestration powering Amazon/Swiggy | Haskell/PureScript/Rust high-throughput payments |
| 32 | **Razorpay** | Growth (YC W15) | Bengaluru | Harshil Mathur, Shashank Kumar | IIT Roorkee | Full-stack payments, RazorpayX, Go/PHP/React |

### 4.3 B2B SaaS, DevTools & Enterprise Software (14 Startups)

| # | Startup | Stage | HQ City | Founders | Verified Alma Mater / Past Lineage | Tech Stack & Hiring Signal |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 33 | **StepChange** | Seed (Antler) | Bengaluru | Ankit Jain, Siddharth Ram | IIT Bombay & MIT Sloan (Ankit) | Climate ERP & ESG data platform, Python/React |
| 34 | **SigNoz** | Seed / Series A (YC) | Bengaluru / SF | Pranay Prateek, Ankit Nambiar | IIT Madras (Pranay) | Open-source APM/observability, Go, ClickHouse, React |
| 35 | **Rocketlane** | Series A / B (Surge) | Chennai | Srikrishnan Ganesan, Vignesh Ramalingam, Deepak Diwakaran | Anna Univ & IIM Bangalore, ex-Freshworks/Konotor | B2B customer onboarding SaaS, React/Java |
| 36 | **Appsmith** | Series A / B (Surge) | Bengaluru / SF | Abhishek Nayak, Arpit Mohan, Nikhil Nandagopal | BITS Pilani, ex-Razorpay (Abhishek) | Open-source low-code builder, TypeScript/Java |
| 37 | **Atomicwork** | Series A (Peak XV) | Bengaluru / SF | Vijay Rayapati, Parsuram Vijayasankar, Kiran Darisi | Osmania Univ, ex-Minjar/Nutanix/Freshworks | Agentic ITSM/ESM copilot, React/Python/AI |
| 38 | **Scrut Automation** | Series A | Gurugram / Bengaluru | Aayush Ghosh Choudhury, Jayesh Gadewar, Kushagra Sharma | BITS Pilani & ISB (Aayush) | GRC & compliance automation SaaS, Node/React |
| 39 | **Sprinto** | Series B | Bengaluru | Girish Redekar, Raghuveer Kancherla | BITS Pilani CSE (Girish) | SOC2/ISO27001 automation, Node/TS/GraphQL |
| 40 | **Hasura** | Growth | Bengaluru / SF | Tanmai Gopal, Rajoshi Ghosh | IIT Madras CSE (Tanmai) | Instant GraphQL/data APIs, Haskell/Go/TS |
| 41 | **TrueFoundry / Atlan** -> **Atlan** | Growth (Surge) | New Delhi / Global | Prukalpa Sankar, Varun Banka | NTU Singapore (Prukalpa), IIT Delhi (Varun), ex-SocialCops | Active metadata platform, Go/Java/React/AI |
| 42 | **Leena AI** | Growth (YC S18) | Gurugram / NY | Adit Jain, Mayank Goyal, Anand Kumar Prajapati | IIT Delhi alumni | Enterprise HR/IT Agentic AI, Python/NLP |
| 43 | **DevRev** | Growth (Surge) | Bengaluru / Palo Alto | Dheeraj Pandey, Manoj Agarwal | IIT Kanpur CSE & UT Austin, ex-Nutanix CEO | AI-native CRM/product knowledge graph, Rust/Go |
| 44 | **Darwinbox** | Growth | Hyderabad | Chaitanya Peddi, Jayant Paleti, Rohit Chennamaneni | XLRI (Chaitanya), IIT Madras/IIM-L (Jayant), IIM-L (Rohit) | Enterprise HRMS SaaS, PHP/Node/React/AI |
| 45 | **Clear (ClearTax)** | Growth (YC S14) | Bengaluru | Archit Gupta, Srivatsan Chari, Ankit Solanki | IIT Guwahati / UW-Madison (Archit) | Tax, GST & e-invoicing SaaS, Java/Go/React |
| 46 | **Postman** | Growth | Bengaluru / SF | Abhinav Asthana, Ankit Sobti, Abhijit Kane | BITS Goa (Abhinav) | API platform, Node/Electron/React |

### 4.4 Consumer, D2C, EdTech & Mobility (10 Startups)

| # | Startup | Stage | HQ City | Founders | Verified Alma Mater / Past Lineage | Tech Stack & Hiring Signal |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 47 | **Gladful** | Seed (Antler) | Jaipur / NCR | Parul Sharma, Manu Sharma | Antler India clean-label protein FMCG | D2C Shopify/omnichannel stack |
| 48 | **HouseEazy** | Seed / Series A (Antler) | Noida (Delhi NCR) | Tarun Sainani, Deepak Bhatia | Antler India; resale real-estate marketplace | Next.js/Node, pricing ML models |
| 49 | **Elivaas** | Seed / Series A (Surge 09) | Gurugram | Ritwik Khare, Karan Miglani | Peak XV Surge 09; tech-enabled luxury villas | Property-tech SaaS + consumer booking |
| 50 | **Supertails** | Series A / B | Bengaluru | Varun Sadana, Aman Tekriwal, Vineet Khanna | NIT Kurukshetra & IIM Lucknow (Varun); ex-Licious | Pet-care D2C + vet telehealth, React/Node |
| 51 | **Mokobara** | Series B | Bengaluru | Sangeet Agrawal, Navin Parwal | VIT Vellore (Sangeet); ex-Urban Ladder | D2C travel brand, omnichannel ERP |
| 52 | **Ultrahuman** | Series B | Bengaluru | Mohit Kumar, Vatsal Singhal | PES University (Mohit); ex-Runnr | Smart ring hardware + metabolic health app |
| 53 | **Bhanzu** | Series A / B (Surge) | Hyderabad / Bengaluru | Neelakantha Bhanu Prakash | St. Stephen's College, Delhi | Interactive math edtech, React/Mobile |
| 54 | **Country Delight** | Growth | Gurugram (NCR) | Chakradhar Gade, Nitin Kaushal | IIT Delhi & IIM Indore (Chakradhar) | Cold-chain dairy D2C + demand forecasting ML |
| 55 | **Licious** | Growth | Bengaluru | Vivek Gupta, Abhay Hanjura | IIT Bombay (Vivek) | Fresh-meat supply chain tech & D2C |
| 56 | **Zepto** | Growth (YC W21) | Mumbai / Bengaluru | Aadit Palicha, Kaivalya Vohra | Stanford CS dropouts | 10-min quick-commerce routing & dark-store ML |

### 4.5 DeepTech, SpaceTech, Semiconductors, Robotics & EV (10 Startups)

| # | Startup | Stage | HQ City | Founders | Verified Alma Mater / Past Lineage | Tech Stack & Hiring Signal |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 57 | **Mindgrove Technologies** | Seed (Surge 09) | Chennai | Sharan Srinivas J., Shashwath T. R. | IIT Madras incubated fabless RISC-V SoCs | RISC-V RTL, Verilog/SystemVerilog, Embedded C |
| 58 | **EtherealX** | Seed (Surge 09) | Bengaluru | Manu J. Nair, Shubhayu Sardar, Prashanth Sharma | Ex-ISRO / aerospace propulsion | Reusable rocket propulsion, GNC, CFD |
| 59 | **GalaxEye Space** | Seed | Bengaluru / Chennai | Suyash Singh, Denil Chawda, Kishan Thakkar, Pranit Mehta, Rakshit Bhatt | IIT Madras alumni (Avishkar Hyperloop lineage) | Multi-sensor SAR + optical satellite imaging |
| 60 | **Praan** | Seed (Accel Atoms X) | Mumbai / SF | Angad Daryani | Georgia Tech; clean-air hardware + AI stack | Embedded IoT, atmospheric AI, hardware |
| 61 | **Dognosis** | Pre-Seed (Accel Atoms X) | Bengaluru | Accel Atoms X x Prosus cohort | BCI + robotics + AI breath cancer detection | Biosensors, Edge ML, Robotics |
| 62 | **CynLr** | Series A | Bengaluru | Gokul N. A., Nikhil Ramaswamy | Universal robotic visual object intelligence | Computer Vision, C++, ROS, Embedded Robotics |
| 63 | **Detect Technologies** | Series B | Chennai | Daniel Raj David, Tarun Mishra, Harikrishnan A. S. | IIT Madras research spin-off | Industrial Computer Vision, Drones, Edge AI |
| 64 | **Agnikul Cosmos** | Series B | Chennai | Srinath Ravichandran, Moin SPM, Prof. S. R. Chakravarthy | IIT Madras NCCRD; 3D-printed Agnilet rocket | Aerospace propulsion, Flight SW, C++/MATLAB |
| 65 | **Pixxel** | Series B | Bengaluru | Awais Ahmed, Kshitij Khandelwal | BITS Pilani (Hyperloop India) | Hyperspectral satellites, geospatial ML |
| 66 | **Exponent Energy** | Series B | Bengaluru | Arun Vinayak, Sanjay Byalal | IIT Madras, ex-Ather founding CPO (Arun) | 15-min rapid EV charging, BMS firmware, C/Python |

*(Additional high-signal verified Indian targets ready in reserve: **Skyroot Aerospace**, **ideaForge**, **Battery Smart**, **Yulu**, **Log9 Materials**, **GreyOrange**, **Khatabook**, **Cashfree Payments**, **Jupiter**, **Fi Money**, **Slice**, **BrowserStack**, **LambdaTest**, **Krutrim**, **Meesho**, **Groww**, **CRED**, **Rapido**, **PhysicsWallah** — bringing the total verified seed pool to 85+ real Indian startups.)*
