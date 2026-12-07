# mpped.com Privacy Policy v1.5.0 — Reverse-Engineered Architecture & Product Intel

**Source:** `https://mpped.com/privacy` (Version `1.5.0`, Effective & Last Updated `November 8, 2026`, Operated by Mapped LLC, Iowa, USA)  
**Purpose:** Extract every technical, AI, security, OAuth, matching, and compliance mechanism disclosed in `mpped.com`'s Privacy Policy and map it against **Mapped India** (`c:\Task_Intern\product\`).

---

## Folder Index

| File | Focus Area | Key Insights Extracted |
| :--- | :--- | :--- |
| [01-ai-models-and-search-flow.md](./01-ai-models-and-search-flow.md) | AI Model Routing & NL Search | Anthropic Claude (resume read), Alibaba Qwen (NL People search -> filters + fallback), OpenAI (draft suggestions) |
| [02-infrastructure-and-security.md](./02-infrastructure-and-security.md) | Hosting, Crypto & Data Lifecycle | Railway, Sentry, Stripe, Argon2id, TLS 1.2+, AES-256 at rest, AES-256-GCM OAuth token vault, 30-day deletion |
| [03-oauth-email-and-calendar.md](./03-oauth-email-and-calendar.md) | Google & Microsoft Integrations | Gmail send-only vs Outlook read-for-replies + drafts, live non-stored Calendar reads on `/app/meetings` |
| [04-directory-matching-and-privacy-controls.md](./04-directory-matching-and-privacy-controls.md) | Directory, Opt-Ins & Mapped India Gaps | Non-account directory rights, opt-in community/nationality matching, and actionable upgrades for Mapped India |

---

## End-to-End `mpped.com` System Flow (Derived from Privacy Policy v1.5.0)

```mermaid
flowchart TD
    U[User Sign-Up / Sign-In] -->|Argon2id + TLS 1.2+| A[Account & Private Storage]
    U -->|Google / Microsoft OAuth| V[AES-256-GCM Token Vault - Separate Key]
    
    R[Resume Upload] -->|Initial Read| CL[Anthropic Claude]
    CL -->|Fallback| QW1[Alibaba Cloud Qwen]
    CL --> P[Structured User Profile]
    
    P -->|Optional Opt-In| S[Community Affiliations & Nationality]
    S --> M[Matching Engine]
    P --> M
    
    D[Public & Professional Directory] --> M
    Q[User People Search Text] -->|Query-to-Filter Parse| QW2[Alibaba Qwen / OpenAI Backup]
    QW2 --> M
    
    M -->|Ranked Contacts + Profile Facts| OA[OpenAI API Draft Suggestions]
    OA -->|User Review & Approval| OUT[Outreach Sender]
    
    V -->|Gmail Send-Only| OUT
    V -->|Outlook Send + Drafts + Reply Detection| OUT
    V -->|Live Primary Calendar Busy Times - Not Stored| MTG[Meetings View & Invites]
    
    OUT -->|Separate Email Service| NOTIF[Account Notices & Password Resets]
```
