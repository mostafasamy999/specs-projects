# 009 Token Auth: Feature Overview

> **Doc v1.0 · 2026-12-24 · spec v1.0 · synced to changelog CL-1**

How the app gets, saves, refreshes and loses its login token (JWT).
Written from the `testflight` code and from real app logs. "Seen in logs" means a log proves it. Anything not proven is an open question.

## The short answer

| Question | Answer |
|---|---|
| When do we call Login? | When the user signs in with **user + password**, or with **biometrics** (the saved token is sent, user and password are empty) |
| When do we save the token? | After each successful Login **and** after each successful RefreshToken |
| When do we call RefreshToken? | (1) App open with a saved session. (2) Before every Home dashboard load. **Not** after a 401 |
| How long does a token live? | **7 days** on production. **70 minutes** on the test server. Each refresh gives a new full period |
| Token expired, any API | **401** with an empty body → Login screen |
| Token expired, RefreshToken | **Also 401**. An expired token can't be refreshed. The user must type the password |
| Permission changed | **401** with `code: SESSION_PERMISSIONS`, even if the token is not expired → Login screen with the server message |

## Main flow

```mermaid
flowchart TD
  A[Login: password or biometric] --> B[Save token]
  B --> C[ESSPermission] --> D[Home]
  D --> E[RefreshToken] --> F[Save new token] --> G[Home dashboard]
  H[App open, saved session] --> I[ESSPermission]
  I -- 200 --> J[RefreshToken]
  J -- 200 --> F
  I -- 401 --> X[Session expired: Login screen]
  J -- 401 --> X
  G -. any API returns 401 .-> X
  X --> A
```

## Words used here

| Word | Meaning |
|---|---|
| Live token | The JWT sent with normal API calls |
| Biometric token | A second copy of the JWT, used only for biometric login. It stays after logout |
| Expired flag | `isSessionExpired`, saved on the phone. While it is on, the app blocks protected calls |

## Out of scope

- Biometric screens and consent. Only their token use is described here.
- Moving to the v2 base URL: see `007-v2-base-url-refresh`.
- Log upload: see `002-print-logs`.

## Where to look next

| Need | File |
|---|---|
| Rules and scenarios | `user-scenarios-rules.md` |
| Code, API bodies, log evidence | `current-state-codebase-logic-tech.md` |
| Problems found and backend questions | `next-tasks-open-questions.md` |
| History | `changelog.md` |
