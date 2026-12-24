# 009 Token Auth: Next Tasks and Open Questions

> **Doc v1.0 · 2026-12-24 · spec v1.0 · synced to changelog CL-1**

## Next tasks

Suggestions from the code and log review. None is approved or started.

| # | Task | Why | Depends on |
|---|---|---|---|
| 1 | Find why `MarkNotificationMasterAsSeen` returns 401 right after login | The user signs in and is sent back to Login. Seen 11 times | Q1 |
| 2 | Show a clear message when biometric login gets a 401 | The user sees a long technical English text ("This exception was thrown because the response has a status code of 401…"). Seen in production, and the code still passes the raw text | |
| 3 | Read `code` from the 401 body | The app can't tell expiry, permission change, replaced and disabled apart | Q1, Q4 |
| 4 | On app open, avoid the second `RefreshToken` | Splash refreshes, then Home refreshes again less than 1 second later | |
| 5 | Decide if every Home load needs a refresh | One more call each time, and Home fails if the refresh fails | Q3 |
| 6 | Update `BIOMETRIC_LOGIN.md` in the app repo | It says biometric login calls `RefreshToken` first. This was removed on 2026-12-23 | |
| 7 | Remove `RefreshTokenUseCase` from `LoginBloc` | It is passed in, but no use was found | |
| 8 | Hide the full token in the logs | The logs print the whole JWT over many lines | 002 Q6 |

## Open questions

| # | Question | To | Why it matters | Status |
|---|---|---|---|---|
| Q1 | When does the server send `SESSION_REPLACED`? Does `RefreshToken` cancel the old token at once, also for calls already on the way? Why does only `MarkNotificationMasterAsSeen` fail? | Backend | Users are signed out seconds after login | Open |
| Q2 | Does `Login` accept an **expired** token from biometric login? | Backend | Decides if biometric login works after 7 days. Old versions failed at `RefreshToken`; the current version was not tested | Open |
| Q3 | Is 7 days the agreed lifetime on production, and is there a maximum session length? | Backend | Logs show 7 days per token and a session of more than 13 days | Open |
| Q4 | After `SESSION_PERMISSIONS`, are `RefreshToken` and `Login` with the old token allowed on purpose? Does the new token carry the new permissions? | Backend | It worked once in production (12-19). If it is allowed, the app could refresh without a new sign-in | Open |
| Q5 | Which APIs check permissions and session state? All, or only some? | Backend | Seen only on `ESSPermission` and `MarkNotificationMasterAsSeen`; other calls with the same token returned 200 | Open |
| Q6 | Is this the full list of codes: `SESSION_PERMISSIONS`, `SESSION_REPLACED`, `SESSION_DISABLED`? Can expiry have a code too? | Backend | Needed for task 3 | Open |
| Q7 | Should the biometric token still work after Logout and after Change password? | Product, Backend | The app keeps it in both cases | Open |
| Q8 | Should a 401 for an expired token try anything before opening Login? | Product | Today it never does. `RefreshToken` can't help, because it also returns 401 | Open |
