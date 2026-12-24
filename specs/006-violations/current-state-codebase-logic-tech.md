# 006 Attendance violations — Current state: codebase, logic, tech (LOW-LEVEL)

> **Doc v0.21 · 2026-12-24 · synced to changelog CL-33**
> Code in `~/StudioProjects/talentlink`, branch `feature/shift-break-violation`, 2026-12-17 (CL-23 not committed; CL-22 committed at `97ee98fa`; CL-21 and earlier not committed).
> Audience: an AI or dev working on this feature cold. Rules (R1–R33): [user-scenarios-rules.md](user-scenarios-rules.md). The API: [api-contracts.md](api-contracts.md); how it was connected: [api-integration-plan.md](api-integration-plan.md).

All paths are relative to `lib/src/`. A `Q…` comment in the code marks a guess or a stand-in; search for it.

## 0. What is built

| Piece | Path | Notes |
|---|---|---|
| API | `data/sources/remote/api_keys.dart`; `data/sources/remote/talent_link_hr/violations/`: `violations_api_service.dart` (Retrofit), `request/` (4), `model/` (4) | DTOs all nullable, `mapToDomain()` at the end of each model file. `GetViolationsRequest.toJson` drops nulls (`includeIfNull: false` needs Dart 3.8) |
| Real repository | `data/repositories/violations/violations_repository_implementation.dart` | Registered (factory) in `di/repository_injector.dart`. Success = `success && statusCode == 200`, else `DataFailed(responseMessage)`. Maps a decision to `count` / `newDuration` (Q16), the opposite `count` for overtime (CL-24) |
| Sample data | `data/repositories/violations/fake_violations_repository.dart` | **Tests only.** Same contract: pages, the status filter and the counts (`all` = the whole scope), partial `decide`, refuses a remark once decided, a `delay`. Own 1 – 5 (one per status), team 11 – 16 (11, 14, 15, 16 remarked; 15 no minutes; 12 initial; 13 approved). 11 has two files; 2, 3, 11, 13 a history step |
| Entities | `domain/entities/violations/`: `attendance_violation.dart` (`AttendanceViolation`, `ViolationStatus`, `ViolationDecision`), `violations_page.dart`, `violation_details.dart` (+ `ViolationHistoryStep`), `violation_decisions.dart` (`ViolationDecisionItem`, `ViolationDecisionsResult`, `ViolationDecisionFailure`) | Equatable. `id` is the API's `attendanceTypeId` (int) |
| Repository + use cases | `domain/repositories/violations/violations_repository.dart`; `domain/usecase/violations/`: `get_violations_use_case.dart`, `get_violation_details_use_case.dart`, `send_violation_remark_use_case.dart`, `decide_violations_use_case.dart` (one and several) | |
| Cubits | `presentation/blocs/violations/`: `violations_summary_cubit.dart` (Home card), `violations_cubit.dart` + `violations_state.dart` (list, pages, select mode), `violation_details_cubit.dart` + `violation_details_state.dart` | §1 |
| Home | `presentation/screens/home/widgets/home_violations_card_widget.dart`, `violations_card_widget.dart` | As before; the team permission is real (Q2) |
| List screen | `presentation/screens/violations/violations_screen.dart`, `violations_args.dart` | Listener, navigation, bulk sheet, snack bars (incl. partial), back in select mode |
| Details screen | `presentation/screens/violations/violation_details_screen.dart` | Gets the violation in `ViolationDetailsArgs`; pops with `true` after a save (`isDone`) |
| Widgets | `presentation/screens/violations/widgets/` | New `violations_load_more_widget.dart` (the end of a list with more pages). `violation_ui.dart`: `typeLabel` = `kindName`, `typeIcon(code)` with a default, `pillText` = `statusText`, `hint` from the turn getters. `violation_timeline_widget.dart` draws `ViolationHistoryStep`s |
| Decision words (CL-25) | `widgets/violation_decision_labels.dart` | `ViolationCase.of(v)` (`overtime` when `isOvertime`, else `remarked` when `hasExcuse`, else `withoutRemark`); `ViolationDecisionLabels(list, s)`: `button(decision)`, `done(decision)`, `breakdown`, `main` (the main button, CL-26). `violation_decision_buttons_widget.dart` draws the two buttons in both places. Used by the details, the select bar, the bulk sheet and both screens' snack bars. Text only: the cubits still send approve / reject. `violation_check_box_widget.dart`: the box of a card and of Select all. The cubit's file functions (`addAttachment`, `removeAttachment`) stay, unused by the UI. |
| Routes | `config/routes/routes_manager.dart`: `Routes.violations` (`ViolationsArgs(scope)`), `Routes.violationDetails` (`ViolationDetailsArgs(violation)`) | |
| Strings | `lib/l10n/intl_en.arb`, `intl_ar.arb` | `vio*`; new `vioBulkPartial`, `vioLoadMoreError`; the type, shift and bulk-update strings removed (CL-15) |
| Tests | `test/presentation/blocs/violations/violations_cubits_test.dart` (48), `test/presentation/screens/violations/`: `violation_details_screen_test.dart` (28), `violations_screen_test.dart` (10), `open_violations_test.dart` (5); `test/data/sources/remote/violations/violations_mappers_test.dart` (6) | 97. Status mapping, paging, partial bulk, mappers on the real Postman answers |

