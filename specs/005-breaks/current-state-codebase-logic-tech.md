# 005 Breaks — Current state: codebase, logic, tech (LOW-LEVEL)

> **Doc v0.7 · 2026-12-10 · synced to changelog CL-9**
> Code in `~/StudioProjects/talentlink`, branch `feature/shift-break-violation`, 2026-11-29 (committed).
> Audience: an AI or dev working on this feature cold. Rules (R1–R23): [user-scenarios-rules.md](user-scenarios-rules.md).

All paths are relative to `lib/src/`.

## 0. What is built

| Piece | Path | Notes |
|---|---|---|
| Entities | `domain/entities/breaks/break_today.dart` | `BreakToday` (rule + list), `BreakAllowance` (one break: window, fixed / flexible, status, start, end, `due`, `windowAt`, `nextWindowChange`), `BreakWindow` (notOpen / open / closed), `BreakStatus` (notStarted / onBreak / taken), `BreakPunchCheck`, `TeamBreakMember`, `TeamBreakStatus` |
| Remote models | `data/sources/remote/talent_link_hr/breaks/model/remote_break_today_response.dart`; `remote_break_timeline_response.dart` | `RemoteBreakToday` / `RemoteBreakAllowance`, hand-written `fromJson` + `mapToDomain` (breaks sorted by `from`). `RemoteDayStep` (`listToDomain(json, now)`): one timeline step, type by name (unknown left out), time read with `DayStep.parseTime`, API order kept. The class comments hold the JSON shapes (§3) |
| Repository + use cases | `domain/repositories/breaks/breaks_repository.dart`; `domain/usecase/breaks/`: `get_break_today_use_case.dart`, `start_break_use_case.dart` (`call(breakId)`), `end_break_use_case.dart` (`call(breakId)`), `get_team_breaks_use_case.dart`, `get_break_timeline_use_case.dart` | `BreaksRepository.getTimeline()` → `List<DayStep>` |
| Sample data | `data/repositories/breaks/fake_breaks_repository.dart` | **Lazy singleton** in `di/repository_injector.dart`, so a started break survives a Home rebuild. Default: a **fixed break 10:00 – 10:15** and a **flexible 15 min break within 14:00 – 16:00**, at the same times every day; outside them Start is off. `FakeBreaksRepository(breaks: [...])` takes other JSON. Start / end refuse a break in the wrong state. `getTimeline()` answers as the API would (`RemoteDayStep` JSON) from its `checkIn` (default "09:00") / `checkOut` (default empty) fields and the breaks started in it, ordered with `DayStep.timelineOf`; tests change `checkIn` / `checkOut` as a punch would |
| Cubits | `presentation/blocs/breaks/break_cubit.dart` + `break_state.dart`; `team_breaks_cubit.dart` | §1 |
| Home widgets | `presentation/screens/home/widgets/home_break_widget.dart` (`HomeBreakWidget`: listener, button, mini card, menu, toasts), `break_button_widget.dart`, `break_mini_card_widget.dart` (R11c; `showBreakMiniCard` = `showGeneralDialog` with a clear barrier, placed over the button by a `GlobalKey`; `BlocProvider.value` + `BlocBuilder` so it follows the cubit; also holds the shared `BreakActionButtonWidget`, `BreakTeamRowWidget`, `BreakLinkWidget`), `break_menu_sheet_widget.dart` (R11, the details sheet: `showBreakMenuSheet(cubit, full)`, `enableDrag: false`, its own handle switches half / full; follows the cubit, timeline from `state.timeline`; no team list at full height, only "Open team page" (CL-9)), `break_menu_header_widget.dart` also has `BreakPillWidget` and `BreakPunchChipsWidget`. Colours, pills and lines of break2 are in `BreakUi` (`pillOf`, `headerLine`, `cardSub`, `iconOf`, `busyLabel`), `break_menu_sheet_widget.dart`, `break_menu_header_widget.dart` (R11a; texts and colours in `BreakUi.window`, `line`, `statusPill`, `checkIcon`), `break_menu_timeline_widget.dart` (R11b; `DayStep` in `domain/entities/breaks/day_step.dart`; `parseTime` reads the API's times, `timelineOf` is only the fake's ordering now. Don't use `formatAttendanceTime`: it ignores AM / PM) | `const HomeBreakWidget()` sits in `check_in_out_widget.dart` after Check out; it takes nothing from Home |
| Team screen | `presentation/screens/breaks/team_breaks_screen.dart`, `widgets/team_break_row_widget.dart`, `widgets/break_ui.dart` (colours, `time()`, punch summary) | Reuses the violations loading / error / empty widgets |
| Toast | `presentation/widgets/app_toast_widget.dart` (`AppToast.show`) | Overlay toast; a new one replaces the old |
| Provider | `presentation/screens/bottom_navigation_bar/bottom_navigation_bar_screen.dart` | `BreakCubit` is provided with the Home tab (`MultiBlocProvider`) |
| Route | `config/routes/routes_manager.dart`: `Routes.teamBreaks` | |
| Strings | `lib/l10n/intl_en.arb`, `intl_ar.arb` | `break*` keys |
| Tests | `test/presentation/blocs/breaks/break_cubit_test.dart` (12); `test/presentation/screens/breaks/break_menu_sheet_test.dart` (16: header, timeline, sheet), `home_break_timeline_test.dart` (1: from the real bar, via "See details": the timeline follows the API, not the bar's times); `test/data/sources/remote/talent_link_hr/breaks/remote_break_timeline_response_test.dart` (2: mapping, unknown type / time), `break_mini_card_test.dart` (6: opens, start / end with spinner and toast, spinner inside the card, reason when not open, See details, tap outside); `test/domain/entities/breaks/day_step_test.dart` (26: time formats, order) | JSON mapping, windows, midnight, due, before the window, End before Start, fixed then flexible, missed window, end after the time, team |

**Stand-ins to remove:**
- `init(canSeeTeam: true)` in `home_break_widget.dart`: use the team permission (Q4).
- The punch: `punchRequired` / `checks` are read and shown, but Start / End **don't run the checks** (Q1).

## 1. How it works

**BreakCubit** (provided with the Home tab; each function is commented with when it is called)

| Function | Called | Does |
|---|---|---|
| `init({canSeeTeam})` | `HomeBreakWidget.initState`, only while the state is `initial` | loads today, the timeline and the team |
| `reload()` | Home's `updateHomeData()`: the Home tab tapped again, the app back from the background; and `home_screen.dart`'s `FaceCompareSuccess` listener after a check in / out | today + timeline + team |
| `start()` | menu "Start break" | updates the windows, then: notice (`notOpenYet` / `windowClosed` / `alreadyTaken`) or the API with `active.id` |
| `end()` | menu "End break" | only when on break; works after the time |
| `tap()` | **nobody** (left from the tap-to-start button) | remove or use |

- `_run` sets `busy` (spinner), calls the API, then on success replaces `today`, updates the windows, shows the notice and reloads the timeline and the team.
- `_loadTimeline()` puts the API's steps in `BreakState.timeline`; a failure keeps the last one.
- `_watchWindows()` computes `windows` (each break's `BreakWindow` now) and sets a `Timer` to the next opening or closing + 1 s, so the button follows the clock (R4). `close()` cancels it.
- The clock is injectable (`now:`) for tests.
- Notices use `noticeCount`: `listenWhen: noticeCount changed`, so the same notice twice still shows and a reload doesn't show it again.

**BreakState getters:** `active` (R10), `canStart` (active not started and open), `canEnd` (on break), `isShown`, `windowOf(b)`, `teamAwayCount`, `teamOverrunCount`.

**HomeBreakWidget:** no parameters. `BlocConsumer` → `BreakButtonWidget`; on tap opens `showBreakMiniCard`, which resolves to start → `start()`, end → `end()`, team → push `Routes.teamBreaks`, details → `showBreakMenuSheet`, which resolves the same way.

**Late back (R11d):** `BreakState.lateMinutes` / `isLate`. The cubit's `_watchLate()` (called from `_watchWindows()`) sets it from the break in progress' `due` and sets a timer for the due time, then each next minute; `close()` cancels it. A grey Start in the card also calls `start()`, which only raises the reason notice. The toast sits 12 px above the bar (`_toastBottom`).

## 2. Window maths (`BreakAllowance`)

- `_windowOn(day)`: `from` and `to` on the date of `day`; `to` moves to the next day when it is not after `from` (R8).
- `windowAt(now)`: open when `now` is inside today's window **or yesterday's** (a window past midnight that opened yesterday); else `notOpen` before `from`, `closed` after.
- `nextWindowChange(now)`: the first of yesterday's end, `from`, `to` that is after `now`.
- `due`: flexible = start + minutes; fixed = the window's end on the start's date (minus a day when started after midnight in a window that opened the day before).

## 3. API (proposed, TBD with backend)

No endpoint exists. The fake repository answers with this shape (`RemoteBreakToday`):

```json
GET today's breaks
{
  "isShown": true,
  "punchRequired": true,
  "punchChecks": ["location", "wifi", "face"],
  "breaks": [
    { "id": 1, "isFlexible": false, "from": "13:00", "to": "13:30", "minutes": 30,
      "status": "notStarted", "startedAt": null, "endedAt": null },
    { "id": 2, "isFlexible": true,  "from": "15:00", "to": "18:00", "minutes": 15,
      "status": "taken", "startedAt": "2026-11-29T15:10:00", "endedAt": "2026-11-29T15:24:00" }
  ]
}
```

- `status`: `notStarted` / `onBreak` / `taken`.
- **Start break** (`breakId` + punch data when required) and **End break** (`breakId` + punch data): answer with today's breaks as above, or an error message when refused (wrong state, outside the window, punch failed).
- **Timeline** (today): a list, first to last, only what happened:
  ```json
  [
    { "type": "checkIn",    "time": "2026-12-10T09:59:00" },
    { "type": "breakStart", "time": "2026-12-10T13:05:00" },
    { "type": "breakEnd",   "time": "2026-12-10T13:28:00" },
    { "type": "checkOut",   "time": "2026-12-10T17:16:00" }
  ]
  ```
  `type`: `checkIn` / `breakStart` / `breakEnd` / `checkOut`. Whether it is its own endpoint or a field of today's breaks is TBD (Q11).
- **Team breaks**: per member `id`, `name`, `status` (`working` / `onBreak` / `overrun` / `taken`), `start`, `end`, `due`, `overrunMinutes`.
- Times: `from` / `to` "HH:mm" in the company's time zone; `startedAt` / `endedAt` ISO 8601 (Q6).

## 4. Constraints

- Follow the app structure (screen → cubit → use case → repository → Retrofit service).
- Home only calls `BreakCubit.reload()`; everything else of the break lives in `HomeBreakWidget` (product owner, 2026-11-29).
- Every public cubit function gets a comment saying when it's called.
- Run the full build_runner, never `--build-filter`. The remote model is hand-written to avoid build_runner while the shape may change; switch to `json_serializable` once the API is fixed.
