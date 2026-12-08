# 007 v2 Base URL Refresh — Current state: codebase, logic, tech (LOW-LEVEL)

> **Doc v1.0 · 2026-12-08 · synced to changelog CL-1**
> Code read from `~/StudioProjects/talentlink`, branch `testflight` @ `1f90b19f` (plus the uncommitted `versionCode 66`).
> Audience: an AI or dev changing this feature cold. Rules (R1–R22): [user-scenarios-rules.md](user-scenarios-rules.md).

All paths are relative to `lib/src/` unless they start with `test/` or `android/`.

## 1. File map

| Piece | Path | Commit |
|---|---|---|
| App-open refresh | `domain/usecase/splash/refresh_base_url_after_update_use_case.dart`: `RefreshBaseUrlAfterUpdateUseCase`, `BaseUrlRefreshResult` | `a8d49108` (new) |
| Splash call | `presentation/blocs/splash/splash_bloc.dart`: `_refreshBaseUrlAfterUpdate()`, first network step of `_onGetSplashDataEvent` | `a8d49108` |
| DI | `di/use_case_injector.dart` (factory, `dio: injector<Dio>()`), `di/bloc_injector.dart` (`SplashBloc(refreshBaseUrlAfterUpdateUseCase: …)`) | `a8d49108` |
| Login v2 check | `presentation/blocs/login/login_bloc.dart`: `needsV2BaseUrlRefresh()`, `_compareVersions()`, used in `_performLoginApiEvent` | `b9c4fee9` → `0f1fb0bf` → `84a0018e` |
| Login one-time refresh | same file: `enableConnectionRefresh`, `_connectionRefreshKey`, `needsConnectionRefreshVersion()` | before this feature |
| Splash "URL changed" logout | `presentation/screens/splash/splash_screen.dart`: listener on `SuccessGetSplashDataState`, `_navigationToLoginScreen` | unchanged |
| Debug tool | `presentation/screens/login/widgets/debug_base_url_test_button.dart`: `DebugBaseUrlTestButton.showTestDialog`, `_useOldBaseUrl` · opened from `presentation/screens/more/widgets/more_debug_section_widget.dart` ("Base URL test") | `aa5beae0` |
| API | `data/sources/remote/talent_link_hr/authentication/splash/splash_api_service.dart`: `getCompany` → `APIKeys.companyKey` = `Mobile/Auth/GetConnectionBaseUrl` · use case `domain/usecase/splash/call_get_company_key_api_use_case.dart` | existing |
| Android version | `android/app/build.gradle`: `versionCode` / `versionName` (set by hand) | `ef60308a` (65 / 1.3.18), 66 uncommitted |
| iOS version | `pubspec.yaml`: `version: 1.11.23+37` | `9f9c1b44` |
| Tests | `test/core/login_v2_base_url_refresh_test.dart` (17), `test/core/login_connection_refresh_version_test.dart` (1), `test/domain/usecase/splash/refresh_base_url_after_update_use_case_test.dart` (11) | `84a0018e`, `a8d49108` |

## 2. Flow

```
App open, online                                    SplashBloc._onGetSplashDataEvent
 ├─ AppConfig.load(), ShowDebugData.load()
 ├─ _refreshBaseUrlAfterUpdate()                    try/catch, prints "[SPLASH] base url refresh after update: <result>"
 │   └─ RefreshBaseUrlAfterUpdateUseCase()
 │       ├─ companyCode.trim() empty        → noCompanyCode
 │       ├─ dio.options.baseUrl has "v2"    → notNeeded
 │       ├─ callCompanyKeyApiUseCase(code).timeout(5 s)
 │       │    not DataSuccess / null data / throws / timeout → failed
 │       ├─ invalid URL (scheme not http(s), no host)          → failed
 │       ├─ same as dio.options.baseUrl     → unchanged
 │       └─ saveSubscriberId(integrationCode), setBaseUrl(url), dio.options.baseUrl = url → updated
 ├─ offline attendance sync, GetSplashInfo, ESS permissions
 └─ success → setLastModifiedDate(baseUrlModifiedAt) → SplashScreen listener:
      both dates set and day differs → clearUserSession(), Login          (R9, unchanged)

Tap Login                                           LoginBloc._performLoginApiEvent
 ├─ fields invalid → Validate*Event, stop
 ├─ forceConnectionRefresh = enableConnectionRefresh && flag not set && needsConnectionRefreshVersion(version, build)
 ├─ oldModifiedAt (login date), currentModifiedAt (splash date), oldCompanyId, currentCompanyId
 ├─ forceV2BaseUrlRefresh = needsV2BaseUrlRefresh(version, saved base URL)    errors → false
 ├─ emit LoginLoadingState
 ├─ no force && both dates set && same day && same company → _login()
 └─ else GetConnectionBaseUrl(company code)
      ├─ success + valid URL → save subscriberId, baseUrl, company code, modifiedAt
      │                      → unregister Dio/HomeApiService, injector.reset(), setupDependencyInjection()
      │                      → forceConnectionRefresh? set flag → _login()
      └─ failure / invalid URL → upload logs (002) → CompanyKeyFailApiState → LoginHideLoadingState
```

## 3. Classes and functions

