# 005 Breaks — API integration plan

> **2026-12-10. Steps 1 – 7 done (CL-10 – CL-12); CL-13 reworked the cubit (see the note in Step 4); §0 (real response) and a device check open.**
> Source: backend's message "Mobile – Break Start / End APIs" + Postman collection "TalentLink HR" (workspace "Hr new", folder V2 / Home V2) + answers from the user on 2026-12-10.
> Rule from the user: when the API returns something the app calculates today, use the API and keep the app simple.

## 0. Before starting

- **The real response is not checked yet.** Login to `test.talentlink360.com` failed twice ("This email or password does not exist!"). Use the Postman environment **TalentLink Dev (api)** (`url` = `.../TalentLink_Dev_API/api/`): send Login, then GetBreakPunchState, then "Save Response". Check this plan against the saved example before coding.
- Delete the extra environment **TalentLink Dev (api v2)** in Postman by hand; the connector can't delete environments.

## 1. Decisions (user, 2026-12-10)

| Topic | Decision |
|---|---|
| Break end | Same API, `punchTypeSystemCode: "brk_e"` |
| Punch call | `InsertBreakPunch` multipart (`requestbody` + `file`), like check in |
| Timeline | Use what the API has: check in, current break start, check out |
| Team break status | Keep sample data until an API exists |
| Button follows the clock (R4) | One timer: reload GetBreakPunchState at the next break `from` / `to` and at `breakEndsAt` |
| Location / Wi-Fi checks | Check on the phone like check in |
| `distance` | Metres from the user to the matched geofence |
| Punch flow | **Option A**: a break punch helper reuses check-in pieces step by step |

## 2. The APIs

**GetBreakPunchState** — `POST v2/Mobile/Home/GetBreakPunchState`, `data: {}`. Called on Home open, Home tab tap, app resume, after every successful punch (check in, check out, break start, break end), and by the reload timer.

Response (backend contract): `hasBreak`, `isCheckedIn`, `breakOpen`, `canStart`, `canEnd`, `startMessage`, `endMessage`, `breakMinutes`, `breakMinutesLeft`, `breakStartedAt` (UTC), `breakEndsAt` (UTC), `requireFace`, `requireLocation`, `requireWifi`, `checkInAt` (UTC), `checkOutAt` (UTC), `breaks[]` (`from`, `to`, `minutes`, `isFixed`, `maxTimes`, `taken`, `state`: `done | open | now | later | missed`).

**InsertBreakPunch** — `POST v2/Mobile/Home/InsertBreakPunch`, multipart:
- `requestbody`: the usual envelope with `data` = `punchTypeSystemCode` (`brk_s` / `brk_e`), `fingerPrintNo`, `latitude`, `longitude`, `wifiNetworkName`, `ipAddress`, `macAddress`, `distance`
- `file`: the face photo, only when there is one

Response: `punchTime`, `punchTypeSystemCode`, `remainingTime`, `message`, `employeeName`.

## 3. What the API replaces in the app

| Today in the app | Replaced by |
|---|---|
| `BreakAllowance.windowAt`, `nextWindowChange`, `_windowOn`, `BreakWindow`, `BreakState.windows` | `breaks[].state` |
| `due` (fixed end / start + minutes, midnight maths) | `breakEndsAt` |
| `BreakState.active` (R10), `canStart`, `canEnd` | `canStart`, `canEnd` |
| Notices `notOpenYet / windowClosed / alreadyTaken` worked out in `start()` | `startMessage` / `endMessage` as the toast |
| `isShown` | `hasBreak` |
| `punchRequired` + `checks` | `requireFace` / `requireLocation` / `requireWifi` |
| Timeline API (`getTimeline`, `RemoteDayStep`) | `checkInAt`, `breakStartedAt`, `checkOutAt` |

Kept on the phone (display only): late minutes = now − `breakEndsAt`, ticking each minute for "End · +12"; the one reload timer. *(CL-13: late minutes now come from `BreakCountdownWidget`, repainting every second; the timer follows `BreakStatus`, see the tech doc §1.)*

## 4. Steps