**Stand-ins and guesses (search the code for the Q number):**
- Q2: the team permission id 6165 (`RequestTypeId.myTeamAttendance`), in `violations_screen.dart` and `home_violations_card_widget.dart`.
- Q12: several files = the `file` part repeated; a remark with a file was never sent to the server.
- Q15: `AttendanceViolation.canDecide` / `_canRemarkNow` need `managerDecision == null` (R4 stays).
- Q16: Reject = `count: true`; an update = Approve (`count: false`) + `newDuration` (CL-20); a decision from the details always sends `newDuration` (the same minutes when unchanged, Reject too), a bulk one none; `managerDecision: true` = rejected.
- Q30: Home takes `violationCount` / `overtimeCount` as open lines only.
- Q18: overtime rows are shown (CL-24), on a white card with amber marks (CL-25).
- Q19 / Q20: the details, remark and decision bodies send the violation's `attendanceTypeId` (CL-19: an `attendanceId` is not found); the history may be empty (the timeline then hides).
- Q21: no dates sent; no "already decided" error code.
- Q1: the notification `view` code in `request_reference_config.dart`.

## 1. How it works

**AttendanceViolation (one place for the status and the turn)**
- `ViolationStatus { all, waiting, remarked, approved, rejected }`: `all` is the All chip only (CL-22). The enum names are the API's `status` values.
- `status` = the server's `group` (field `group`, CL-22). With none (sample data, `copyWith`): no `managerDecision` → `waiting`, or `remarked` with `hasExcuse`; `false` → `approved`; `true` → `rejected`. `isRejected` = `status == rejected`. No updated status (CL-20): an update is approved with `originalMinutes` set.
- `ViolationDecision`: `approve`, `reject` only.
- `canDecide` = team, server `canDecide` (`serverCanDecide`), **no `managerDecision`** (Q15, R4). `needsMyDecision` = `canDecide && (hasExcuse || isOvertime)`.
- Own: can remark (`_canRemarkNow`) = `canRemark` and `managerDecision` null or rejected (`isRejected`, R16d). `canAddRemark` without `hasExcuse` (the empty form; `showsRemarkForm`, `submitRemark`), `canEditRemark` with it. `needsMyRemark` = `canAddRemark` and not rejected (Home count, red line, tab). `waitsForManager` = `canEditRemark` and not rejected (grey line, "Sent to your manager" banner).
- `copyWith(clearDecision: true)` sets `managerDecision` back to null: the fake repository does it on a remark after a reject, as the server is assumed to (Q25).
- `isClosed` = own: can't remark; team: can't decide. `hasMinutes` = `minutes > 0`.
- `waitingMe` is kept but not used (Q17).

**ViolationsSummaryCubit (Home card)** — `init({canSeeTeam})` once; `reload()` asks one item of mine and (manager) of the team's and reads the counts (CL-27): `needRemark` = min(my `violationCount`, my `waitingCount`), `myOvertime` = my `overtimeCount` (not in `badge`, CL-28), `needDecision` = team `violationCount`, `teamOvertime` = team `overtimeCount`. A list that fails keeps its last numbers.

**ViolationsCubit (list)** — each function is commented with when it is called

