# AI Model Routing & Search Flow (`mpped.com` vs. Mapped India)

## 1. What `mpped.com/privacy` Reveals About Its AI Stack
Under **AI and connected services**, `mpped.com` explicitly discloses a **3-provider specialization** rather than using one model for everything:

| Task in `mpped.com` | Primary Model | Fallback / Backup | Input Data Sent |
| :--- | :--- | :--- | :--- |
| **1. Initial Resume Read** | **Anthropic Claude** | **Alibaba Cloud Qwen** | Uploaded resume file / extracted text |
| **2. People Search -> Structured Filters** | **Alibaba Cloud Qwen** | **OpenAI API** | Natural-language search text typed by user in `/app/people` |
| **3. Outreach Draft Suggestions** | **OpenAI API** | — | Relevant profile facts + directory facts + writing instructions + existing drafts |

### Key Architectural Takeaways
1. **Natural-Language Search-to-Filter Parsing:**  
   When a user types a query in `/app/people` (e.g., *"IIT founders in Bengaluru raising Seed with Rust"*), `mpped.com` uses a fast, low-cost model (**Qwen**) to convert that free-text query into structured database filters, falling back to OpenAI if Qwen is unavailable.
2. **Google Data Isolation Rule:**  
   Google user data (Gmail/Calendar) is **never** sent to AI providers (OpenAI, Anthropic, or Qwen) and is never used to train generalized AI/ML models.
3. **Human-in-the-Loop Gate:**  
   `mpped.com` explicitly states: *"Review AI text before use."* — drafts are suggestions requiring user approval before sending.

---

## 2. How Mapped India (`c:\Task_Intern\product\`) Compares Today

| Subsystem | `mpped.com` (Paid Multi-Cloud APIs) | Mapped India (`$0` / Open-Source Local-First) |
| :--- | :--- | :--- |
| **Resume Parsing** | Anthropic Claude -> Qwen fallback | `unpdf` + section-scoped regex (`INLINE_UPPER_SECTION_RE`, `HEADER_CUTOFF_RE`) + OWASP LLM02 PII Scrubber + 92/72/28/134 Indian canonical dictionaries + live GitHub API enrichment |
| **People Search** | Qwen NL-to-filter parser | Multi-filter UI (`Stage`, `City`, `Sector`, `Platform`, `Fresh <24h`, `Language & Hometown Boost`, `Min Score`) + keyword search across founder/startup/stack |
| **Matching & Ranking** | Profile + directory matching | Two-Stage Hybrid Retrieval: 4-facet 384-d embeddings (`bge-small-en-v1.5` / deterministic fallback) + BM25 + Robertson-Zaragoza IDF rarity + RRF (`k=60`) + `<24h` freshness boost |
| **Draft Generation** | OpenAI API | 4-Layer Zero-Hallucination Pipeline: Allowed Grounding Context + LaMP Top-2 project RAG -> Local Ollama (`qwen2.5:7b-instruct`, `temp=0.1`) -> `FActScore`/`CoVe` entity whitelist + Anti-Slop Linter -> `<20ms` deterministic slot fallback |
