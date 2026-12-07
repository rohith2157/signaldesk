# Indian Founder Persona Taxonomy & Reply Economics

**Purpose:** Translate `mpped.com`'s connection-matching philosophy to the Indian startup ecosystem by (1) categorizing Indian founder archetypes, (2) supplying a canonical entity-normalization dictionary so sparse/rare overlaps surface cleanly, and (3) documenting why **Seed and Series A startups yield dramatically higher cold-email reply rates than decacorns**.

---

## 1. Indian Founder Archetypes (Matching & Tone Signals)

Understanding who is reading the email dictates both how the ranking engine weights shared facts and how `[ai.connection]` frames the opener:

| Archetype | Typical Profile | High-Signal Common Ground | What Resonates in Outreach |
| :--- | :--- | :--- | :--- |
| **1. Campus DeepTech / Lab Spin-off** | IIT Madras / IIT Bombay / IISc / BITS Pilani grads spinning out robotics, RISC-V, drones, or spacetech (e.g., Mindgrove, Agnikul, GalaxEye, Pixxel, Detect, ideaForge) | Same engineering lab, Hyperloop/Formula Student/Rover team, Shaastra/Techfest, same research advisor | Specific technical curiosity + hands-on hardware/systems projects; zero fluff |
| **2. Unicorn "Mafia" Operator-Founder** | Ex-Flipkart, Swiggy, Razorpay, Freshworks, Bounce, Nutanix, or Ather PMs/engineers launching Seed/Series A startups (e.g., Rocketlane, Appsmith, Atomicwork, Exponent, Jar, Groww) | Past company overlap (even an internship at Flipkart/Razorpay/Freshworks), shared city/engineering meetup, same alma mater | Ownership mindset, shipping speed, metrics/craftsmanship |
| **3. YC / Global-First SaaS & AI Builder** | Young technical founders building developer tools or AI infra for US/EU from Bengaluru/SF (e.g., Composio, Bolna, Portkey, TrueFoundry, SigNoz, Hasura) | Open-source GitHub contributions, hackathons, GSoC, AI Tinkerers Bengaluru, shared stack (Rust/Go/PyTorch/Next.js) | Proof of work (`github.com/...` or live demo link) + crisp 1-line technical insight |
| **4. Bharat / Tier-2/3 Problem Solver** | Founders building consumer, vernacular voice AI, agri/dairy, or MSME fintech for the next 500M Indians (e.g., Khatabook, Navana.AI, Country Delight, Dodo Payments, Jar) | Shared hometown outside Tier-1 metros (Jaipur, Indore, Patna, Kochi), shared regional language (Hindi, Tamil, Telugu, Kannada, Marathi, Gujarati, Bengali) | Empathy for Indian ground realities + multilingual/regional fluency |
| **5. Second-Time / Institutional Veteran** | Repeat founders or former CXOs building capital-intensive infra (e.g., Neysa, DevRev, Sarvam AI, Jupiter, Setu) | Shared industry fellowship (iSPIRT, SaaSBoomi), niche domain thesis, rare alma mater/fellowship overlap | High respect for their time; concise, hypothesis-driven 15-minute ask |

---

## 2. Canonical Entity Normalization Dictionary

In `mpped.com`'s October 2026 release, two major ranking bugs were fixed:
1. Recognizing different names/abbreviations for the **same university**.
2. Stopping routine skills (e.g., "Python", "Excel", "SQL") from counting as a meaningful connection.

For India, entity aliasing is 5x noisier than the US because of abbreviations, campus names, city renamings, and parent-group mergers. Our matching engine normalizes all profile fields at ingestion time into canonical IDs:

