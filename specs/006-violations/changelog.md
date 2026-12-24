# 006 Attendance violations: Changelog

## Latest status (2026-12-24)

| | |
|---|---|
| Spec version | **v0.21** |
| Latest entry | **CL-33**: files can be added in the remark form again (not committed). CL-32: an answer the app can't read is an error (`0000ad60`). CL-31: team permission on Home, the notification's tab, a toast for a failed reload (`bcdd81f4`). CL-25 to CL-29: `3f84f9ea`, `126fed07`, `0cbdb7bb` |
| App code | branch `feature/shift-break-violation`. CL-23 **not committed**. CL-22 **committed** (`f50d0d40` … `97ee98fa`); CL-21 and earlier were not committed before it. The app uses the real API (`ViolationsRepositoryImplementation`, CL-13); the sample repository is for tests only. Guesses are marked in the code with their question. The notification code is assumed (Q1) |
| QA | All tests pass in the violation test files. `flutter analyze` clean on the changed files. The list API was seen on the test server (logs, 2026-12-16); **nothing else checked on a device** |

Newest first, using the same entry template as 001.

---

## CL-33 · 2026-12-24 — v0.21 — Add files in the remark form again

- **Change:** on #ViolationDetailsScreen the employee can add files to the remark again, on a first remark, an overtime reason and an edit, and take out sent ones on an edit (R15a, R16a). Same look and picker as before CL-25 (add activity).
- **Reason:** user request, 2026-12-24: CL-25 had removed it with the new design.
- **Affected area:** R15a, R16a, S1a. `ViolationDetailsScreen._pickAttachment`, `ViolationDetailsContentWidget` and `ViolationRemarkFormWidget` (`onAddAttachment`, `onRemoveAttachment`). The cubit, the repository and the API did not change.
- **Open:** Q12, the limits, and several files as the `file` part repeated (never tried on the server).
- **QA impact:** new `violation_remark_files_test.dart` (2 tests: what is sent), 1 UI test changed. Not checked on a device.

---

## CL-32 · 2026-12-24 — v0.20 — An answer the app can't read is an error

