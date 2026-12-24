# 009 Token Auth: User Scenarios and Rules

> **Doc v1.0 · 2026-12-24 · spec v1.0 · synced to changelog CL-1**

These rules describe what the `testflight` code does today. They are not new requirements.

## Rules

### Login and save

| # | Rule | Why |
|---|---|---|
| R1 | Password login calls `Login` with user and password, then saves `result.token` as the live token | The next API calls need it |
| R2 | Biometric login calls `Login` with `Authorization: Bearer <biometric token>` and empty user and password, then saves the new token | The user doesn't type a password |
| R3 | Biometric login calls the API only after the phone confirms the user | A saved token alone must not sign in |
| R4 | The biometric copy is also updated on each save, if biometric login is on for this account | Both copies stay the same age |
| R5 | An empty token is never saved | It would replace a good token |

### Refresh

| # | Rule | Why |
|---|---|---|
| R6 | On app open with a saved session, the app calls `ESSPermission` first, then `RefreshToken` | Permissions are loaded before the main screen |
| R7 | The app calls `RefreshToken` before every Home dashboard load. If it fails, the dashboard API is not called | Home always starts with a new token |
| R8 | If two places ask for a refresh at the same time, only one API call is sent | Avoids two new tokens at once |
| R9 | The app doesn't call `RefreshToken` with no token, or while the expired flag is on | It can't work |
| R10 | If the user logs out or the session expires during a refresh, the new token is not saved | An old reply must not bring the session back |

### 401

| # | Rule | Why |
|---|---|---|
| R11 | A 401 from **any** API, including `RefreshToken`, ends the session: expired flag on, permissions cleared, Login screen opened | One behaviour for all APIs |
| R12 | After a 401 the app doesn't refresh and doesn't retry the call | Current design |
| R13 | The Login screen shows the server's message. If the body is empty: "Your session has expired. Please sign in again." | The user knows why |
| R14 | Many 401s at the same time open Login once and show one message | No repeated dialogs |
| R15 | While the expired flag is on, protected calls are stopped inside the app. The flag stays after an app restart | They would only return 401 |
| R16 | After a 401 the saved token is kept, and biometric login doesn't start by itself | The user reads the message first |
| R17 | Only a successful password or biometric login turns the expired flag off | A real sign-in is needed |
| R18 | The app doesn't read `code`, so expiry and permission change are handled the same way. Only the message is different | Current design, see next task 3 |

### Token removed

| Action | Live token | Biometric token |
|---|---|---|
| Logout | Removed | Kept |
| Change password | Removed | Kept |
| Reset (forgot) password | Removed | Removed |
| Turn biometric login off | Kept | Removed |
| 401 | Kept | Kept |

## Scenarios

**S1. Password login.** The user types user and password → `Login` 200 → token saved → `ESSPermission` → Home → `RefreshToken` → new token saved → dashboard.

**S2. Biometric login.** The user confirms with the phone → `Login` with the saved token → new token saved → `ESSPermission` → Home → `RefreshToken`.

**S3. App open, token still valid.** `ESSPermission` 200 → `RefreshToken` 200 → Home → `RefreshToken` again → dashboard.

**S4. App open, no network during refresh.** A Retry dialog opens. The session is kept.

**S5. App open after more than 7 days.** `ESSPermission` returns 401 → Login with "Your session has expired…". The app doesn't reach `RefreshToken`.

**S6. Token expires while the app is in use.** The next protected API returns 401 → Login. If that API is `RefreshToken` (opening Home), the result is the same.

**S7. Biometric login with an expired token.** In older app versions `RefreshToken` returned 401 each time, and only password login worked. In the current version the token goes to `Login`. The result is not confirmed (Q2).

**S8. Admin changes the user's permissions.** The token is still valid, but the next checked API returns 401 with `SESSION_PERMISSIONS` → Login with "Your access permissions have been updated. Please log in again." → the user signs in → new permissions are loaded.

**S9. The user opens the app at least once every 7 days.** Each refresh gives a new 7 days, so the user stays signed in (with Remember me on). Logs show one session living more than 13 days. A maximum was not seen (Q3).

**S10. Account deactivated.** 401 with `SESSION_DISABLED` → Login with "Your account has been deactivated, please contact your administrator".

**S11. Session replaced.** 401 with `SESSION_REPLACED` → Login with the server's expired message. When the server sends this is not confirmed (Q1).

## QA checks

| # | Check | Expected |
|---|---|---|
| T1 | Test server: sign in, close the app, wait more than 70 minutes, open it | Login with the expired message. No automatic biometric prompt |
| T2 | After T1, use the biometric button | Write down the result (Q2) |
| T3 | Sign in, admin changes the permissions, reopen the app | Login with the permissions message |
| T4 | After T3, sign in with biometrics, then repeat with password | Write down if both work and if the new permissions appear (Q4) |
| T5 | Sign in, admin deactivates the account, reopen the app | Login with the deactivated message |
| T6 | After any 401, kill the app and open it | Login, not Home |
| T7 | Open the app with a slow or no network during refresh | Retry dialog, session kept |
| T8 | Test server: use Home every 30 minutes for 2 hours | The user stays signed in |
