# 007 v2 Base URL Refresh: Changelog

## Latest status (2026-12-08)

| | |
|---|---|
| Spec version | **v1.0** |
| Latest entry | **CL-1**: spec written from the code |
| App code | `testflight` @ `1f90b19f`, committed. Android 1.3.18 (versionCode 65; 66 uncommitted), iOS 1.11.23+37. 29 unit tests pass |
| QA | Unit tests only. Not checked on a device in this spec |

Newest first, using the same entry template as 001.

---

## CL-1 · 2026-12-08 — v1.0 — Spec written from the code

- **Change:** first spec for the v2 base URL refresh, written after the code from these app commits:
  - `b9c4fee9` (2026-12-03): login forces `GetConnectionBaseUrl` for versions 1.3.15, 1.3.16 and 1.3.17 when the saved base URL has no `v2`.
  - `aa5beae0` (2026-12-03): debug "Base URL test" dialog in the More screen.
  - `0f1fb0bf` (2026-12-03): per-platform version lists (Android 1.3.15–1.3.17, iOS 1.11.21–1.11.23); Android 1.3.17 (64).
  - `84a0018e` (2026-12-07): the lists become minimums (Android ≥ 1.3.15, iOS ≥ 1.11.21) with a numeric version compare; 17 tests.
  - `a8d49108` (2026-12-07): `RefreshBaseUrlAfterUpdateUseCase` on every app open in the splash, 5 s limit, no version check; 11 tests.
  - `ef60308a` (2026-12-07): Android 1.3.18 (65).
- **Reason:** document the change that moves phones from an old saved base URL to the v2 one, for Android 1.3.14 → 1.3.18 and iOS 1.11.21 → 1.11.23.
- **Affected area:** all files (new spec)
- **QA impact:** lists the 29 existing tests; device checks in next tasks #1.
- **Decisions recorded from the code:**
  - Versions are compared as numbers, so later versions keep the fix without a code change (a fixed list needed an edit per release).
  - The app-open refresh doesn't save the login date, so the existing splash "base URL changed" logout still works (R8, Q4).
  - The app-open refresh changes `Dio`'s base URL in place instead of rebuilding the injector; login rebuilds it.
  - Neither refresh ever stops the app: failures are printed and retried on the next open or login.
- **Found while writing (not changed):** the two flows use different checks (next tasks #2), `v2` is a substring match (#3), companies without `v2` are asked every time (#4, Q3).