- **Change:** when the server answers with something the app can't read (a wrong type), the list and the details show their error with Retry, and a remark or a decision stops saving and says it couldn't save. Before, only network errors were handled, so the loader or the button spun forever.
- **Reason:** user request, 2026-12-24, after the review of 004 – 006.
- **Affected area:** the repositories of 004, 005 and 006: a shared `unreadableAnswer` (`data/repositories/unreadable_answer.dart`) returns a failure with an empty message (the screen's own text) and still reports the error to Crashlytics.
- **QA impact:** new `unreadable_answer_test.dart` (11 tests, the three features, with a fake server). Not checked on a device.

---

## CL-31 · 2026-12-24 — v0.19 — Team permission on Home, the notification's tab, a failed reload

- **Change:**
  - The Home card asks for the team's numbers only with the team attendance permission (R10), as the list does. It was on for everyone.
  - A notification opens on the tab with something waiting again (R33). The pick was lost in `34d89dd4`; it now goes by the server's counts, not the cards of page 1.
  - A reload that fails with cards on screen shows a toast (R14).
- **Reason:** user request, 2026-12-24, after the review of 004 – 006.
- **Affected area:** R10, R14, R33. `ViolationsCubit` (`_picksScope`, `_loadWhereWaiting`), `ViolationsNotice.reloadFailed`, `HomeViolationsCardWidget`; new text `vioReloadError`.
- **QA impact:** new `violations_cubit_test.dart` (8 tests). Not checked on a device; the notification's `view` code is still assumed (Q1).

---

## CL-30 · 2026-12-24 — v0.18 — Files and timeline in the details

- **Change:** on #ViolationDetailsScreen the remark's files show again under the remark, for the employee and the manager (R16b). The timeline also shows while the manager can decide, under the buttons (R17a). The remark form still adds no files (R15a).
- **Reason:** user request, 2026-12-24: the server now sends both, and the app hid them (CL-25, CL-7).
- **Affected area:** R15a, R16a, R16b, R17a, S1a; Q19 updated, Q21d answered. `ViolationRemarkCardWidget.attachments`, `ViolationDetailsState.showsTimeline`. No API change.
- **QA impact:** 1 new test and 1 changed; all violation tests pass. Checked as an image with the real answer of `attendanceTypeId` 96702, not on a device.

---

## CL-29 · 2026-12-24 — v0.17 — No pull to refresh on the violations list

- **Change:** pull to refresh is removed from #ViolationsScreen (R14). The list still loads again on opening, a tab or chip change, Retry, back from the details and after a bulk save.
- **Reason:** user request, 2026-12-24.
- **Affected area:** `ViolationsContentWidget` (`onRefresh` is now `onRetry`), `ViolationsScreen`.
- **QA impact:** no new test. Not checked on a device.

---

## CL-28 · 2026-12-24 — v0.16 — Home card: my overtime and team overtime

- **Change:** the user's own overtime has its own number (`myOvertime`) and line on the Home card, apart from the team's (`teamOvertime`) (R5, R6). It is not in the red badge. With only that, the card shows without a badge and opens My violations.
- **Reason:** user request, 2026-12-24: a manager can have overtime while the team has some too.
- **Affected area:** `ViolationsSummaryState`, `ViolationsCardWidget` (`overtimeCount` is now `teamOvertime`), `HomeViolationsCardWidget`, ARB.
- **QA impact:** 1 new cubit test, the Home card test covers both lines. Not checked on a device.

---

## CL-27 · 2026-12-24 — v0.15 — Home card numbers from violationCount and overtimeCount

- **Change:**
  - Both lists send two new counts, `violationCount` and `overtimeCount`. The Home card uses them (R5 – R7): team violations, team overtime (its line now shows), and my remarks.
  - The team number now has the violations without a remark too; before it was `remarkedCount` only.
  - My remarks = `violationCount`, at most `waitingCount`: `violationCount` also counts the ones already remarked. My own overtime no longer counts as "need your remark".
  - Only team overtime waiting: the card shows, and a tap opens My team.
  - Fix: when a list failed, Home threw an error; now the last numbers stay.
- **Reason:** backend added the counts; user request, 2026-12-24.
- **Open:** Q30, do the two counts include decided lines? Q27 closed.
- **Affected area:** `RemoteViolationsPage`, `ViolationsPage`, `ViolationsSummaryCubit`, `HomeViolationsCardWidget`.
- **QA impact:** new `violations_summary_cubit_test.dart` (4 tests) and 1 mapper test. Not checked on a device.

---

## CL-26 · 2026-12-24 — v0.14 — Apply is the main button without a remark (UI only)

- **Change:** with no remark, "Apply violation" is the main button (filled red, last) and "Remove violation" the outlined one, in the details and in the select bar (R19, R26). The card line says "No remark yet · apply or remove" (R12). Remarked and overtime keep the green Accept / Approve as the main button.
- **Reason:** user request, 2026-12-24.
- **Assumed:** remarked and without remark picked together also have Apply as the main button, so the same words never change places.
- **Affected area:** both places now use `violation_decision_buttons_widget.dart`. What is sent doesn't change.
- **QA impact:** 2 new tests in `violation_decision_ui_test.dart` (19). Not checked on a device.

---

## CL-25 · 2026-12-24 — v0.13 — Labels per case, overtime texts, no files (UI only)

- **Change:**
  - The decision buttons, the bulk sheet and the snack bars are named after the case: without remark, remarked, overtime, and their mixes in select mode (R19, R21, R26, R30).
  - Select mode: "6 awaiting your decision" before it, "Select all (6)" as a check box, and in the bottom bar "Select the items to decide", then "3 of 6 selected" with the mix (R24, R26).
  - Overtime: "Overtime details", an "Overtime · +70 min" row, "The employee has not added a reason.", its own line under the card (R12).
  - The details show no files and the remark form adds none (R15a, R16a, R16b).
  - Overtime card: white, with an amber icon, pill (while open) and hint, as in the design; the full amber card of CL-24 is gone. All cards: in select mode the check box shows before the icon, not in its place; the pill sits at the end.
  - Home card: a line for team overtime (R6), **hidden for now: the API sends no count** (Q27).
- **Reason:** user request, 2026-12-24, from the design `preview-talentlink/feature/TalentLink · Attendance violations.html`.
- **Not taken from the design:** the chips Overtime / Without remark / Closed (the server filters by status), Expected / Actual / Shift (not in the API), the separate "Adjust minutes" button and "Accept with 20 min" (R20 stays), the server's status text on the pill.
- **Affected area:** widgets, screens and ARB files only. No cubit, repository or API change.
- **QA impact:** new `violation_decision_ui_test.dart` (17 tests) and the 14 mapper tests pass. Not checked on a device.

---

## CL-24 · 2026-12-23 — Overtime is shown and highlighted

- **Change:**
  - Overtime rows (`isOvertime`) are no longer dropped, in both lists. The cards now match the chip counts.
  - An overtime card has an amber background, border and icon; the icon in its details is amber too.
  - Approve / Save update of overtime sends `count: true`, Reject `count: false`: the opposite of a violation. In the details and in select mode.
  - Overtime waits for the manager even with no employee remark: "Needs your decision", and no "waiting for the employee" banner.
  - With no `group`, the status of overtime is worked out the right way round.
- **Reason:** user, 2026-12-23: the Pending chip said 1 and the list was empty.
- **Affected area:** R1; Q18, Q27; api-contracts. Code: `ViolationsRepositoryImplementation`, `AttendanceViolation`, `ViolationDecisionItem`, both violations cubits, the card, info card and details widgets.
- **Risk:** the overtime `count` comes from the meaning of `managerDecision` in the contract; no overtime decision was saved on the server yet.
- **QA impact:** 3 new tests in the mapper test file. Not checked on a device.

---

## CL-23 · 2026-12-17 — v0.12 — Only the server filters by status

- **Change:**
  - The app no longer filters the loaded cards by status: `ViolationsState.visible` is removed and the list shows `items` as the server sends them. `selectable` (select mode) uses `items` too.
  - `setFilter` still drops picks the new chip hides (R25), by the loaded cards' status (the server's `group`), because the bulk bar stays on while the new page loads.
  - `ViolationsPage` holds flat counts: `allCount`, `waitingCount`, `remarkedCount`, `approvedCount`, `rejectedCount`. The `statusCounts` map and `totalCount` are removed from it. The server's `totalCount` is still parsed (`RemoteViolationsPage`) but not used.
  - `ViolationsCubit._countsOf` builds the chip numbers from those five counts. Paging goes by the selected chip's count (`hasMore` = `page × 20 < countOf(filter)`), which the server says equals `totalCount` for the status asked.
  - The fallback for a server with no counts is gone: missing counts are 0, so the chips show "0", not no number.
