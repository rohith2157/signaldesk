# Directory Sourcing, Opt-In Sensitive Matching & Actionable Gaps for Mapped India

## 1. Non-Account Directory & Privacy Rights (`mpped.com`)
- **People Without an Account:** `mpped.com`'s founder/professional directory includes people who never signed up. Data is compiled from:
  1. Professional datasets
  2. Public professional sources
  3. Connected providers & user inputs
  4. Derived relationship signals (inferred affiliations, contact addresses, verification evidence)
- **No-Account Rights Portal (`/privacy/requests`):** Anyone in the directory can request access, correction, removal, or appeal without creating an account.

---

## 2. Opt-In Sensitive Affiliation & Nationality Matching
`mpped.com` treats two high-signal personalization dimensions carefully:

1. **Community Affiliations (Default: OFF):**
   - Faith, civic, union, cultural, and community affiliations are **off unless explicitly enabled** during signup or in account settings.
   - When enabled, they feed into both **founder matching** and **drafted outreach** bridges.
2. **Nationality (Optional):**
   - When provided, `mpped.com` uses it to match people who **studied or worked in that country**, and drafts may reference that shared location/origin.

---

## 3. Gap & Opportunity Map for Mapped India (`c:\Task_Intern\product\`)

| Capability in `mpped.com` | Status in Mapped India | Recommended Action (Zero Paid APIs) |
| :--- | :--- | :--- |
| **Non-account public founder directory + source provenance** | **Implemented** (`245+` startups, `352+` founders, `sourceUrl`, `sourceName`, 7 live internet feeds + `/privacy` & `/terms`) | Add a lightweight `/privacy/requests` contact/removal request form for directory entries |
| **Opt-in Nationality / Language / Regional matching** | **Implemented** (`boostRegionalTies` toggle + 15 Indian languages + 28 cities in `/app/people`) | Surface an explicit opt-in toggle in `/app/profiler` & `/app/settings/account` for community/regional matching |
| **Natural-language People search -> structured filters** | **Partial** (keyword search + dropdown filters) | Add a deterministic regex/keyword NL-to-filter parser (or local Qwen parser) on the `/app/people` search bar (e.g., `"seed fintech bengaluru"`) |
| **Account data export & 30-day deletion** | **Partial** (settings pages exist) | Wire JSON profile/outreach export and account deletion endpoint in `/app/settings/account` |
| **Separate transactional auth email** | **Local/SMTP** | Keep transactional notices isolated from user outreach sender identity |
