# 005 Breaks — Current state: codebase, logic, tech (LOW-LEVEL)

> **Doc v0.15 · 2026-12-24 · synced to changelog CL-19**
> Code in `~/StudioProjects/talentlink`, branch `feature/shift-break-violation`, committed up to `8d06f83c`; the on-break countdown not committed.
> Audience: an AI or dev working on this feature cold. Rules (R1–R23): [user-scenarios-rules.md](user-scenarios-rules.md). API: [api-contracts.md](api-contracts.md); plan: [api-integration-plan.md](api-integration-plan.md).

All paths are relative to `lib/src/`.

## 0. What is built

| Piece | Path | Notes |
|---|---|---|
| Entities | `domain/entities/breaks/break_today.dart` | `BreakToday` mirrors `GetBreakPunchState` (`hasBreak`, `canStart`, `canEnd`, messages, `breakStartedAt` / `breakEndsAt`, `require*`, `checkInAt` / `checkOutAt`, `breaks`, `timelineSteps` (the server's `timeline`, CL-15)); getters `checks`, `needsPunch`, `current` (R10), `isAllDone`, `timeline` (R11b). `BreakItem` (one break: `from`, `to`, `minutes`, `isFixed`, `maxTimes`, `taken`, `state`), `BreakItemState` (`done` / `open` = on it now / `now` = can start / `later` / `missed`), `BreakPunchCheck`, `TeamBreakMember`, `TeamBreakStatus`. `day_step.dart`: `DayStep(type, at, label, minutes)`, `DayStepType` (checkIn / breakStart / breakEnd / checkOut / other) |
| API service | `data/sources/remote/talent_link_hr/breaks/breaks_api_service.dart` | Retrofit: `getBreakPunchState`, `insertBreakPunch` (multipart, like check in). Keys in `data/sources/remote/api_keys.dart` |
| Remote models | `data/sources/remote/talent_link_hr/breaks/model/remote_break_punch_state.dart` | `RemoteBreakPunchState` + `RemoteBreakItem`, json_serializable. `mapToDomain()`: UTC → local (a time without a zone is read as UTC), unknown `state` → `later`. The punch reuses `InsertPunchFromDashboard` (+ `distance`, sent only when set) and `RemotePunchFromDashboard` (+ `employeeName`) |
| Repository + use cases | `domain/repositories/breaks/breaks_repository.dart` (`getState`, `punch(data, file)`, `getTeamBreaks`); `data/repositories/breaks/breaks_repository_implementation.dart` (factory in `di/repository_injector.dart`); `domain/usecase/breaks/`: `get_break_state_use_case.dart`, `insert_break_punch_use_case.dart` (`start = 'brk_s'`, `end = 'brk_e'`), `get_team_breaks_use_case.dart` | Success = `success && statusCode == 200`, else `DataFailed(responseMessage)` |
| Team break status | `BreaksRepositoryImplementation.getTeamBreaks()` calls `ShiftsApiService.getMyTeamAttendance` (today) and maps `members` with `teamBreaksOf` (CL-16): `onBreak` → onBreak, else `checkOutAt` → checkedOut, else `checkInAt` → working, else notIn. `TeamBreakMember` gets `checkInAt` / `checkOutAt`; `TeamBreakStatus` gets `checkedOut`, `notIn`. `sample_team_breaks.dart` is left for `BreaksStubRepository` (demo / tests) | No break times per member (Q14) |
| Stub (testing) | `data/repositories/breaks/breaks_stub_repository.dart`: demo answers, no network. **The break use cases are bound to it** in `di/use_case_injector.dart` (TODO, remove before release). Demo breaks: edit `demoFixed` / `demoFlexible` (`DemoBreakConfig(startsInMinutes, windowMinutes, breakMinutes)`, from app start), then hot restart | |
| Cubits | `presentation/blocs/breaks/break_cubit.dart` + `break_state.dart` + `break_refresh_schedule.dart` (pure refresh-time helpers); `team_breaks_cubit.dart`; status: `domain/entities/breaks/break_status.dart` | §1 |
| Home widgets | `presentation/screens/home/widgets/home_break_widget.dart` (`HomeBreakWidget`: listener, button, mini card, menu, toasts), `break_button_widget.dart`, `break_mini_card_widget.dart` (R11c; also `BreakActionButtonWidget`, `BreakTeamRowWidget`, `BreakLinkWidget`), `break_menu_sheet_widget.dart` (R11), `break_menu_header_widget.dart` (R11a; `BreakPillWidget`, `BreakPunchChipsWidget`), `break_menu_timeline_widget.dart` (R11b). Texts and colours in `screens/breaks/widgets/break_ui.dart` (`pillOf`, `headerLine`, `cardSub`, `iconOf`, `busyLabel`, `whyNotStart`, `window`, `line`, `punchSummary`) | `const HomeBreakWidget()` sits in `check_in_out_widget.dart` after Check out; it takes nothing from Home |
| Team screen | `presentation/screens/breaks/team_breaks_screen.dart`, `widgets/team_break_row_widget.dart` | Reuses the violations loading / error / empty widgets |
| Punch checks (R17) | `presentation/screens/home/widgets/break_punch_helper.dart` (`runBreakPunchChecks`, `typedef BreakChecks`); `domain/entities/breaks/break_punch_data.dart` (`BreakPunchData`: lat / long, `distance`, Wi-Fi name / BSSID / IP, photo). Shared with check in: `lib/faceNet_Ai/face_compare_attendance/service/attendance_location_helper.dart` (`AttendanceLocationHelper.prepareLocationData`, `checkWifiMatch`, `hasCachedImage`; moved from `home_screen.dart`), `GeofenceResult.distance`, `FaceCompareCubit.performFaceMatch(file, onError:)` | §1 |
| Toast | `presentation/widgets/app_toast_widget.dart` (`AppToast.show`) | |
| Provider | `presentation/screens/bottom_navigation_bar/bottom_navigation_bar_screen.dart` | `BreakCubit` with the Home tab |
| Route | `config/routes/routes_manager.dart`: `Routes.teamBreaks` | |
| Strings | `lib/l10n/intl_en.arb`, `intl_ar.arb` | `break*` keys; none added for the API |
| Tests | `test/helpers/fake_breaks_repository.dart` (the fake, tests only: `state` JSON, `afterPunch`, `punchError`, `stateError`, `delay`; `breakCubitOn(repo)`; `sampleResponseJson()` / `sampleResponse()` = the spec's sample); `test/data/sources/remote/talent_link_hr/breaks/remote_break_punch_state_test.dart` (9); `test/domain/entities/breaks/break_status_test.dart` (11); `test/presentation/blocs/breaks/break_cubit_test.dart` (23, the refresh timer on `fake_async`), `break_refresh_schedule_test.dart` (15); `test/presentation/screens/breaks/break_menu_sheet_test.dart` (17), `break_mini_card_test.dart` (14), `home_break_timeline_test.dart` (1), `break_countdown_widget_test.dart` (6). Helpers: `punchVia(cubit, isStart:, data:)`, `passChecks` | 97 |

**Stand-ins to remove:**
- `home_break_widget.dart` uses the team attendance permission, id 6165 (CL-18; to confirm, Q4).

## 1. How it works

**BreakCubit** (each function is commented with when it is called)

| Function | Called | Does |
|---|---|---|
| `init({canSeeTeam})` | `HomeBreakWidget.initState`, only while the state is `initial` | loads the state and the team |
| `reload()` | Home's `updateHomeData()`: Home tab opened from another tab (a tap on Home while Home is open does nothing: the nav `BlocConsumer`'s `listenWhen` only runs on a tab change), app back from background on the Home tab. Not after a check in / out (that calls `fetch()`, CL-17), not on resume on another tab, not back from the violations list (`updateHomeData(reloadBreak: false)`) (user, 2026-12-13) | `fetch()` + team |
| `fetch()` | `reload()`, the refresh timer, after a break punch, and after a check in / check out succeeds on Home (CL-17): the `FaceCompareCubit` listener in `home_screen.dart`, on `FaceCompareSuccessBulk` (sent once the server saved it) or a fully matched `FaceCompareSuccess`. Not on a failed or refused check in / out. Not on "See details" (tried in CL-15, taken out, CL-16) | state only. No guard against loads at the same time (removed, user 2026-12-13) |
| `beginPunch({isStart})` | first on "Start break" / "End break" in the mini card or the sheet (`HomeBreakWidget._punch`) | `!canStart` / `!canEnd` → `refused` notice with `startMessage` / `endMessage`, returns false; else busy (button "Checking…"), returns true |
| `cancelPunch({failure})` | the checks stopped (user closed a permission / the camera, or a check failed) | busy none; with `failure` a `failed` notice with it |
| `punch({isStart, data})` | the checks passed | `InsertBreakPunch` (`brk_s` / `brk_e`) with `fingerPrintNo` and `data` (+ photo), reload the state (success or not), then `started` / `ended` with the server's `message`, or `failed` with `responseMessage`. Ignored unless `beginPunch` for the same action is in progress |

**Punch checks** (`runBreakPunchChecks(context, today, onError:)`, R17), returns `BreakPunchData` or null:
1. Location permission when `requireLocation` or `requireWifi`; camera permission when `requireFace`. Refused → null.
2. `AttendanceLocationHelper.prepareLocationData` starts (position, geofence, Wi-Fi match) while the camera is open.
3. `requireFace`: no saved reference photo → `onError(referenceImageNotFoundMessage)`; camera `Routes.cameraWithLiveness` / `Routes.camera` by `AppConfig.isAllowLiveness`; closed → null.
4. Outside the geofence (`requireLocation`) → `showNotMatchDialog(1)`; Wi-Fi not matched (`requireWifi`) → `showNotMatchDialog(3)`.
5. Face match only when `AppConfig.isShowFaceMatch` (A8): no match → `showNotMatchDialog(2)`; couldn't compare → `onError(reason)`.
6. `NetworkService().getContext()` → Wi-Fi name, BSSID, IP. Any exception → `onError(breakActionFailed)`.

- **Stale reloads / overlapping loads:** not guarded for now (`_punchCount` and `_fetching` removed, user 2026-12-13): an answer asked before a punch and arriving after it can show the old state until the next load.
- **Status:** each good load sets `breakStatus` = `resolveBreakStatus(today, now)` (`domain/entities/breaks/break_status.dart`), first match wins: `hidden` (`!hasBreak`) → `late` (on break and now > `breakEndsAt`) → `onBreak` → `available` (`canStart`) → `notAvailable`. On break = `breakOpen || canEnd` (A1 open). The widgets switch on it.
- **Refresh timer (R4):** one `Timer` (`_refreshTimer`), set again after each good load from `nextBreakRefreshDelay(today, status, now)` (`presentation/blocs/breaks/break_refresh_schedule.dart`, pure): not available → the next `from` today of a break not used up (none → no timer, no rollover to tomorrow); available → the `to` of the break time open now; on break → the earlier of `breakEndsAt` (else now + `breakMinutesLeft`) and that `to`; late / hidden → none. + 2 s buffer, at least 5 s. `close()` cancels it.
- **Failed load:** nothing is done (user, 2026-12-13): no toast, no retry, no timer; the last state stays (a failed first load: `failure`, nothing shows). The next reload / resume / punch asks again.
- **Late minutes (R11d):** no longer in the state. `BreakCountdownWidget` (`home/widgets/break_countdown_widget.dart`) repaints "End · +N" and the sheet card's "+N min late" every second from `breakEndsAt - now`; the cubit doesn't emit for them. On break → late comes from the refresh timer at `breakEndsAt` + 2 s.
- Notices: `notice` + `noticeMessage` (server text, empty → the app's own) + `noticeCount` (`listenWhen` on it).
- The clock is injectable (`now:`) for tests.

**BreakState getters:** `isShown` (`breakStatus != hidden`), `canStart`, `canEnd` (server flags, for `beginPunch`), `isLate` (`breakStatus == late`), `active` (`today.current`), `isAllDone` (every break `done` or `taken ≥ maxTimes`), `timeline`, team counts.

**Button (plan step 5)** (`BreakButtonWidget(state:, onTap:)`, reads everything from `BreakState`), by `breakStatus`: hidden → nothing; spinner while busy; late → red "End · +N"; on break → amber "End · mm:ss", counting down to `breakEndsAt` (`BreakCountdownWidget`, `BreakUi.mmss`, string `breakEndIn`; "00:00" in the ~2 s before the reload turns it late); available → amber outline; not available → green "Taken" when `isAllDone`, else grey with the next `later` break's `from` under it.

## 2. Window maths

None on the phone any more: the server sends each break's `state` and `canStart` / `canEnd`. The phone only works out the status, the refresh time and the late minutes (§1).

## 3. API

See [api-contracts.md](api-contracts.md). Not checked against a real response yet (plan §0).

## 4. Constraints

- Follow the app structure (screen → cubit → use case → repository → Retrofit service).
- Home only calls `BreakCubit.reload()`, from `updateHomeData()`, and `BreakCubit.fetch()` after a check in / out (CL-17); everything else of the break lives in `HomeBreakWidget` (product owner, 2026-11-29).
- Every public cubit function gets a comment saying when it's called.
- Run the full build_runner, never `--build-filter`.
- The project is on Dart 3.3: json_serializable's `includeIfNull: false` doesn't build (it writes `?value`, Dart 3.8).