### Step 1 — Data layer
1. `api_keys.dart`: `getBreakPunchState = "Mobile/Home/GetBreakPunchState"`, `insertBreakPunch = "Mobile/Home/InsertBreakPunch"` (base URL already ends in `/api/v2/`).
2. New Retrofit `BreaksApiService`: `getBreakPunchState(TalentLinkHrRequest)`; `insertBreakPunch` with `@MultiPart`, `@Part('requestbody') String`, `@Part('file') List<MultipartFile>` — same as `HomeApiService.insertPunch`.
3. Models (`json_serializable` now the shape is fixed):
   - `RemoteBreakPunchState` + `RemoteBreakItem` replace `RemoteBreakToday` / `RemoteBreakAllowance`; UTC dates → `.toLocal()` in `mapToDomain`; unknown `state` → `later`.
   - Request: reuse `InsertPunchFromDashboard`, add `distance` (double?).
   - Response: reuse `RemotePunchFromDashboard`, add `employeeName`.
4. New `BreaksRepositoryImpl`: `getState()`, `punch(code, data, file)`; success = `success && statusCode == 200`, else `DataFailed(responseMessage)`. `getTeamBreaks()` keeps the sample data (moved from the fake as a small constant). Swap in `di/repository_injector.dart`; the fake stays for tests only or goes.
5. Run the full build_runner (never `--build-filter`).