- **Reason:** user, 2026-12-17: the status filter is only on the API (general task 5 of CL-22).
- **Affected area:** R11; current-state §1 (`setFilter`, state); api-contracts (`totalCount`); next task 7. Code: `ViolationsPage`, `RemoteViolationsPage.mapToDomain`, `ViolationsRepositoryImplementation.getViolations`, `ViolationsState` (`visible` removed, `selectable`), `ViolationsCubit` (`setFilter`, `_countsOf`), `ViolationsContentWidget`, `FakeViolationsRepository`.
- **Risk:** if the server's chip count for a status ever differs from that list's real size, "load more" stops too early or shows too long. Overtime rows are still dropped by the app but counted by the server (Q27).
- **QA impact:** mapper tests read the flat counts (`missing counts are 0` replaces the no-counts test); cubit tests use `items`; new "paging goes by the selected chip count"; the test fakes send `allCount`. 107 tests pass; `flutter analyze` clean on the changed files. Not checked on a device.

---

## CL-22 · 2026-12-16 — v0.12 — New list API: status filter, server counts, `group`

- **Change:**
  - Backend's PDF "Mobile APIs: My Violations & Team Violations" (2026-12-16): both lists take `status` (`all` default, `waiting`, `remarked`, `approved`, `rejected`; else 400), have no date filter, return every line not locked yet (newest first), and return `allCount`, `waitingCount`, `remarkedCount`, `approvedCount`, `rejectedCount` (whatever `status` was asked) and a `group` per line. Team: the old `waiting` is now `remarked`; 403 `NotManager` with no team; only direct reports.
  - The app sends `status` (the chip's name) instead of the proposed `violationStatus`. `ViolationStatus.initial` is renamed `waiting`, and `all` is added for the All chip: the filter is no longer nullable.
  - The chip text "Initial" / "مبدئية" is now **"Pending" / "قيد الانتظار"** (key `vioStatusWaiting`).
  - The chips show the server's counts (All = `allCount`). The state no longer stores `totalCount`: it is the selected chip's count. With no counts from the server only the selected chip has a number (`totalCount` of the page).
  - A chip tap clears the cards and shows the loader until the new page comes; the counts stay.
  - A line's status is the server's `group` (HR's decision over the manager's, overtime the right way). Without `group` the app works it out as before. `isRejected` follows the status.
- **Reason:** backend changed the list API (Q22 done in another form); the user reviewed it on 2026-12-16.
- **Affected area:** R2, R10, R11, R12, R15, R23, S1, S8; api-contracts (list section rewritten); Q3, Q17, Q21 (b, c), Q22, Q24 answered; new Q26 – Q29. Code: `GetViolationsRequest`, `ViolationsRepositoryImplementation.getViolations`, `RemoteViolationsPage` (flat counts), `RemoteViolationItem` (`group`), `AttendanceViolation` (`group`, `status`, `isRejected`), `ViolationStatus`, `ViolationsState` (`filter`, `countOf`, `totalCount` getter), `ViolationsCubit` (`setFilter`, `_countsOf`), the chips, `ViolationUi`, the ARB files, `FakeViolationsRepository`.
- **Still to do:** [general-next-tasks.md](../general-next-tasks.md) §1 tasks 5 – 15 (drop the app's own status filter, Home numbers, overtime vs counts, 403, …).
- **QA impact:** new mapper tests (flat counts from the real answer; `group` values, HR over the manager, approved overtime, the fallback); cubit tests changed for the loader on a chip tap and the counts. 107 tests pass. Seen on the test server in logs; not checked on a device.

---

## CL-21 · 2026-12-15 — v0.11 — Remark again after a reject

- **Change:** after a manager rejects an own violation, the employee can remark again (while the server sends `canRemark`). With a remark from the API the card has Edit remark; with none the empty form shows. It is not the employee's turn: no red or grey line, no Home count, no "Closed" banner. After the save the server is assumed to put it back to remarked, so the manager decides again.
- **Reason:** user request, 2026-12-15.
- **Affected area:** new R16d and S9; R4, R12, R16c, R17; new Q25. Code: `AttendanceViolation` (`isRejected`, `canAddRemark`, `waitsForManager`; `_canRemarkNow` allows a rejected one; `needsMyRemark` excludes it; `copyWith(clearDecision:)`), `ViolationDetailsState.showsRemarkForm` and `ViolationDetailsCubit.submitRemark` (use `canAddRemark`), `ViolationUi.hint` and the "Sent to your manager" banner (use `waitsForManager`), `FakeViolationsRepository.sendRemark` (accepts it and clears the decision).
- **QA impact:** 3 new tests (the getters; edit after a reject goes back to remarked; a rejected one with no remark opens the empty form). 102 tests pass. Not checked on a device, and a Reject was never seen from the server.

---

## CL-20 · 2026-12-15 — v0.11 — Update is an Approve with new minutes; no Updated status

- **Change:**
  - There is no **updated** status and no **Update** decision any more. "Save update" in the details saves an **Approve** (`count: false`) with the new minutes in `newDuration`. The card still reads "35 → 10 min" (`originalMinutes`), with the Approved colour. The toast after Save update is "Violation approved".
  - `managerDecision: true` is always **rejected**, with or without `originalMinutes`.
  - The status chips are All, Initial, Remarked, Approved and Rejected: no Updated chip. The server's `statusCounts.updated` is not read.
  - A decision from the details always sends `newDuration`: the new minutes, or the violation's own minutes when they didn't change (Reject too). A bulk decision sends none.
  - Fix in the same change: Approve and Reject in the details always failed with "minutes invalid", because they sent no minutes and the app compared them with the violation's. `decide` now takes `minutesText` as optional (null from Approve and Reject); only Save update sends it.
- **Reason:** user request, 2026-12-15. It replaces the product owner's "keep the five chips" (R11, 2026-12-14) and the Update guess of Q16.
- **Affected area:** R2, R11, R20, S4, the #ViolationsScreen layout; Q8 and Q16 changed, new Q23 and Q24. Code: `ViolationStatus` and `ViolationDecision` (`attendance_violation.dart`), `ViolationDetailsCubit.decide`, `ViolationsCubit.decideSelected` (its Update guard removed), `ViolationsRepositoryImplementation` (sends `newDuration` always), `RemoteViolationStatusCounts`, `ViolationUi` (the updated label and colours), `violation_details_screen.dart` (Save update = approve), `FakeViolationsRepository` (an update = an approve with changed minutes).
- **QA impact:** the tests follow: an update is `approved` with `originalMinutes`; new tests for Approve and Reject with no minutes and for an update before the remark. 99 tests pass in the violation test files. Not checked on a device, and not against the server.
- **Left:** `ViolationNotice.updated`, `vioUpdatedNotice` and `vioStatusUpdated` are no longer used, and some code comments still talk about Update (`attendance_violation.dart`, `decideSelected`, `save_manager_decisions_request.dart`, `ViolationsStatusChipsWidget`). The repository line `newDuration: i.minutes ,` needs `dart format`.

---

## CL-19 · 2026-12-14 — v0.11 — Back to `attendanceTypeId` (CL-17 and CL-18 undone)

- **Change:** the details, the remark and the decisions send the violation's `attendanceTypeId` again (the card's `id`), as in CL-16. The code is the one before commit `ddc5d909` (not committed yet).
- **Reason:** device test, 2026-12-14: SaveAttendanceRemark with `attendanceTypeId: 1204941` (an `attendanceId`) answered **400 `NotFound` "This violation wasn't found."**, while a remark with the `attendanceTypeId` 96613 had saved. The empty files and history that started CL-17 were not an id problem: the server returned empty lists for every violation (Q19).
- **Affected area:** the same as CL-17 and CL-18, back as they were. Q20 answered: the key and the value are `attendanceTypeId`.
- **QA impact:** the 97 tests pass. The same device test also showed a remark with one photo sent as one `file` part (Q12, not saved yet because of the id).
- **Found:** on a 400 the user sees the generic "couldn't save", not the server's `responseMessage` (Dio throws, and the app doesn't read the body). Not fixed.