### 2.1 Indian Universities & Colleges
| Canonical ID | Accepted Surface Variants / Aliases |
| :--- | :--- |
| `inst:iit_bombay` | `IITB`, `IIT Bombay`, `IIT-B`, `Indian Institute of Technology Bombay`, `Indian Institute of Technology, Mumbai`, `Powai` |
| `inst:iit_delhi` | `IITD`, `IIT Delhi`, `IIT-D`, `Indian Institute of Technology Delhi`, `Hauz Khas` |
| `inst:iit_madras` | `IITM`, `IIT Madras`, `IIT-M`, `Indian Institute of Technology Madras`, `IITM Research Park` |
| `inst:iit_kanpur` | `IITK`, `IIT Kanpur`, `IIT-K`, `Indian Institute of Technology Kanpur` |
| `inst:iit_kharagpur` | `IITKGP`, `IIT Kharagpur`, `IIT-KGP`, `KGP`, `Indian Institute of Technology Kharagpur` |
| `inst:iit_roorkee` | `IITR`, `IIT Roorkee`, `IIT-R`, `Indian Institute of Technology Roorkee`, `University of Roorkee` |
| `inst:iit_guwahati` | `IITG`, `IIT Guwahati`, `Indian Institute of Technology Guwahati` |
| `inst:iit_bhu` | `IIT BHU`, `IIT (BHU) Varanasi`, `IT-BHU`, `IIT Varanasi` |
| `inst:bits_pilani` | `BITS`, `BITS Pilani`, `Birla Institute of Technology and Science, Pilani`, `BITS Goa`, `BITS Hyderabad` *(preserve campus sub-tag for higher rarity weight!)* |
| `inst:iiit_hyderabad` | `IIIT-H`, `IIITH`, `IIIT Hyderabad`, `International Institute of Information Technology, Hyderabad` |
| `inst:nit_trichy` | `NITT`, `NIT Trichy`, `NIT Tiruchirappalli`, `REC Trichy` |
| `inst:nit_warangal` | `NITW`, `NIT Warangal`, `REC Warangal` |
| `inst:nit_surathkal` | `NITK`, `NIT Surathkal`, `KREC` |
| `inst:dtu` | `DTU`, `DCE`, `Delhi Technological University`, `Delhi College of Engineering` |
| `inst:nsut` | `NSUT`, `NSIT`, `Netaji Subhas University of Technology`, `Netaji Subhas Institute of Technology` |
| `inst:iim_ahmedabad` | `IIMA`, `IIM-A`, `IIM Ahmedabad`, `Indian Institute of Management Ahmedabad`, `WIMWI` |
| `inst:iim_bangalore` | `IIMB`, `IIM-B`, `IIM Bangalore`, `IIM Bengaluru` |
| `inst:iim_calcutta` | `IIMC`, `IIM-C`, `IIM Calcutta`, `Joka` |
| `inst:iim_lucknow` | `IIML`, `IIM-L`, `IIM Lucknow` |
| `inst:isb` | `ISB`, `Indian School of Business`, `ISB Hyderabad`, `ISB Mohali` |
| `inst:xlri` | `XLRI`, `XLRI Jamshedpur`, `Xavier School of Management` |
| `inst:du_srcc` | `SRCC`, `Shri Ram College of Commerce`, `DU North Campus` |
| `inst:du_lsr` | `LSR`, `Lady Shri Ram College`, `DU` |
| `inst:du_stephens` | `St. Stephen's College`, `Stephens Delhi` |
| `inst:vit` | `VIT`, `VIT Vellore`, `Vellore Institute of Technology` |
| `inst:pes` | `PES`, `PESU`, `PES University`, `PESIT` |

### 2.2 Indian Cities & Hubs
| Canonical Hub | Aliases & Satellite Towns Merged for Geo-Match (While Keeping Sub-Locality for Rarity) |
| :--- | :--- |
| `city:bengaluru` | `Bangalore`, `Bengaluru`, `BLR`, `Koramangala`, `Indiranagar`, `HSR Layout`, `Whitefield`, `Electronic City` |
| `city:delhi_ncr` | `Delhi`, `New Delhi`, `NCR`, `Gurugram`, `Gurgaon`, `Noida`, `Greater Noida`, `Faridabad` |
| `city:mumbai` | `Mumbai`, `Bombay`, `BOM`, `Navi Mumbai`, `Thane`, `Powai`, `BKC`, `Lower Parel` |
| `city:chennai` | `Chennai`, `Madras`, `MAA`, `Taramani`, `Guindy` |
| `city:hyderabad` | `Hyderabad`, `HYD`, `HITEC City`, `Gachibowli`, `Cyberabad` |
| `city:pune` | `Pune`, `Poona`, `Hinjewadi`, `Koregaon Park` |
| `city:jaipur` | `Jaipur`, `Pink City` |

