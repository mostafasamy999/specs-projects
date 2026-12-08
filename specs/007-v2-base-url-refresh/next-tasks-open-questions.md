# 007 v2 Base URL Refresh — Next tasks and open questions (HIGH-LEVEL)

> **Doc v1.0 · 2026-12-08 · synced to changelog CL-1**

## 1. Next tasks

1. **Check on a device** with an old base URL, on Android 1.3.18 and iOS 1.11.23:
   - Use More → Debug → Base URL test → Remove v2, close the app and open it again: the splash should print `base url refresh after update: updated` and the saved URL should have `v2` again (S1).
   - Remove v2 again, log out, tap Login: the dialog said `YES`, login should call `GetConnectionBaseUrl` and succeed on v2 (S4, S8).
   - Turn the network off for the splash refresh: it should print `failed` and the app should open normally (S2).
2. **Decide whether both flows should use the same check.** The app-open refresh has no version check and looks at the URL in use; login has a version minimum and looks at the saved URL (R11, R13). If the version check isn't needed (it always passes on builds with this code, tech §5), remove it; if it is, add it to the app-open refresh too.
3. **Match `v2` as a path part** (for example `/v2/` or ending in `/v2`) instead of anywhere in the URL, if Q2 confirms the URL format.
4. **Stop calling forever for companies without `v2`** (S6), depending on Q3: for example remember "asked on version X, answer unchanged" and don't ask again until the next app update.
5. **Commit `versionCode 66`** in `android/app/build.gradle` when releasing. `versionName` is still `1.3.18`; bump it if this is a new release (the login minimum doesn't need a change).
6. **Tests for the login decision** (R18–R20) and the splash wiring (R1, R10), which have none.

## 2. Open questions

| # | Question | To | Why it matters | Status |
|---|---|---|---|---|
| Q1 | Is the reason confirmed: a login on the old base URL returns no JWT, so the v2 calls answer 401? Do old URLs still answer at all, and until when? | Backend | Decides how long this code must stay, and whether calling `GetConnectionBaseUrl` on the old URL keeps working. | Open (reason seen in earlier debugging) |
| Q2 | Does every company's correct base URL end in `/api/v2/` (or contain `/v2/`)? | Backend | The check is "contains `v2`". A company without `v2` triggers S6; a host with `v2` in it skips the fix. | Open |
| Q3 | For a company that is correctly on a URL without `v2`, is one extra `GetConnectionBaseUrl` on every app open and every login acceptable? | Backend / Product | Up to 5 s before the splash calls, and extra load on the server. | Open |
| Q4 | Should the app-open refresh also save the login date (`modifiedAt`), so the splash doesn't log the user out after the URL is fixed? | Product | Today it deliberately doesn't (R8), so S3 can still log the user out. | Open (current choice: keep the logout) |
| Q5 | Is there a central URL to call `GetConnectionBaseUrl` on when the saved company server is gone? | Backend | Today the call goes to the saved, possibly dead, URL (tech §5). | Open |
