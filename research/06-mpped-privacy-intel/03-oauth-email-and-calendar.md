# Google & Microsoft OAuth, Email & Calendar Architecture (`mpped.com`)

## 1. Google Account, Gmail & Google Calendar
`mpped.com` enforces strict **Google API Services User Data Policy (Limited Use)** separation:

- **Google Sign-In:** Links account via Google identifier, email, and basic profile.
- **Gmail Scope (Send-Only):**
  - Used **only** for sending user-approved outreach.
  - Explicitly **does NOT read** user Gmail messages.
  - Account notices and password resets are routed through a separate transactional email service.
- **Google Calendar Scope:**
  - Reads primary-calendar busy times and creates/reads/updates/cancels meeting events and invitations.
  - **Ephemeral Meetings View:** `/app/meetings` reads primary-calendar event titles, times, and links **live on view without storing them** in the database.
- **Stored State:** Connection metadata, AES-256-GCM encrypted credentials, sent outreach messages, and booked meeting details.
- **Strict AI Prohibition:** Google user data is never sold, never used for ads, **never sent to OpenAI/Anthropic/Qwen**, and never used to train ML models.

---

## 2. Microsoft Account, Outlook & Calendar
Microsoft integration supports deeper two-way inbox automation than Gmail:

- **Microsoft Sign-In:** Identifier + basic profile.
- **Outlook Permissions:**
  - **Read messages** to automatically detect founder replies.
  - **Send outreach** emails.
  - **Create drafts** directly in the user's Outlook mailbox.
- **Calendar Permissions:** Read availability and create/modify/cancel meetings with attendees.
- **Stored State:** Encrypted credentials, matched replies, message identifiers, and meeting details.

---

## 3. Mapped India (`c:\Task_Intern\product\`) Current Implementation
- **Email Sending:** Uses local Mailpit / Nodemailer Ethereal Sandbox (`safeModeEnabled: true` by default) or user-configured SMTP credentials with RFC 8058 `List-Unsubscribe` headers and `dailySendCap = 15` + bounce circuit breaker.
- **Meetings & Replies:** Tracked in PostgreSQL (`Meeting` and `MatchResult` tables) with one-click Thank-You draft generation and Day 7/14/21 follow-up scheduling.
- **Future Production Upgrade:** Adding Google OAuth (send-only Gmail + ephemeral Calendar busy-time read) and Microsoft Graph OAuth (reply detection + draft sync) with AES-256-GCM token encryption would bring Mapped India to 1:1 parity on live mailbox integration.
