# 007 v2 Base URL Refresh — User scenarios and rules

> **Doc v1.0 · 2026-12-08 · spec v1.0 · synced to changelog CL-1**
> What the feature must do. How the code does it: [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md).

## 1. Rules

### 1.1 Saved values used by both flows

| Name in this spec | Saved key / source | Set by |
|---|---|---|
| Company code | `getCodeCompanyKeyUseCase` | Login, after a successful `GetConnectionBaseUrl` |
| Saved base URL | `SharedPreferenceKeys.baseUrl` | Login and the app-open refresh |
| Base URL in use | `injector<Dio>().options.baseUrl` (saved base URL at start, or the flavor default when none is saved) | DI start, login rebuild, app-open refresh |
| Login date (`modifiedAt`) | `SharedPreferenceKeys.modifiedAt` | Login only: `lastModifiedAt` from `GetConnectionBaseUrl` |
| Splash date (`lastModifiedDate`) | `SharedPreferenceKeys.lastModifiedDate` | Every successful splash call: `baseUrlModifiedAt` |

"Has `v2`" always means: the URL contains `v2` anywhere, ignoring case.

### 1.2 App open (splash)

| # | Rule | Why |
|---|---|---|
| R1 | Runs on **every** app open, as the first network step of the splash data flow (after `AppConfig.load()` and `ShowDebugData.load()`, before the offline attendance sync and the splash calls). The splash data flow runs only when the device is online, or when it comes online while the splash is shown. | Every later splash call uses the right URL. |
| R2 | No company code saved (or only spaces) → nothing is called (`noCompanyCode`). | First install or never logged in: login fetches the URL itself. |
| R3 | The base URL **in use** has `v2` → nothing is called (`notNeeded`). | Already fixed; no extra request on every open. |
| R4 | Otherwise it calls `GetConnectionBaseUrl` with the company code and waits **at most 5 seconds**. | Never hold the splash for long. |
| R5 | Failure, timeout, no data, or a URL that isn't `http`/`https` with a host → nothing changes (`failed`). An answer that arrives after the 5 seconds is never applied. | Never apply a bad or late URL in the middle of the splash. |
| R6 | The answer equals the base URL in use → nothing changes (`unchanged`). | The URL still has no `v2`, so the next open asks again. |
| R7 | A different valid URL → saves the subscriber ID (`integrationCode`) and the base URL, and sets it on `Dio` right away (`updated`). The next splash calls use it. | Fixes the phone without logging out. |
| R8 | It does **not** save the login date (`modifiedAt`) or the company code. | The splash "base URL changed" check (R9) keeps working as before. |
| R9 | Unchanged rule, relied on here: after the splash data loads, when both dates are set and their **day** differs, the session is cleared and Login opens. | The server says the company's base URL changed. |
| R10 | It never shows an error and never stops the app. The result name is printed as `[SPLASH] base url refresh after update: <result>`. | A failure is retried on the next open. |
| R11 | It runs on any app version, Android and iOS. | No version check in this flow ([next tasks](next-tasks-open-questions.md) #2). |

### 1.3 Tap Login

| # | Rule | Why |
|---|---|---|
| R12 | Only after the email/phone, password and company code are valid; otherwise only the field errors show. | No API call for an invalid form. |
| R13 | **v2 check:** Android version **≥ 1.3.15** or iOS version **≥ 1.11.21**, and the **saved** base URL has no `v2` → `GetConnectionBaseUrl` is forced. Other platforms never force. | Versions that call v2 APIs need a v2 URL. |
| R14 | Versions compare as numbers, part by part: `1.3.9 < 1.3.15`, `1.2.99 < 1.11.21`. Anything after `+` or `-` is ignored, and a missing or non-numeric part counts as 0. | Plain string compare gets `1.3.9` vs `1.3.15` wrong. |
| R15 | An empty saved base URL on a version at or above the minimum forces the call. | Nothing saved means nothing to trust. |
| R16 | If reading the version or the saved URL fails, the v2 check counts as "no force" and is printed (`v2 base URL refresh check failed`). | Login still works with the old rules. |
| R17 | **One-time refresh:** if `connection_base_url_refreshed_1_11_18_3` isn't set and the version is ≥ 1.11.18 with build number ≥ 3, `GetConnectionBaseUrl` is forced once. The flag is set after that refresh succeeds. Android versions (1.3.x) never match. Switch: `LoginBloc.enableConnectionRefresh`. | Older migration, kept as is. |
| R18 | The saved base URL is reused **only** when nothing forces a refresh **and** both dates are set **and** they are the same day **and** the company code typed equals the saved one. Otherwise `GetConnectionBaseUrl` is called. | Same rule as before, plus R13 and R17. |
| R19 | After a successful call with a valid URL: saves subscriber ID, base URL, company code and login date (`lastModifiedAt`), rebuilds all API clients (`injector.reset()` + `setupDependencyInjection()`), then logs in on the new URL. | Every service uses the new URL. |
| R20 | A failed call or an invalid URL stops the login with the server message, or "something went wrong" (`CompanyKeyFailApiState`). Before that error shows, the logs are uploaded ([002](../002-print-logs/user-scenarios-rules.md) R27). | The user sees why login didn't start. |

### 1.4 Debug tool

| # | Rule | Why |
|---|---|---|
| R21 | **More → Debug → Base URL test** is shown only to the debug user (`ShowDebugData.enabled`). It shows the app version, the saved base URL, the login date, the splash date, and `Login will refresh base URL: YES/NO` (R13). | Lets a developer see the state on a real phone. |
| R22 | **Remove v2 from base URL** (disabled when nothing is saved) removes `v2/` from the saved base URL and sets the result on `Dio`. The dates are not touched. | Puts the phone back in the "old URL" state to test R13 and R1–R7. |

## 2. Scenarios

**S1. Updated phone, still logged in.** The phone saved `https://hr.example.com/api/` and the company code `ACME`, then the app updates to 1.3.18. On open, the splash calls `GetConnectionBaseUrl`, gets `https://hr.example.com/api/v2/`, saves it and uses it at once. The splash calls go to v2 and the user stays logged in. The next open makes no extra call (R3). (Example URLs.)

**S2. Same, but the server is slow.** No answer within 5 seconds. Nothing changes, the splash continues on the old URL, and the next open tries again (R5, R10).

**S3. The splash then logs the user out.** After S1, the splash answer has a different `baseUrlModifiedAt` day than the saved login date, so the session is cleared and Login opens (R9). On Login, R13 doesn't force (the saved URL now has `v2`), but R18 sees different dates and calls `GetConnectionBaseUrl` anyway.

**S4. On the login screen with an old URL.** Android 1.3.18, saved URL without `v2`, same dates, same company code. Tapping Login forces `GetConnectionBaseUrl` (R13), saves the v2 URL, rebuilds the clients and logs in on v2 (R19).

**S5. Old version.** Android 1.3.14 can't run this code. If a build with this code had versionName 1.3.14, Login wouldn't force (below 1.3.15), but the app-open refresh still would (R11).

**S6. Company whose URL has no `v2`.** `GetConnectionBaseUrl` answers the same URL without `v2`. Every app open calls again and gets `unchanged` (R6), and every login forces the call (R13) ([Q3](next-tasks-open-questions.md)).

**S7. First install.** No company code is saved, so the app-open refresh does nothing (R2). Login calls `GetConnectionBaseUrl` because the dates are empty (R18).

**S8. Developer test.** The debug user opens Base URL test, taps Remove v2, logs out and taps Login. The dialog said `YES` (R13), and the login brings the v2 URL back (R19). Opening the app again instead brings it back through R7, as long as the company code is still saved.
