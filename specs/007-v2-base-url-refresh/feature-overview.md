# 007 v2 Base URL Refresh — Feature overview (HIGH-LEVEL)

> **Doc v1.0 · 2026-12-08 · spec v1.0 · synced to changelog CL-1**

## What it is

The app keeps each company's API base URL on the phone. It gets it from `GetConnectionBaseUrl` with the company code, and only asks again when the saved dates or the company code change. When the backend moved the APIs to a base URL with **`v2`**, phones that had saved the old base URL kept using it.

This feature makes the app fetch the base URL again while the one it has does **not contain `v2`**:

| When | Where | Version check | What it does |
|---|---|---|---|
| **Every app open** (splash, online) | `RefreshBaseUrlAfterUpdateUseCase`, called first in `SplashBloc` | None | Calls `GetConnectionBaseUrl` (5 s limit). If the answer is a different valid URL, saves it and the subscriber ID and switches `Dio` to it at once. Never blocks or shows an error. |
| **Tap Login** | `LoginBloc.needsV2BaseUrlRefresh` | Android **≥ 1.3.15**, iOS **≥ 1.11.21** | Skips the saved base URL and calls `GetConnectionBaseUrl` before logging in, then rebuilds the API clients. |

Once the saved base URL contains `v2`, both stop calling.

A debug tool, **More → Debug → Base URL test** (debug user only), shows the saved values and can remove `v2` from the saved URL to test the flow.

## Why

- New app versions call v2 APIs. A phone that saved the old base URL before the update keeps calling the old one, because nothing told it to ask again.
- Earlier debugging found that a login on the old base URL returned no JWT, so the following v2 calls answered 401 ([Q1](next-tasks-open-questions.md): confirm with backend).
- Fixing it on app open means most users get the right URL before any splash call, without logging out. Fixing it on login covers users who are already on the login screen.

## Android versions (`android/app/build.gradle`)

| versionName | versionCode | Bumped in | Has the v2 refresh code? |
|---|---|---|---|
| 1.3.14 | 60 | `c59e35f6` · 2026-11-09 | No. Below the login minimum. |
| 1.3.15 | 62 | `71cf6a64` · 2026-12-02 | No (code added 2026-12-03). It is the login minimum. |
| 1.3.16 | 63 | `60aacb71` · 2026-12-02 | No |
| 1.3.17 | 64 | `0f1fb0bf` · 2026-12-03 | Login refresh (fixed list 1.3.15–1.3.17) |
| 1.3.18 | 65 | `ef60308a` · 2026-12-07 | Login refresh (≥ 1.3.15) and app-open refresh |
| 1.3.18 | **66** | uncommitted | Same as 65 |

iOS takes its version from `pubspec.yaml`: 1.11.21+35 (`19c40299`), 1.11.22+36 (`60aacb71`), 1.11.23+37 (`9f9c1b44`, current).

Android's version is set by hand in `build.gradle`, not from `pubspec.yaml`, which is why each platform has its own minimum.

## Scope

**In scope**
- App-open refresh while a company code is saved and the base URL in use has no `v2`
- Login refresh for Android ≥ 1.3.15 and iOS ≥ 1.11.21 while the saved base URL has no `v2`
- The older one-time login refresh for 1.11.18+3 and newer (`connection_base_url_refreshed_1_11_18_3`)
- The debug "Base URL test" dialog

**Out of scope**
- Changing `GetConnectionBaseUrl` or the server side
- The splash "base URL changed → log out" check, which stays as it was (described in tech §3.4 because the refresh relies on it)

## Status

**Committed on `testflight` @ `1f90b19f` (app-open refresh `a8d49108`, login version compare `84a0018e`). Android 1.3.18 (versionCode 65); versionCode 66 is uncommitted. 29 unit tests pass. Not checked on a device in this spec. Known gaps: [next tasks](next-tasks-open-questions.md) #1–#4.**

`GetConnectionBaseUrl` is described in [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md) §3.5. There is no separate `api-contracts.md`.

## Where to look next

| Need | File |
|---|---|
| Every rule and what the user / developer sees | [user-scenarios-rules.md](user-scenarios-rules.md) |
| Change code: files, classes, flow | [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md) |
| History and why each step was taken | [changelog.md](changelog.md) |
| What's left, open questions | [next-tasks-open-questions.md](next-tasks-open-questions.md) |