**Done (CL-10):** items 1, 2, 3 and 5. Item 4 (repository, DI swap) and removing `RemoteBreakToday` / `RemoteBreakAllowance` move to step 2. `distance` is added in `toJson()` only when set (Dart 3.3 can't use `includeIfNull: false`).

### Step 2 — Domain
- `BreakToday` becomes a plain entity mirroring the API fields (section 2); `BreakItem` with `from`, `to`, `minutes`, `isFixed`, `maxTimes`, `taken`, `state` (enum).
- Use cases: `GetBreakStateUseCase`, `InsertBreakPunchUseCase(code, data, file)` (replaces start + end), `GetTeamBreaksUseCase` stays, `GetBreakTimelineUseCase` removed.

### Step 3 — Break punch flow (Option A)
Lives in a new `BreakPunchHelper` (`presentation/screens/home/widgets/`), called from `HomeBreakWidget` (needs `context` for permission dialogs and the camera). `BreakCubit` only sends the final data.

1. Tap Start / End: if `!canStart` / `!canEnd` → toast `startMessage` / `endMessage`, stop.
2. Cubit `busy = starting / ending` → button "Checking Location, Wi-Fi, Face…".
3. Permissions: `FaceCompareCubit.checkLocationPermissionst(context)` as is; `checkCameraPermission(context)` only when `requireFace`.
4. Location, geofence, Wi-Fi: `_prepareLocationData` + `checkWifiMatch` (private in `home_screen.dart`) move as is, with `_LocationData`, into a shared helper next to `GeoLocationService`; `HomeScreen` calls them from there (no behaviour change). The break helper checks the geofence only when `requireLocation`, Wi-Fi only when `requireWifi`.
5. Distance: `isUserInsideAnyLocation` already computes `actualDistance`; `GeofenceResult` gets a `distance` field (the matched location); `null` without a geofence.
6. Face, only when `requireFace`: same rules as check in — a saved reference photo (`hasCachedImage`), camera `Routes.cameraWithLiveness` or `Routes.camera` by `AppConfig.isAllowLiveness`; local match by `FaceCompareCubit._performFaceMatcha` renamed to public `performFaceMatch` (nothing else in that cubit changes).
7. A check fails → existing `showNotMatchDialog(type, context, 1)` as is (1 geofence, 2 face, 3 Wi-Fi); cubit back to `busy = none`.
8. Wi-Fi data to send: `NetworkService().getContext()` (`wifiName`, `wifiBSSID`, `ip`), as check in does.
9. Send: `BreakCubit.punch(code, data, photo)` → InsertBreakPunch. `fingerPrintNo` from the existing `_getFingerPrintNumberUseCase`. Success → toast with the server's `message`, then `reload()`. Failure → toast with `responseMessage`.
10. Offline: nothing saved; a break punch needs the network (spec: offline start / end out of scope).

Check-in code touched (no behaviour change): two functions moved out of `home_screen.dart`, one field on `GeofenceResult`, one method made public on `FaceCompareCubit`.

**Built (CL-12):** as above, except: the helper is a function `runBreakPunchChecks` (in `break_punch_helper.dart`), passed to `HomeBreakWidget` so tests use a stand-in; the cubit splits 1 – 2 and 9 into `beginPunch` / `punch(data)` / `cancelPunch`; `hasCachedImage` moved too; `performFaceMatch` got an optional `onError` so a break's face error doesn't reach Home's listener. See CL-12 for the decisions.

### Step 4 — Cubit (`BreakCubit`)
- `init` / `reload()`: GetBreakPunchState (+ team sample). Same triggers as today; the reload after check in / out is already wired (`FaceCompareSuccess` listener in `home_screen.dart`).
- `punch(...)`: Step 3.9.
- Reload timer: nearest upcoming of `breaks[].from` / `to` and `breakEndsAt` → `reload()`; cancelled in `close()`.
- Late ticker: every minute from `breakEndsAt` while `canEnd`.
- Removed: `_watchWindows`, `windows`, `tap()` (unused), `_loadTimeline`, the notice values the server message replaces.

**Changed (CL-13):** one `BreakStatus` from `resolveBreakStatus`; the reload timer is `_refreshTimer` timed per status (`break_refresh_schedule.dart`); the late ticker is replaced by `BreakCountdownWidget`; no reload after check in / out *(back since CL-17, state only)*; no retry; no guard against overlapping or stale loads.
- Every public function keeps a comment saying when it is called.

### Step 5 — UI mapping (layouts unchanged)
| Button | When |
|---|---|
| Hidden | `!hasBreak` |
| Amber | `canStart` |
| "End · HH:mm" *(CL-13: "End · mm:ss" left, counting down)* | `canEnd`, time = `breakEndsAt` |
| Red "End · +N" | `canEnd` and past `breakEndsAt` |
| Green "Taken" | every item `done` |
| Grey + next `from` | otherwise |

- "Today's breaks" pills: `now` Open now, `open` On break, `later` Later, `done` Taken, `missed` Missed; `maxTimes` / `taken` can show "1 of 2".
- Header: the item in `open`, else `now`, else the first `later`, else the last `done`; lines from `breakStartedAt`, `breakEndsAt`, `breakMinutesLeft`.
- Timeline: Check In (`checkInAt`), Break started (`breakStartedAt`, only while on break), Check Out (`checkOutAt`).
- Punch chips: the three `require*` flags.
- Team row and screen: unchanged, sample data, `canSeeTeam: true` stand-in.

### Step 6 — Tests
- Rewrite `break_cubit_test`: state mapping, punch success / failure, message toast, reload timer, late ticker.
- New mapping test for `RemoteBreakPunchState` (UTC → local, unknown state).
- Adjust `break_menu_sheet_test`, `break_mini_card_test`, `home_break_timeline_test` to the new entity.
- Remove `remote_break_timeline_response_test` and the `day_step` ordering tests.

### Step 7 — Spec
- Add `api-contracts.md` (keys only).
- Update `current-state-codebase-logic-tech.md`, `user-scenarios-rules.md` (R4, R10–R13, R11b, R17), `next-tasks-open-questions.md`; changelog CL-10.
- Close Q1, Q5, Q7, Q10, Q11; Q4 stays (team stand-in).

## 5. Open questions (not guessed)

| # | Question | To |
|---|---|---|
| A1 | `breakOpen`: on a break now, or a break time open now? | Backend |
| A2 | Doc says `InsertPunchFromDashboard … No Face Required` (JSON); Postman has `InsertBreakPunch` multipart and the state has `requireFace`. Plan uses `InsertBreakPunch` multipart — confirm | Backend |
| A3 | Time zone of `from` / `to` ("HH:mm", no zone) while timestamps are UTC — company local time? Needed for the reload timer | Backend |
| A4 | Are `startMessage` / `endMessage` / `message` in the request's `langId`? | Backend |
| A5 | Does `remainingTime` mean anything for a break punch? | Backend |
| A6 | `breaks[]` has no `id`: the server picks which break `brk_s` / `brk_e` applies to? | Backend |
| A7 | `distance` when the user is outside every geofence and `requireLocation` is false (plan: `null`) | Backend |
| A8 | `requireFace` true but the company's face-match setting (`AppConfig.isShowFaceMatch`) off: take a photo without a local match, or follow the API flag only? | Product |