---

## CL-18 · 2026-12-14 — v0.11 — Decisions send `attendanceId` too

- **Change:** SaveManagerDecisions (one in the details, several in select mode) now sends each violation's `attendanceId`, under the key `attendanceTypeId` as in Postman. A failed line's id is read as that `attendanceId`; the app only shows its message.
- **Reason:** user, 2026-12-14, after CL-17.
- **Affected area:** `ViolationDecisionItem.attendanceId`, `ViolationDecisionFailure.attendanceId` (were `id`), `ViolationsCubit.decideSelected` (takes the `attendanceId` of each picked card), `ViolationDetailsCubit.decide`, `ViolationsRepositoryImplementation`, the sample repository's `decide`. The lists' `attendanceTypeId` is still the card's `id` (picks, keys, the dedup on load more).
- **QA impact:** the 97 tests pass. Check on a device: Approve, Reject, Update, and a bulk save.

---

## CL-17 · 2026-12-14 — v0.11 — The details and the remark send `attendanceId`

- **Change:** GetAttendanceRemarkDetails and SaveAttendanceRemark now send the violation's `attendanceId` (e.g. 1204941), not its `attendanceTypeId` (96622). The key in the body stays `attendanceTypeId`, as in Postman. SaveManagerDecisions and the lists are unchanged.
- **Reason:** user, 2026-12-14, after a device test: the details screen used the wrong id.
- **Affected area:** Q20. `ViolationsRepository.getDetails(attendanceId)` / `sendRemark(attendanceId:)`, their use cases, `ViolationsRepositoryImplementation`, `ViolationDetailsCubit` (`load`, `submitRemark`). The sample repository gives each violation `attendanceId` = 1000 + id and finds it by that.
- **QA impact:** the 97 tests pass. Check on a device that the files and history load and that a remark saves.

