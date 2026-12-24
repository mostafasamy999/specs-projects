# 005 Breaks: Changelog

## Latest status (2026-12-24)

| | |
|---|---|
| Spec version | **v0.15** |
| Latest entry | **CL-19**: an answer the app can't read is an error (not committed). CL-18: Team break status needs the team attendance permission (`bcdd81f4`) |
| App code | branch `feature/shift-break-violation`. The app uses the real API: `BreaksRepositoryImplementation` is bound in `repository_injector.dart` (checked 2026-12-17); `BreaksStubRepository` is demo / tests. CL-15 committed (`5beb0584`) without the "See details" reload. CL-16 committed (`2fbd5bf6`). CL-17 not committed |
| QA | 2026-12-24: 104 break tests pass, 1 fails as before ("no timeline when nothing happened", see CL-15). Full suite last run (before the countdown): 1236 pass, 5 skipped, 37 fail (36 outside breaks, as in CL-12, + the stub test, since fixed). Not checked against a real response or on a device. No Maestro flows |

Newest first, using the same entry template as 001.

---

## CL-19 · 2026-12-24 — v0.15 — An answer the app can't read is an error

- **Change:** when the server answers with something the app can't read (a wrong type), the Break button stops spinning and shows the failed toast, and Team break status shows its error card. Before, only network errors were handled, so the loader or the button spun forever.
- **Reason:** user request, 2026-12-24, after the review of 004 – 006.
- **Affected area:** the repositories of 004, 005 and 006: a shared `unreadableAnswer` (`data/repositories/unreadable_answer.dart`) returns a failure with an empty message (the screen's own text) and still reports the error to Crashlytics.
- **QA impact:** new `unreadable_answer_test.dart` (11 tests, the three features, with a fake server). Not checked on a device.

---

## CL-18 · 2026-12-24 — v0.14 — Team break status only for managers

- **Change:** the Team break status row, and the call behind it, need the team attendance permission (id 6165), as My team of 006. It was on for everyone.
- **Reason:** user request, 2026-12-24.
- **Affected area:** R18, Q4. Code: `home_break_widget.dart`.
- **QA impact:** 1 new test (no row without the permission). Break tests pass, except the old "no timeline when nothing happened" (see CL-15). Not checked on a device.

---

## CL-17 · 2026-12-24 — v0.13 — The break state loads again after a check in / out

- **Change:** when a check in / check out succeeds on Home, the app calls `GetBreakPunchState` again (`BreakCubit.fetch()`), so the Break button and "Today's timeline" follow it at once. The call is made after the server saved the punch, not on the tap itself: asked earlier, the answer would not have the new check in / out yet. A failed or refused one (Wi-Fi, geofence, face) doesn't call it. The team is not loaded again.
- **Reason:** user request, 2026-12-24. Reverses part of CL-13, which had taken this reload out.
- **Affected area:** R2, R4, tech doc §1, api-contracts. Code: `home_screen.dart` (the `FaceCompareCubit` listener); comments only in `break_cubit.dart` and `home_break_widget.dart`. No string or model change.
- **QA impact:** break tests: 104 pass, 1 fails as before ("no timeline when nothing happened", see CL-15). No test covers the new call. Not committed; not checked on a device.

---

## CL-16 · 2026-12-17 — v0.12 — Team break status from GetMyTeamAttendance

- **Change:** "Team break status" (screen and the mini card / sheet row) no longer uses sample data. `BreaksRepositoryImplementation.getTeamBreaks()` calls GetMyTeamAttendance for today (the Shifts screen's API) and maps `members`: `onBreak` → On break; else `checkOutAt` → Checked out; else `checkInAt` → Working; else Not checked in. `TeamBreakMember` gets `checkInAt` / `checkOutAt`; `TeamBreakStatus` gets `checkedOut` and `notIn` (ranked after taken). The row shows "Checked in 09:05" under the name when no break times are known, nothing when not checked in. New string `breakTeamNotIn` ("Not checked in" / "لم يسجّل الحضور"); "Checked out" reuses `activityEventCheckedOut`.
- **Reason:** user request, 2026-12-17, after reading the backend PDF "Mobile Attendance Remark APIs" (GetMyTeamAttendance `members[].onBreak`).
- **Also:** the "See details" reload of CL-15 is gone (not in commit `5beb0584`, on the user's choice); its test check was removed and R4 says it does not reload.
- **Affected area:** R4, R19, R20, api-contracts (new section), task 5, new Q14. Code: `breaks_repository_implementation.dart`, `break_today.dart`, `team_breaks_cubit.dart`, `team_break_row_widget.dart`, ARB files.
- **QA impact:** new `team_breaks_mapping_test.dart` (3) and `team_break_row_test.dart` (3), pass. "Overrun" and "Break taken" can't show from the API, so "Team on break · 2 of 5" never adds "· 1 late" (Q14). Not committed; not checked against a real response or on a device.

---

## CL-15 · 2026-12-17 — v0.11 — Today's timeline from the server's `timeline`

- **Change:** `GetBreakPunchState` now sends `timeline[]` (`code`, `name`, `at`, `time`, `minutes`; seen on the test server 2026-12-16). The details sheet's "Today's timeline" shows it, in the server's order, so past breaks' start and end show too. New `RemoteTimelineStep`; `BreakToday.timelineSteps` (null when the server sends none: then the app builds it from `checkInAt`, `breakStartedAt`, `checkOutAt` as before); `DayStep` gets `label` (the server's `name`), `minutes`, and the types `breakEnd` and `other`. Codes: `in`, `out`, `brk_s`, `brk_e` (assumed, Q12) show the app's own text; any other shows the server's `name` with a grey dot. `minutes` > 0 adds "· 15 min". A step with no readable `at` is dropped. New string `breakStepMinutes` ("{minutes} min" / "{minutes} د"). "See details" asked `GetBreakPunchState` again as the sheet opened; taken out before the commit (CL-16).
- **Reason:** user request, 2026-12-16: backend added the timeline; the app built its own and lost finished breaks. Reload on "See details": user request, 2026-12-17, then taken out by the user.
- **Affected area:** R11b, api-contracts (`timeline[]`), Q11, new Q12, Q13. Code: `remote_break_punch_state.dart`, `break_today.dart`, `day_step.dart`, `break_menu_timeline_widget.dart`, ARB files.
- **QA impact:** 2 new mapping tests (the real step, break codes, minutes, an unknown code, a bad `at`; an empty server timeline stays empty) and 1 widget test (Break ended with minutes, an unknown step). Break tests: 87 pass, 2 fail as before this change (`breaks_stub_repository_test` "demo day…", `break_menu_sheet_test` "no timeline when nothing happened": they fail without it too, clock-dependent). Not committed; not checked on a device.

---

## CL-14 · 2026-12-15 — v0.10 — Flexible break shows start, end and times taken in the details sheet

- **Change:** in the details sheet's "Today's breaks", a flexible break's card has a grey row under it (`BreakFlexInfoWidget`, new file `break_flex_info_widget.dart`) with Start (`from`), End (`to`) and Taken (`taken` of `maxTimes`, "1 of 3"; just the count when `maxTimes` is 0). Start / End are left out when the break has no time set. The flexible card's title is now "Flexible · 15 min" (`breakFlexibleShort`), so the times aren't shown twice; the header and fixed breaks are unchanged. No model change: the API already sends `from`, `to`, `maxTimes`, `taken` per break (checked in a 2026-12-14 test-server log).
- **Reason:** user request, 2026-12-15: show maxTimes, start / end and taken from the API in the break sheet for a flex break.
- **Affected area:** the details sheet's "Today's breaks" cards. Strings added: `breakFlexibleShort`, `breakInfoStart`, `breakInfoEnd`, `breakInfoTaken`, `breakTakenOf` (en / ar).
- **QA impact:** `flutter analyze` clean on the changed files. No test added; not checked on a device.

## CL-13 · 2026-12-13 — v0.10 — One break status and a refresh timer that follows it

- **Change:** the break state is handled as one `BreakStatus` (`hidden`, `late`, `onBreak`, `available`, `notAvailable`) from the pure `resolveBreakStatus(today, now)`; the Break button, mini card and details sheet switch on it. `BreakCubit` keeps one refresh timer, set again after each good load to when the status can change (`nextBreakRefreshDelay`, pure, in `break_refresh_schedule.dart`), + 2 s, at least 5 s; a failed load does nothing (no toast, no retry, no timer; the last state stays); no guard against overlapping or stale loads for now (`_fetching` and `_punchCount` removed, user 2026-12-13). The per-minute late ticker and `lateMinutes` are gone: `BreakCountdownWidget` repaints "End · +N" and "+N min late" every second from `breakEndsAt - now`. Fewer refetch triggers (user, 2026-12-13): none after a check in / out (the `FaceCompareSuccess` listener no longer reloads the break; the sheet's timeline shows a new check in / out at the next load), none on resume on another tab (as before), none back from the violations list (`updateHomeData(reloadBreak: false)`). `BreakButtonWidget` takes the whole `BreakState` (plus `onTap`) instead of `active`, `status`, `due`, `isAllTaken`, `busy`, as `BreakActionButtonWidget` does. `BreaksStubRepository`'s two demo breaks are set by hand in `demoFixed` / `demoFlexible` (`DemoBreakConfig`: minutes from app start, window, break length; whole minutes), and its test uses its own. On break the button counts down "End · 24:59" to `breakEndsAt` (was the due time "End · 13:30"; user, 2026-12-13). A reload on tapping Home while Home is open was added, then taken out of the code (not committed): a tap on the open Home tab still does nothing, as the nav listener only runs on a tab change. Otherwise the same UI: no colour or layout change.
- **Reason:** user request, 2026-12-13: "keep cards but change handling states, make refresh timer at cubit … keep same ui".
- **Affected area:** R4 (refresh time), R11d (late minutes), the on-break button; tech doc §0, §1, §2. One string added: `breakEndIn` ("End · {left}" / "إنهاء · {left}"). `fake_async` added to dev_dependencies (already in the lockfile through `flutter_test`).
- **QA impact:** 97 break tests pass: status rules and order (11), refresh schedule (15), cubit (23: the spec's sample refreshes at 13:00:02, turns available at 13:00 and back at 13:30 on its own, on break turns late at `breakEndsAt` with one emit, one timer at a time, a failed load does nothing, Start / End refetch and reschedule, `close()` leaves no timer), countdown widget (5). `breaks_stub_repository_test` fails because of the uncommitted demo timings in `breaks_stub_repository.dart`, as before this change. Full suite: 1236 pass, 5 skipped, 37 fail (36 outside breaks as in CL-12, + that stub test). Not checked on a device.
- **Decisions:**
  - On break = `breakOpen || canEnd` until A1 is answered (`canEnd` is what the app used; the stub sets both together).
  - Not available looks for the next break only today (no rollover to tomorrow, as before); taken breaks don't count.
  - "Taken" = every break `done` or `taken ≥ maxTimes`. `available` now wins over "Taken" when the server says a break can start.
  - No retry after a failed load (user, 2026-12-13): the next reload, resume or start / end asks again.
  - No guard against overlapping or stale loads for now (user, 2026-12-13): two triggers together send two requests, and an answer asked before a Start / End that arrives after it can show the old state until the next load.
  - No pull-to-refresh added on Home (UI kept as is).

---

## CL-12 · 2026-12-10 — v0.9 — The break punch checks

- **Change:** plan step 3 of [api-integration-plan.md](api-integration-plan.md). Start / End now run the checks the server asks for before `InsertBreakPunch`, reusing check in's pieces: the location permission, the geofence (`requireLocation`), the Wi-Fi (`requireWifi`), the camera and the face (`requireFace`). The punch sends `latitude`, `longitude`, `distance`, `wifiNetworkName`, `ipAddress`, `macAddress` and the face photo. New `runBreakPunchChecks` (`presentation/screens/home/widgets/break_punch_helper.dart`), `BreakPunchData` (domain entity). `BreakCubit.start()` / `end()` replaced by `beginPunch` → checks → `punch(data)` or `cancelPunch`.
- **Check-in code touched, no behaviour change:** `checkWifiMatch`, `_prepareLocationData`, `hasCachedImage` and `_LocationData` moved as is from `home_screen.dart` to `faceNet_Ai/face_compare_attendance/service/attendance_location_helper.dart` (`AttendanceLocationHelper`, `AttendanceLocationData` + `distance`); `GeofenceResult` gets `distance`; `FaceCompareCubit._performFaceMatcha` is now public `performFaceMatch` with an optional `onError`.
- **Reason:** user request, 2026-12-10: "Start Step 3".
- **Affected area:** R17 (now built); tech doc §0, §1. No string added.
- **QA impact:** 57 break tests pass (17 cubit, 9 data, 17 sheet, 13 mini card, 1 timeline): the punch sends what the checks found (photo included); checks stopped send nothing and show no toast; a failed check shows its reason; a second Start / End during the checks does nothing. `runBreakPunchChecks` itself is not unit-tested (GPS, Wi-Fi, camera, face model): **check it on a device**. Full suite: 1198 pass, 5 skipped, the same 36 fail as before.
- **Decisions:**
  - The position is read when `requireLocation` or `requireWifi` (check in's Wi-Fi match is per matched location). No checked location in the company → geofence and Wi-Fi pass, as check in.
  - A failed geofence / face / Wi-Fi shows check in's dialog (`showNotMatchDialog` 1 / 2 / 3); the button goes back, no toast.
  - The user closing a permission or the camera: the button goes back, nothing sent, no toast.
  - No saved reference photo, or the face model can't compare: error toast with check in's text (`referenceImageNotFoundMessage`, or the reason, e.g. "No face detected").
  - `requireFace` with the company's face match off (`AppConfig.isShowFaceMatch`): the photo is taken and sent, no local match (A8, assumed).
  - `performFaceMatch` gets `onError` so a break's face error doesn't go to Home's `FaceCompareError` listener (that would show the attendance error dialog). Check in passes none, so it is unchanged.
  - Wi-Fi name, BSSID and IP are sent with every break punch, as check in does; `distance` only inside a geofence (A7).
  - Not taken from check in: the NTP time check and `compareFace`'s offline save; the server stamps the time and a break punch needs the network.

---

## CL-11 · 2026-12-10 — v0.8 — The app runs on the break API

- **Change:** plan steps 2, 4, 5 and 6 of [api-integration-plan.md](api-integration-plan.md) in one go. `BreakToday` now mirrors `GetBreakPunchState`, with `BreakItem` + `BreakItemState` (`done` / `open` / `now` / `later` / `missed`). `BreaksRepositoryImplementation` calls the API, swapped in DI (a factory). Use cases: `GetBreakStateUseCase`, `InsertBreakPunchUseCase` (`brk_s` / `brk_e`), `GetTeamBreaksUseCase`. `BreakCubit` sends the punch with `fingerPrintNo`, reloads the state after it, shows the server's messages, reloads at the next break time or due time, and ticks the late minutes. The UI reads the server's state; layouts unchanged. New [api-contracts.md](api-contracts.md).
- **Reason:** user request, 2026-12-10: do steps 2, 4, 5, 6 together, since the new entity breaks the old cubit and UI.
- **Affected area:** R1, R2, R4, R10, R11a, R11b, R12, R13, R16, R17; tech doc rewritten. Removed: `BreakAllowance`, `BreakWindow`, `BreakStatus`, the window maths, `RemoteBreakToday`, `RemoteDayStep`, the timeline API, `DayStep.parseTime` / `timelineOf`, the start / end / today / timeline use cases, `tap()`. The fake moved to `test/helpers/` (tests only); team sample data to `sample_team_breaks.dart`.
- **QA impact:** 51 break tests pass (14 cubit, 9 data, 17 sheet, 10 mini card, 1 timeline); `day_step_test` and `remote_break_timeline_response_test` removed. A test caught a real bug, fixed: `breaks ?? const []` made each item `dynamic`, so `mapToDomain()` failed at run time. Not checked against a real response or on a device.
- **Decisions:**
  - Step 3 (punch checks) is left out: Start / End send no location, Wi-Fi, face or `distance` yet, though the button reads "Checking Location, Wi-Fi, Face…" while it runs.
  - The state is reloaded after every punch, failed or not, before the toast.
  - A reload asked before a Start / End and answered after it is dropped (review finding).
  - "Taken" only when every break is `done`; a missed one leaves the button grey "Break" with no time (Q7, product to confirm).
  - A taken break's card has no times and its header line reads "Break taken": the API sends no start / end per break. The timeline shows only check in, the break in progress' start, and check out.
  - Toasts use the server's text; when it sends none, the app's own strings. No string added.
  - A UTC time sent without a zone is read as UTC.

---

## CL-10 · 2026-12-10 — v0.7 — API integration step 1: the data layer

- **Change:** step 1 of [api-integration-plan.md](api-integration-plan.md): the two API keys (`getBreakPunchState`, `insertBreakPunch`), a Retrofit `BreaksApiService`, and the json_serializable models `RemoteBreakPunchState` + `RemoteBreakItem` for the backend contract (plan §2). `InsertPunchFromDashboard` gets `distance` and `RemotePunchFromDashboard` gets `employeeName`, both reused by the break punch.
- **Reason:** user request, 2026-12-10: start the API integration.
- **Affected area:** data layer only. Nothing calls the new service yet; the app still runs on `FakeBreaksRepository`. No rule, screen or string change.
- **QA impact:** new `test/data/sources/remote/talent_link_hr/breaks/remote_break_punch_state_test.dart`, 7 tests pass: the contract parses (a whole number sent as `12.0` too), check in's request JSON has the same keys as before, `distance` and `employeeName` read and write. Not checked against a real response (plan §0 still open).
- **Decisions:**
  - `BreaksRepositoryImpl` and the DI swap move from step 1 to step 2: the repository returns the new break entity, and swapping now would feed the current cubit an API it can't read.
  - `RemoteBreakToday` / `RemoteBreakAllowance` are not removed yet: the fake and the current UI still use them. They go in step 2 with the fake.
  - `distance` is left out of the JSON when null, so check in sends what it did. Done by hand in `toJson()`: json_serializable's `includeIfNull: false` writes `?value`, which needs Dart 3.8, and the project is on 3.3.
  - The `RemoteBreakPunchState` → entity mapping (UTC → local, unknown `state` → `later`) comes with the entity in step 2.

---

## CL-9 · 2026-12-10 — v0.7 — No team list in the full details sheet

- **Change:** the full details sheet no longer shows "TEAM BREAK STATUS", its "2 of 5 · 1 late" pill and the team rows. A manager still has "Open team page ›", which opens the team screen with the list. The half sheet's Team break status row and the mini card's are unchanged.
- **Reason:** user request, 2026-12-10: the list repeats what "Open team page" just below it shows.
- **Affected area:** layout, R11. `break_menu_sheet_widget.dart` (`_buildTeam` removed). No string or API change.
- **QA impact:** `break_menu_sheet_test.dart` "full" now expects no "TEAM BREAK STATUS" and one "Open team page". Not checked on a device.
- **Decisions:**
  - The team count pill went with the list; the count is still on the half sheet's row and in the mini card.

---

## CL-8 · 2026-12-10 — v0.7 — The timeline comes from the timeline API

- **Change:** "Today's timeline" in the details sheet no longer reads Home's check in / check out. A timeline API (check in, each break's start and end, check out) answers it, and `HomeBreakWidget` takes no parameters. The timeline loads with the break, after each Start / End, and after a check in / check out on Home.
- **Reason:** user request, 2026-12-10: the widget must not depend on Home's check in / out; a timeline API will return check in, check out and the breaks.
- **Affected area:** R2, R11b, tech §0, §1, §3, Q10, new Q11. New `remote_break_timeline_response.dart` (`RemoteDayStep`), `get_break_timeline_use_case.dart`, `BreaksRepository.getTimeline()`, `BreakState.timeline`; `FakeBreaksRepository` answers it from its `checkIn` / `checkOut` fields; `showBreakMenuSheet` and `HomeBreakWidget` lose `checkInTime` / `checkOutTime`; `check_in_out_widget.dart`, `home_screen.dart` (reload after a punch), DI. No string change. The API shape is a proposal.
- **QA impact:** `home_break_timeline_test.dart` now changes the fake's check in / out and reloads, and checks the bar's own time is not used; 2 new mapping tests. Not checked on a device.
- **Decisions:**
  - The app keeps the API's order; `DayStep.timelineOf` stays only for the fake to order its answer.
  - Times go through `DayStep.parseTime`, so ISO, "9:59 AM" and "17:16:21" all work until Q10 is answered.
  - A failed timeline load keeps the last one; it shows no error.
  - Built as its own call, not a field of today's breaks (Q11).
  - The fake checks in at 09:00 by default, so the sample sheet has a timeline.

---

## CL-7 · 2026-12-09 — v0.6 — Button, mini card and details sheet follow break2

- **Change:**
  - **Button:** 106 wide, the break2 colours; grey with the next opening time under "Break"; amber ring on break; new red "End · +12" with a red ring once late.
  - **Mini card:** pills "Open now" (blue) and "Late back" (red), line "Open now · until 13:30" / "was due 13:30", the Team break status row, "Checking Location, Wi-Fi, Face…" while starting.
  - **Details sheet:** replaces the three-row menu. It has a handle and two heights; at full it adds the punch, "Today's breaks" (a card per break) and the team list. "See details" opens it at full height.
  - **Toasts:** "Break started · 13:05 · back by 13:30"; "Break ended · 13:42 · 12 min late" when late.
  - The team pill says "1 late" instead of "1 overrun".
- **Reason:** user request, 2026-12-09: follow `preview-talentlink/feature/break2.html`, and keep to its button design.
- **Affected area:** layout, R3, R11, R11c, new R11d, toasts. `break_button_widget.dart`, `break_mini_card_widget.dart`, `break_menu_sheet_widget.dart` (rewritten), `break_menu_header_widget.dart`, `home_break_widget.dart`, `break_ui.dart`, `break_cubit.dart` / `break_state.dart` (`lateMinutes`), `team_break_row_widget.dart` (the pill wraps with large text instead of overflowing). 18 new strings in English and Arabic; `breakStarted` gets a `due` placeholder. No API change.
- **QA impact:** `break_menu_sheet_test.dart`'s sheet tests rewritten for the new sheet (5); 2 new mini card tests (team row, grey button with the time, late). Rendered headless (EN): button, card open / late, sheet full. Not checked on a device or in Arabic.
- **Decisions:**
  - The button keeps the bar's 50 px height (break2 is 60 px with taller Check in / out); its content scales down to fit.
  - The green "Taken" button stays for a day with every break taken; break2 has no such state.
  - A break whose time passed without a start is "Missed" (grey) in "Today's breaks" (Q7 still open).
  - The timeline keeps its current look; break2's is plainer.
  - The removed debug `print`s in `break_button_widget.dart` are not put back.

---

## CL-6 · 2026-12-09 — v0.5 — The Break mini card (design A6c)

- **Change:** a tap on the Break button opens a small card just above it instead of the menu: the current break's header (no punch), one button (Start break / End break / grey Start break / spinner) and "See details", which opens the menu as before. Start / End close the card; the button shows "Starting…" / "Ending…" and a toast tells how it went.
- **Reason:** user request, 2026-12-09: design A6c "Mini card + details" picked from the shortlist in `preview-talentlink/feature/break.html`.
- **Affected area:** R3, new R11c, layout. New `break_mini_card_widget.dart`; `home_break_widget.dart` (tap → card, a `GlobalKey` on the button); `break_menu_header_widget.dart` (`showPunch`, default on); new string `breakSeeDetails` (English and Arabic). Cubit, repository and menu unchanged. No API change.
- **QA impact:** 6 new tests (`break_mini_card_test.dart`); `home_break_timeline_test.dart` now opens the menu through "See details". Not checked on a device: check the card's place and arrow in English and Arabic, and on a small phone.
- **Decisions:**
  - A grey Start still closes the card and calls `start()`, which shows the reason toast, so the reason isn't hidden behind the card.
  - End is red once past the due time (design "late"); there is no "Late back" pill yet.
  - The punch chips stay in the menu only, as in the design.

---

## CL-5 · 2026-12-01 — v0.4 — Sample breaks at set times

- **Change:** the sample breaks are a fixed one 10:00 – 10:15 and a flexible 15 min one within 14:00 – 16:00. They used to follow the clock of when the app started. No rule changes.
- **Reason:** user request, 2026-12-01.
- **Affected area:** `fake_breaks_repository.dart`; tech §1.
- **QA impact:** 1 new test (what is open at each edge, and when each is due back); `home_break_timeline_test.dart` has its own break, open all day. To try Start on a device, use the app in those times.

---

## CL-4 · 2026-12-01 — v0.4 — The timeline is check in, breaks and check out

- **Change:** "Today's timeline" lists what happened: check in, each break's start and end, check out. A step that hasn't happened is hidden. It replaces CL-3's one step per break (never committed), so its "Missed" and "Not started" steps are gone.
- **Reason:** user request, 2026-12-01. It answers what "today's timeline" meant in CL-3.
- **Affected area:** R11b, S2b, Q7, new Q10. New `day_step.dart`; `break_menu_timeline_widget.dart`, `break_menu_sheet_widget.dart`, `home_break_widget.dart`, `check_in_out_widget.dart`. CL-3's `BreakToday.timeline`, `BreakUi.timelineStep` and `breakStatusMissed` are removed; new strings `breakStepStarted` and `breakStepEnded` (English and Arabic). No API change: it uses Home's times.
- **QA impact:** 27 new tests in 2 files; CL-3's timeline tests are replaced. Not checked on a device: check real punches, in English and Arabic.
- **Decisions:**
  - The order is by time, not check in first and check out last.
  - Times are HH:mm (R23), although the bar shows the server's "9:59 AM".
  - One check in and one check out: Home has no others (Q10).

---

## CL-3 · 2026-12-01 — v0.3 — Today's timeline in the menu

- **Change:** under its rows, the break menu shows "Today's timeline": each break of today with its status.
- **Reason:** user request, 2026-12-01. The prototype has no timeline in the break menu; it follows the violation details' one.
- **Affected area:** new R11b, S2b, Q7. New `break_menu_timeline_widget.dart`; `BreakToday.timeline`, `BreakUi.timelineStep`, `break_menu_sheet_widget.dart`; 2 strings (`breakTimeline`, `breakStatusMissed`) in English and Arabic. No API change.
- **QA impact:** 13 new tests. Not checked on a device.
- **Decisions:**
  - "Today's timeline" is read as today's **breaks**, not the day's check in / check out.
  - A missed break shows "Missed" in red (assumed, Q7). The button is unchanged.
  - The order is by the actual start, as a flexible break can start after a later one.

---

## CL-2 · 2026-12-01 — v0.2 — The menu's header is back

- **Change:** the break menu has its first header again (app commit `60feba19`, removed in `1fb92071`): icon, title, type and time, status, a line about the break, and the punch checks. It is adapted to several breaks a day.
- **Reason:** user request, 2026-12-01. It replaces the product owner's "only the three actions" (2026-11-29).
- **Affected area:** R3, R11, new R11a, S2a, Q7. New `break_menu_header_widget.dart`; `break_menu_sheet_widget.dart` (scrolls, no half screen limit), `BreakUi`, `BreakAllowance.hasTime`; 9 strings in English and Arabic, generated with `intl_utils`.
- **QA impact:** 12 new tests. Not checked on a device.
- **Decisions:**
  - The header is about the break Start / End act on, else the last one that ended.
  - "Check in first…" is not back: breaks don't depend on check in (R9).
  - A flexible break shows its own window, not "within shift" / "before 15:00".
  - "Taken" uses the button's string (`breakTakenShort`), so in Arabic it is "تمت" and not the old "تم أخذها".
  - The status pill and the punch checks wrap with large text; the first version overflowed.

---

## CL-1 · 2026-11-29 — v0.1 — First spec, written from the built code

- **Change:** new spec for the Break button, its menu, the toasts and Team break status. Written after the code, from the code and the product owner's requests of 2026-11-29:
  - breaks depend on each break's own time, not on check in / check out; Start only inside the time, End only after Start;
  - fake data is a list of break allowances, each fixed or flexible with its times, until the API exists;
  - the menu shows only the three actions, keeping the grey line under each;
  - the listener, button and menu live in `HomeBreakWidget`; Home only calls `reload()`.
- **Reason:** the feature was built without a spec; the specs README says the spec comes first, so this records the rules as built and the open questions.
- **Affected area:** all of 005.
- **QA impact:** 11 unit tests. No device check.
- **Decisions:**
  - Several breaks a day, each fixed or flexible (R5 – R7); windows past midnight (R8).
  - The button follows the clock with a timer (R4).
  - End always works after Start, even late (R14).
  - The API shape in tech §3 is a **proposal**, not agreed with backend.
  - Code review findings and open questions Q1 – Q9 are in [next-tasks-open-questions.md](next-tasks-open-questions.md).
