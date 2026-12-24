# 010 Remember Me and Biometric Login: Feature Overview

> **Doc v1.0 · 2026-12-24 · spec v1.0 · synced to changelog CL-1**

How a user gets back into the app without typing the password.
Written from the `testflight` code. It describes what the app does today. Points the business must decide are open questions.

## The idea in two lines

- **Remember me** decides if the app keeps the user **signed in** when it opens again.
- **Biometric** decides if the user must **prove who they are** with the phone lock, and lets them sign in without a password.

They are two separate settings. One does not turn the other on.

"Biometric" here means the phone's own lock: fingerprint, face, or the phone PIN, pattern or passcode.

## What happens when the app opens

This table is for a user who did not log out and whose session has not expired.

| Remember me | Biometric | What the user sees |
|---|---|---|
| On | On | Biometric prompt on the **splash**, then Home |
| On | Off | Home directly, no question |
| Off | On | **Login screen**, and the biometric prompt opens there by itself. Then Home |
| Off | Off | Login screen. The user types the password |

```mermaid
flowchart TD
  A[App opens] --> B{Session expired?}
  B -- Yes --> L1[Login screen with message, no automatic prompt]
  B -- No --> C{Remember me on?}
  C -- No --> D{Biometric on?}
  D -- Yes --> E[Login screen, prompt opens by itself]
  D -- No --> F[Login screen, password]
  C -- Yes --> G{Biometric on?}
  G -- No --> H[Home]
  G -- Yes --> I[Prompt on splash]
  I -- Accepted --> H
  I -- Cancelled --> J[Login screen, no automatic prompt]
```

## Compare the two

| | Remember me | Biometric |
|---|---|---|
| Where the user sets it | Checkbox on the Login screen | Question at password login, question on Home, or the switch in More |
| Default | Off | Off |
| Starts to work after | A successful password login | A successful password login **and** the phone lock check |
| After logout | **Removed** | **Kept** |
| Belongs to | The phone | One account, in one company, on one server |

## Out of scope

- How tokens are saved, refreshed and expire: see `009-token-auth`.
- Face check for attendance. It is a different feature.

## Where to look next

| Need | File |
|---|---|
| Business rules, scenarios, QA checks | `user-scenarios-rules.md` |
| Code and log evidence | `current-state-codebase-logic-tech.md` |
| Problems found and decisions needed | `next-tasks-open-questions.md` |
| History | `changelog.md` |