---

## CL-16 · 2026-12-14 — v0.11 — Plan step 7: tests and checks

- **Change:** the violations tests are rewritten for the new contract: the sample repository (`FakeViolationsRepository`) has pages, the proposed status filter and counts, a partial `decide`, and a `delay`. New tests: the status mapping (G4), paging (load more, a failed page, an answer that comes too late), a partial bulk save, the DTO mappers on the real Postman answers (`test/data/sources/remote/violations/violations_mappers_test.dart`), the permission for My team, and the details screen going back to the list after a save.
- **Reason:** plan step 7.
- **Affected area:** `test/presentation/blocs/violations/`, `test/presentation/screens/violations/`, `test/data/sources/remote/violations/`.
- **QA impact:** 97 tests pass (was 72). `flutter analyze` clean on the changed files (two old warnings in the injectors, not from this work). The full `flutter test` has 37 failures, all outside violations; the same 37 fail on the last commit without these changes. Not checked on a device (plan step 7.3).

---

## CL-15 · 2026-12-14 — v0.11 — Plan step 5: screens

- **Change:**
  - #ViolationsScreen: more violations load at the end of the list ("Couldn't load more violations" + Retry when it fails); the card shows the server's `kindName` and `statusText`, an icon from `code` with a default; a partial bulk save shows "{saved} of {total} violations saved. The others couldn't be saved." in the error colour.
  - #ViolationDetailsScreen: gets the violation from the list (`ViolationDetailsArgs(violation)`), the files and history from the details call; the info card is employee, type, date + day, difference; the timeline draws the server's history and is hidden when it is empty (Q19); after a save it goes back to the list, which reloads.
  - My team needs the permission `checkEssPermission(RequestTypeId.myTeamAttendance)` (id 6165), on the list and the Home card, in place of `canSeeTeam: true` (Q2).
- **Reason:** plan step 5.
- **Affected area:** R1, R2, R3, R10, R11, R12, R13, R17a, R21, R29, S2, S2a, S7, the screen layout. `violations_screen.dart`, `violation_details_screen.dart`, `violations_args.dart`, `home_violations_card_widget.dart`, the widgets in `screens/violations/widgets/` (new `violations_load_more_widget.dart`).
- **Strings:** new `vioBulkPartial`, `vioLoadMoreError` (EN, AR). Removed the 17 unused ones (types, shift, expected / actual, bulk update, update title, edited, system).
- **QA impact:** see CL-16. Not checked on a device: paging, the permission, Arabic, the files.
- **Decisions:**
  - The five status chips stay, with the server's counts (Q22, product's answer). Until the server returns `statusCounts`, only All shows a number (`totalCount`).
  - Overtime rows are dropped from the lists (Q18) until product answers.

---

## CL-14 · 2026-12-14 — v0.11 — Plan step 4: cubits

- **Change:**
  - `ViolationsCubit`: pages of 20 (`loadMore()`, `hasMore`, `isLoadingMore`, `loadMoreFailed`), a chip filters the loaded pages at once and then reloads page 1 with `status`; picks are int ids; `decideSelected` sends one call and handles a partial result (notice `partial`, the picks stay).
  - `ViolationDetailsCubit`: `load(violation)` then `getDetails`; `submitRemark` sends the new files and the removed ids; `decide` sends one item; after a save `isDone` (the screen pops); a failure keeps the form and shows the server's message.
  - `ViolationsSummaryCubit` (Home): counts `needsMyRemark` / `needsMyDecision` on the first page (50) of each list. **Fallback** (Q17): `waitingCount` was 0 on the server while some waited, so it is not used.