### 2.3 High-Signal Indian Tech "Mafia" Companies
| Canonical Company | Aliases / Acquisitions Normalized |
| :--- | :--- |
| `co:flipkart` | `Flipkart`, `Myntra`, `PhonePe` *(linked alumni network)*, `Ekart` |
| `co:swiggy` | `Swiggy`, `Bundl Technologies`, `Swiggy Instamart` |
| `co:zomato` | `Zomato`, `Blinkit`, `Grofers`, `Eternal` |
| `co:razorpay` | `Razorpay`, `RazorpayX`, `Curlec` |
| `co:freshworks` | `Freshworks`, `Freshdesk`, `Konotor` |
| `co:zoho` | `Zoho`, `Zoho Corp`, `ManageEngine` |
| `co:ola` | `Ola`, `ANI Technologies`, `Ola Electric`, `Krutrim` |
| `co:nutanix` | `Nutanix`, `Minjar` |
| `co:paytm` | `Paytm`, `One97 Communications` |
| `co:inmobi` | `InMobi`, `Glance` |

### 2.4 Routine Skills Blocklist (Never Surface as `[ai.connection]`)
Matching `mpped.com`'s October 2026 rule (*"stopped treating routine analyst skills as a reason two people should know each other"*):
- **Blocked from connection reasons:** `Python`, `JavaScript`, `TypeScript`, `React`, `SQL`, `Java`, `C++`, `HTML`, `CSS`, `Git`, `AWS`, `Excel`, `PowerPoint`, `Communication`, `Leadership`, `Machine Learning` (too broad unless tied to a shared niche repo/paper/competition).
- **Allowed high-signal technical overlaps:** Niche stacks (`Haskell`, `PureScript`, `RISC-V`, `Verilog`, `WebRTC`, `ROS`, `ClickHouse`, `CUDA`), open-source orgs (`GSoC`, `Linux Foundation`), and specific competitions (`ICPC`, `SIH`, `Formula Bharat`, `Spaceport America Cup`).

---

## 3. Why Seed & Series A Startups Reply 5–10x More Than Decacorns

In `mpped.com`'s IB domain, bulge-bracket Managing Directors rarely answer cold emails while Analysts/Associates do. In the Indian startup ecosystem, the exact same dynamic operates by **funding stage & headcount**, which is why our default filter hides `Growth / Decacorn` executives by default (mirroring `mpped.com` hiding executives by default) and prioritizes **Seed & Series A**:

| Dimension | Seed & Series A Startups (1–60 employees) | Late-Stage / Decacorns (1,000+ employees) |
| :--- | :--- | :--- |
| **Inbox Ownership** | Founders & CTOs read `first@startup.in` personally every morning on their phone | C-suite inboxes are gated by EAs, automated filters, and 500+ daily vendor/candidate cold emails |
| **Hiring Pipeline** | **No formal campus placement team or rigid ATS.** 1–2 great engineers or interns can double shipping velocity | Rigid HR/ATS funnels, fixed campus-hiring tiers, and frozen headcount approvals |
| **Value of Shared Context** | A shared BITS/IIT club, past internship, hometown, or open-source PR immediately builds high-trust kinship | Institutional distance makes a single cold email unlikely to bypass formal recruiting |
| **Speed to Coffee Chat** | Same-day reply -> 15-min Zoom/Google Meet within 48 hours -> trial task / offer in 1 week | Multi-week recruiter screen even if forwarded |
| **Strategic Product Rule** | **Default filter = Seed & Series A (`isExecutiveHidden: false`)**; `Growth / Decacorn` available via explicit filter toggle so candidates spend their daily send budget where reply rates are highest (15–25% vs <2%) |

---

## 4. Rarity Weighting Intuition (Indian Context)

Mirroring `mpped.com` November 2026 (*"rarer ties count for more"*), inverse-frequency weighting ensures that:
- Sharing `City: Bengaluru` (present in >50% of Indian tech founders) contributes minimal weight (`~0.1x`).
- Sharing `Alma Mater: IIT Bombay` (common across unicorn founders) contributes moderate weight (`~0.4x`).
- Sharing `Club: Avishkar Hyperloop`, `High School: DPS R.K. Puram`, `Hometown: Jaipur`, `Language: Marathi / Tamil`, or `Past Company: Minjar / Konotor` is ultra-rare (`1.5x–3.0x`) and automatically wins the `#1` slot in `[ai.connection]`.