### 3.1 `RefreshBaseUrlAfterUpdateUseCase`
- Constructor: `getCodeCompanyKeyUseCase`, `callCompanyKeyApiUseCase`, `setBaseUrlUseCase`, `saveSubscriberIdUseCase`, `dio`, `timeout = 5 s` (tests inject a shorter one).
- Checks `dio.options.baseUrl`, the URL **in use**, not the saved one. Login checks the **saved** one. They are the same unless something changed one without the other.
- Only the API call is wrapped in `.timeout()`, so a late answer throws `TimeoutException` → `failed`, and nothing after it runs.
- Changes `dio.options.baseUrl` in place. It doesn't rebuild the injector: Retrofit services build each request from `_dio.options.baseUrl`, so they pick it up. Other `Dio` instances (file download, OTP recovery) are not touched.
- The whole body is in `try/catch`; every error is `failed` and printed (`Base URL refresh failed: …`).

### 3.2 `LoginBloc.needsV2BaseUrlRefresh({version, baseUrl})`
- `@visibleForTesting static`. Minimums: `androidMinVersion = '1.3.15'`, `iosMinVersion = '1.11.21'`, chosen by `defaultTargetPlatform`; any other platform → `false`.
- `false` if the version is below the minimum, or `baseUrl.toLowerCase().contains('v2')`; otherwise `true` (empty URL included).
- `_compareVersions(a, b)`: drops everything after the first `+` or `-`, splits on `.`, `int.tryParse` each part (bad → 0), pads the shorter one with 0, compares part by part.
- History: `b9c4fee9` exact list 1.3.15/1.3.16/1.3.17 (any platform) → `0f1fb0bf` per-platform lists (Android 1.3.15–1.3.17, iOS 1.11.21–1.11.23) → `84a0018e` per-platform minimums.

### 3.3 Login one-time refresh
`needsConnectionRefreshVersion(version, build)`: needs exactly 3 numeric parts; compares with `[1, 11, 18]`; when equal, needs `build >= 3`. The flag key is `connection_base_url_refreshed_1_11_18_3` in `SharedPreferences`; it is set only after a successful `GetConnectionBaseUrl` in a login that was forced by it.

### 3.4 Splash "URL changed" logout (unchanged, relied on)
In `SplashScreen`, on `SuccessGetSplashDataState`: if `GetLastModifiedDateSplashUseCase()` and `GetModifiedAtUseCase()` are both non-empty and `parseDateTime(date.split("T").first)` differs, it runs `clearUserSession()` and goes to Login. `_navigationToLoginScreen` repeats the day comparison and, when different, also removes Remember Me, sets user ID to `-1`, clears ESS permissions and the saved password.

### 3.5 `GetConnectionBaseUrl`

| | |
|---|---|
| Endpoint | `POST <base URL in use>/Mobile/Auth/GetConnectionBaseUrl` through the main `Dio`. With nothing saved, the base URL in use is `Flavor.baseUrl`; otherwise it's the company's saved URL, even an old one. |
| Auth | None (`AuthInterceptor` lists `APIKeys.companyKey` as unauthenticated). |
| Body | `TalentLinkHrRequest<CompanyKeyRequest>` with `data: {code: <company code>}` |
| Answer used | `baseUrl`, `integrationCode` (saved as subscriber ID), `lastModifiedAt` (saved as login date by login only) |

### 3.6 Debug tool
`showTestDialog` reads the saved base URL, `modifiedAt` and `lastModifiedDate` from `SharedPreferences` and the version from `PackageInfo`, and computes `LoginBloc.needsV2BaseUrlRefresh`. `_useOldBaseUrl` does `baseUrl.replaceAll(RegExp(r'v2/?', caseSensitive: false), '')`, saves it, sets it on `injector<Dio>()` and prints `[BASE_URL_TEST] saved "…" -> "…"`.

## 4. Tests

| File | Covers |
|---|---|
| `login_v2_base_url_refresh_test.dart` | Android min 1.3.15 (below, at/above, numeric compare, suffix ignored, missing parts, already v2, empty URL, iOS minimum not used) · iOS min 1.11.21 (below, at/above, numeric compare, suffix, already v2) · macOS/Windows/Linux/Fuchsia never · R13–R15 |
| `login_connection_refresh_version_test.dart` | `needsConnectionRefreshVersion` compares version and build numerically · R17 |
| `refresh_base_url_after_update_use_case_test.dart` | no / blank company code, already v2, success with v2 (modifiedAt untouched), no call after a v2 update, different URL without v2, same URL, failed response, thrown error, timeout and late answer not applied, invalid URL · R2–R8 |

Run:

```bash
flutter test test/core/login_v2_base_url_refresh_test.dart test/core/login_connection_refresh_version_test.dart test/domain/usecase/splash/refresh_base_url_after_update_use_case_test.dart
```

Last run 2026-12-08 on `1f90b19f`: **29/29 passed**. Not covered by tests: the `_performLoginApiEvent` decision (R18–R20), the splash wiring (R1, R10), the debug tool.

## 5. Known limits

- On Android every build that contains the login check is 1.3.17 or newer, so the version check always passes; only "has `v2`" decides. The same holds on iOS from 1.11.23.
- "Has `v2`" is a substring check: a host or path with `v2` elsewhere (for example `hrv2.example.com`) counts as already fixed.
- A company whose correct URL has no `v2` gets one extra `GetConnectionBaseUrl` on every app open (up to 5 s before the splash calls) and on every login.
- `GetConnectionBaseUrl` is called on the saved (old) base URL. If that server is gone, both refreshes keep failing; `Flavor.baseUrl` is used only when no base URL is saved at all.
- The app-open refresh doesn't run while the device is offline.
- `_performLoginApiEvent` still has `print(...)` of the dates and company codes (`avoid_print`).