- **Reason:** plan step 4; product's answers on Q15 and Q22.
- **Affected area:** R4, R7, R11, R12, R16c, R29. `presentation/blocs/violations/`.
- **QA impact:** see CL-16.
- **Decisions:** R4 stays (product, Q15): once the manager decides, the app hides the decision and the remark, even when the server still says `canDecide: true`. Backend is asked to return `false` (Q15).

---

## CL-13 · 2026-12-14 — v0.11 — Plan step 3: real repository

- **Change:** new `ViolationsRepositoryImplementation`, registered in `di/repository_injector.dart` in place of the sample repository. Success = `success && statusCode == 200`, else the server's `responseMessage`. A remark sends `MultipartFile.fromFile` per new file; a file that can't be read fails the save.
- **Reason:** plan step 3.
- **Affected area:** `data/repositories/violations/`, `di/repository_injector.dart`. `FakeViolationsRepository` moved to the new contract, for tests only.
- **QA impact:** never run against the server (no token; the saves change data).
- **Decisions (guesses, marked in the code):** Approve = `count: false`; Reject = `count: true`, no `newDuration`; Update = `count: true` + `newDuration` (Q16). The details body is `{ attendanceTypeId }` (Q20). Several files = the `file` part repeated (Q12). Overtime rows dropped (Q18).

---

## CL-12 · 2026-12-14 — v0.11 — Plan step 2: domain

- **Change:** `AttendanceViolation` follows `MobileViolationItem`: int `id` (`attendanceTypeId`), `kindName`, `code`, `dayName`, `minutes?`, `originalMinutes?`, `managerDecision?`, `hrDecision?`, `statusText`, the server flags. Removed: `ViolationType`, `ViolationEvent`, shift, expected / actual, timeline. New `ViolationsPage`, `ViolationDetails` (+ `ViolationHistoryStep`), `ViolationDecisionItem`, `ViolationDecisionsResult`. The repository has 4 calls: `getViolations`, `getDetails`, `sendRemark`, `decide` (one and several). Use cases follow; `GetViolationUseCase` and `DecideViolationUseCase` removed.
- **Reason:** plan step 2.
- **Affected area:** `domain/entities/violations/`, `domain/repositories/violations/`, `domain/usecase/violations/`, `di/use_case_injector.dart`.
- **Decisions:** the status is mapped in one place, `AttendanceViolation.status` (G4): no manager decision → initial, or remarked with an excuse; `false` → approved; `true` → updated when `originalMinutes` is set, else rejected. A guess until Q15 / Q16 are answered.

---

## CL-11 · 2026-12-14 — v0.11 — Plan step 1: data layer

- **Change:** 5 keys in `api_keys.dart`; new Retrofit `ViolationsApiService` with 4 requests and 4 responses in `data/sources/remote/talent_link_hr/violations/`. Every response field is nullable, with `mapToDomain`; an empty remark is the same as none.
- **Reason:** plan step 1.
- **Affected area:** the data layer only. [api-contracts.md](api-contracts.md) is new.
- **Decisions:** the list request also has `violationStatus`, and the answer `statusCounts`: **proposed to backend** for the chips (Q22), not on the server yet. Null fields are left out of the list request (the project's Dart version can't use `includeIfNull: false`).

---

## CL-10 · 2026-12-14 — v0.10 — Backend's APIs read, integration plan written

- **Change:** new [api-integration-plan.md](api-integration-plan.md): the 5 APIs (GetMyViolations, GetTeamViolations, SaveManagerDecisions, GetAttendanceRemarkDetails, SaveAttendanceRemark), the 12 gaps between them and the built code, and 7 steps to connect the app. **No rule and no code changed.**
- **Reason:** backend sent the PDF "Mobile – Violations APIs" and added the requests to Postman ("TalentLink HR", V2 / Attendance History V2).
- **Affected area:** next task 5; Q6 closed (partial bulk), Q7 and Q12 answered in part; new Q15 – Q22. The API proposal in the tech doc §2 is replaced by the plan §2.
- **Rules that will change when the plan is done:** R3, R11 (chips with pages, Q22), R16c (no "get one" API), R29 (bulk is partial), the info card and timeline in the screen layout.
- **QA impact:** none now. The plan's step 7 lists the tests to fix and the device checks.
- **Decisions:**
  - Approve = `count: false`, from the Postman example. Reject and Update are assumed (Q16).
  - The Postman requests had no saved response. **Same day:** the 5 requests were sent to the "Development Temp" server and saved as Postman examples; what the server does is in the plan §0a. It changed three guesses: the status follows `managerDecision` (the `count` value) with an HR step after it, `waitingCount` does not give the Home numbers, and the history was empty.
  - Where the PDF and Postman differ (details body, Q20), Postman is used.