| Function | Called | Does |
|---|---|---|
| `init({scope, canSeeTeam})` | screen opens | scope (mine without the permission), loads |
| `setScope(scope)` | My violations / My team | new state (chip All, select mode off), loads |
| `setFilter(status)` | a chip | drops picks the new chip hides (by the loaded cards' `status`, as the bulk bar stays on while loading, CL-23), clears the cards and shows the loader (keeps the counts), then reloads page 1 with `status` (CL-22) |
| `reload()` | Retry, back from the details, after a bulk save | page 1; drops picks no longer decidable. A counter drops an old answer |
| `loadMore()` | the "load more" end shows, its Retry | next page; skips ids already loaded; `loadMoreFailed` on a failure |
| `startSelecting([id])`, `toggle(id)`, `toggleAll()`, `stopSelecting()` | Select / long press, card tap, Select all, Cancel / back | as before, ids are ints |
| `decideSelected(decision, {note})` | confirm in the bulk sheet | approve / reject only; one `decide` call; all saved → notice, select mode ends; some → `partial` (`noticeAbout` of `noticeTotal`), picks stay; none → `failed`; always `await reload()` |

State: `filter` (non-null, starts at `all`), `page`, `statusCounts`, `isLoadingMore`, `loadMoreFailed`. No stored `totalCount` (CL-22): `totalCount` = `countOf(filter) ?? 0`; `hasMore` = `page × 20 < totalCount`; `countOf(status)` = `statusCounts?[status]` (null before the first load = no number). The cubit builds `statusCounts` from the page's flat counts (`_countsOf`: `allCount`, `waitingCount`, `remarkedCount`, `approvedCount`, `rejectedCount`; missing ones are 0). The server's `totalCount` is not used (CL-23). **No status filter in the app** (CL-23): the list shows `items` as the server sends them; `selectable` = the decidable `items`.

`ViolationsPage` (entity): `items`, `allCount`, `violationCount`, `overtimeCount` (CL-27), `waitingCount`, `remarkedCount`, `approvedCount`, `rejectedCount` (CL-23; was `totalCount` + a `statusCounts` map).

**ViolationDetailsCubit** — `load(violation)` (state has the violation at once, then `getDetails` → `details` or `failure`); `startEditRemark()` (draft = `details.attachments`), `addAttachment`, `removeAttachment`, `cancel`; `submitRemark(text)` sends `newFiles` (id 0) and `deletedIds` (sent ids no longer in the draft); `decide(decision, {note, minutesText})`: `minutesText` is null from Approve and Reject; Save update calls it with `approve` and the typed text, which (when it differs from the minutes) must be 0 to the minutes, else `minutesInvalid`. It sends one item with the new or the violation's minutes, saved only when `savedCount > 0` and `failed` is empty. Saved → notice, `hasChanged`, `isDone` (the screen pops). Failed → `failed` with `noticeMessage` = the failed line's or the server's `responseMessage` (not a Dio text), form stays, `hasChanged`. `showsTimeline` also needs `details.history` not empty.

**FakeViolationsRepository (tests):** an approve with minutes that differ from the violation's sets `minutes` and `originalMinutes`; others keep the minutes.

**Left from CL-20:** `ViolationNotice.updated`, `vioUpdatedNotice`, `vioStatusUpdated` unused; `RemoteViolationStatusCounts.updated` is parsed but not used; some comments still name Update.

**Which tab opens (R7, R33):** unchanged; `ViolationsScope.whereWaiting` on the Home numbers, or for a notification on page 1 of both lists.

**Remark files:** `AttachmentFile` from `GetAttendanceRemarkDetails` (`fileName`, `filePath`); id 0 = new on the device. A file with no path is left out. The remark form adds and removes them again (CL-33): `ViolationDetailsScreen._pickAttachment` (`showImgCameraBottomSheet`) → `addAttachment`; `AttachmentsFieldWidget` in `ViolationRemarkFormWidget`. Test: `violation_remark_files_test.dart` (the request's files and `deletedAttachmentIds`).

## 2. API

See [api-contracts.md](api-contracts.md). All are `POST v2/Mobile/AttendanceHistory/{name}`, the usual envelope.

## 3. Constraints

- Follow the app structure (screen → cubit → use case → repository → Retrofit service).
- The screen listens to the cubit and handles navigation and sheets; content widgets only draw. The Home card is the exception asked for by the product owner: `HomeViolationsCardWidget` holds its own tap and reload; Home only calls `reload()`.
- Every public cubit function gets a comment saying when it's called.
- Run the full build_runner, never `--build-filter`. The strings: `dart run intl_utils:generate`.