---

## CL-9 · 2026-12-01 — v0.9 — The manager can decide before the remark

- **Change:** a manager can approve, reject or update a team violation the employee hasn't remarked yet, in its details, and approve or reject it in select mode. It was remarked ones only. In the details the "Waiting for the employee to add a remark." banner moves above the decision, and the timeline is hidden there (R17a).
- **Reason:** user request, 2026-12-01.
- **Affected area:** R2, R17a, R18, R22, R23, S5, S8; Q4 closed, Q13 and Q14 new. New `AttendanceViolation.canDecide`, used by the details, the list (`selectable`, long press) and the sample `decideMany`.
- **Unchanged:** the Home count, "Needs your decision" and the tab that opens are still for remarked ones (`needsMyDecision`).
- **QA impact:** 6 more tests, and the ones for the old rule changed. Not checked on a device.
- **Decisions:**
  - "Can decide" is not "must decide": a new violation doesn't count on Home until it is remarked.
  - "Select all" now picks the ones with no remark too.

---

## CL-8 · 2026-12-01 — v0.8 — No remark change once any manager has decided

- **Change:** "Edit remark" was already hidden after a decision. A form opened **before** it could still save, and that put the violation back to remarked, undoing the decision (in the sample data). The save is now refused, and the screen shows the decision instead of "Try again".
- **Reason:** user request, 2026-12-01.
- **Affected area:** new R16c, S2a. `FakeViolationsRepository.sendRemark`, the `sendRemark` contract, `ViolationDetailsCubit._onSaveFailed`, `ViolationNotice.alreadyClosed`, `violation_details_screen.dart`. No new strings (`vioClosed`).
- **API:** the server must refuse it too; the app can't know of a decision made on another phone.
- **QA impact:** 4 new tests (approve, reject and update during an edit; the screen). They fail without the check. Not checked on a device.
- **Decisions:** one manager's decision closes the violation (R4). There is no approval by several managers in turn.

---

## CL-7 · 2026-12-01 — v0.7 — No timeline while there is an action

- **Change:** on #ViolationDetailsScreen the timeline is hidden while the employee has to write the remark (or edits it) and while the manager has to decide. It shows in every other case, and comes back once the action is done or the edit is cancelled.
- **Reason:** user request, 2026-12-01: don't show the timeline together with the remark, approve or reject actions.
- **Affected area:** new R17a; `ViolationDetailsState.showsTimeline`, `violation_details_content_widget.dart`.
- **QA impact:** 9 new tests in `violation_details_screen_test.dart`. Not checked on a device.
- **Decisions:**
  - Editing a sent remark hides it too: it is the same form.
  - Waiting for the manager keeps it, although "Edit remark" is there: no action is open.

---

## CL-6 · 2026-12-01 — v0.6 — Home and notifications open the tab with something waiting

- **Change:** a tap on the Home card or on a violation notification opens #ViolationsScreen on **My team** when only team violations wait, else on My violations. Home already did this; it now shares the rule with notifications, which are new. R33 used to open #ViolationDetailsScreen.
- **Reason:** user request, 2026-12-01.
- **Affected area:** R7, R9, R33, Q1. `ViolationsScope.whereWaiting`, `ViolationsArgs.whereWaiting()`, `ViolationsCubit` (`init`, `reload`), `home_violations_card_widget.dart`, `home_screen.dart` (the card reloads after #NotificationsScreen), `bottom_navigation_bar_screen.dart` (push), `notifications_content_widget.dart` (list), `RequestReferenceConfig.attendanceViolation`.
- **QA impact:** 13 new tests (6 cubit, 2 list screen, 5 taps). The push handler has no automated test. Not checked on a device.
- **Decisions:**
  - "Open violation selection toggle" is read as the **My violations / My team** toggle, not select mode.
  - More still opens on My violations.
  - The `view` code `attendanceViolationDetails` is a guess until backend answers Q1.

---

## CL-5 · 2026-12-01 — v0.5 — Files with the employee's remark

- **Change:** on #ViolationDetailsScreen the employee can add files to the remark (first or edited), with the add activity look and picker. The employee and the manager see them under the remark, with the activity details look and preview. Attachments were out of scope before.
- **Reason:** user request, 2026-12-01.
- **Affected area:** new R15a, R16a, R16b, S1a, Q12. `AttendanceViolation.attachments`, `sendRemark(attachments)` (repository, use case, sample data), `ViolationDetailsCubit` (`addAttachment`, `removeAttachment`), `ViolationDetailsState.draftAttachments`, `violation_remark_widgets.dart`, `violation_details_content_widget.dart`, `violation_details_screen.dart` (now a `BaseState`). The remark form also keeps its text when scrolled away. Reused unchanged: `AttachmentsFieldWidget`, `ActivityDetailsAttachmentsWidget`, `showImgCameraBottomSheet`, the file preview. No new strings.
- **QA impact:** 9 new tests (5 cubit, 4 screen). Not checked on a device: check camera, gallery and files with their permissions, the previews (image, PDF) and Arabic, on Android and iOS.
- **Decisions:**
  - The files are optional and the text is still required.
  - Editing keeps the sent files by id, unlike activity edit (001), which loses them.
- **Not built:** the upload itself, with the real API. The sample repository keeps the device path, so a sent file opens on that phone only.

---

## CL-4 · 2026-12-01 — v0.4 — No Update in select mode

- **Change:** on #ViolationsScreen, when the manager picks several violations, the bar has only **Reject** and **Approve**. The bulk Update button, its minutes field in the sheet and the "Update works only when every picked one has minutes" line are removed. Updating one violation in its details is unchanged (R20).
- **Reason:** user request, 2026-12-01.
- **Affected area:** R22, R26, R28, S6; Q5 closed; the code review finding about 0 minutes in bulk Update no longer applies. `violations_select_widgets.dart` (the sheet now returns only the note), `violations_screen.dart`, `ViolationsCubit.decideSelected` and `decideMany` (no `minutes`; an update is refused), `ViolationsState` (`canUpdateSelected`, `maxUpdateMinutes`, `selectedItems` removed), `ViolationsNotice.updated` removed. Proposed API: "Decide many" takes approve / reject only.
- **Strings no longer used:** `vioUpdate`, `vioBulkUpdateTitle`, `vioBulkUpdateHint`, `vioBulkUpdateOff`, `vioBulkUpdated` (and `vioUpdateTitle` since CL-3). Still in the `.arb` files.
- **QA impact:** new `violations_screen_test.dart` (4 tests); the bulk update cubit test now checks that several can be rejected but never updated. Not checked on a device: check the two-button bar, EN / AR.

---

## CL-3 · 2026-12-01 — v0.3 — Minutes editable when the details open

- **Change:** on #ViolationDetailsScreen the manager edits the minutes straight away. The Update button and the separate "Update violation" form are removed. Minutes unchanged: Reject / Approve. Minutes changed: Cancel / Save update. The manager's section moves above the timeline (where the form was), for every type.
- **Reason:** user request, 2026-12-01: remove the extra tap on Update.
- **Affected area:** R20, S4, the details layout; `violation_manager_widgets.dart` (`ViolationUpdateFormWidget` merged into `ViolationDecisionWidget`), `violation_details_content_widget.dart`, `violation_details_screen.dart`, `ViolationDetailsCubit` (`startUpdate()` removed), `ViolationDetailsState` (`showsUpdateForm` and the `update` mode removed). The string `vioUpdateTitle` is no longer used. Bulk update in the list is unchanged.
- **QA impact:** new `violation_details_screen_test.dart` (9 tests). Not checked on a device: check the keyboard over the buttons, and EN / AR.
- **Decisions:**
  - The request says "Pending"; in the app this is **remarked** on a team violation (R18). An initial one still can't be decided (Q4).
  - Once the minutes change, Approve and Reject are replaced, so a final decision never drops the typed minutes.

---

## CL-2 · 2026-12-01 — v0.2 — Home card between the calendar and the events

- **Change:** on #HomeScreen the violations card sits between the calendar and the selected day's events (their date and count header, then the list). It was above the calendar.
- **Reason:** user request, 2026-12-01.
- **Affected area:** R5; `home_content_widget.dart`, `calender_widget.dart` and `calender_home_content_widget.dart` (new optional `belowCalendar`), `violations_card_widget.dart` (outer padding).
- **QA impact:** new widget test in `calendar_home_content_test.dart` (order in week and month view). Not checked on a device: check Home with and without the card, in week and month view, EN / AR.

---

## CL-1 · 2026-11-29 — v0.1 — First spec, written from the built code

- **Change:** new spec for the Home card, #ViolationsScreen and #ViolationDetailsScreen, including what the product owner asked for on 2026-11-29:
  - the screens' accent is primary, not black (R31);
  - the Home card is its own widget; Home only calls `reload()` (R8);
  - a manager on My team can **pick several** violations and Approve, Reject or Update them at once (R22 – R30).
- **Reason:** the feature was built without a spec; the specs README says the spec comes first, so this records the rules as built and the open questions.
- **Affected area:** all of 006.
- **QA impact:** 18 unit tests, 8 of them for select mode. No device check.
- **Decisions (bulk, proposed to the product owner, not confirmed yet):**
  - only remarked team violations can be picked (R23);
  - one note for all (R27);
  - bulk Update: the same minutes on each, up to the shortest picked one; off when one has no minutes (R28, Q5);
  - all or nothing (R29, Q6);
  - a chip that hides a pick drops it (R25).
- The API shape in tech §2 is a **proposal**, not agreed with backend. Code review findings and Q1 – Q11 are in [next-tasks-open-questions.md](next-tasks-open-questions.md).
