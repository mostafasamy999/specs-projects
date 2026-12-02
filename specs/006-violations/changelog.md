# 006 Attendance violations: Changelog

## Latest status (2026-12-01)

| | |
|---|---|
| Spec version | **v0.9** |
| Latest entry | **CL-9**: the manager can decide before the remark |
| App code | branch `feature/shift-break-violation`, committed (CL-9: the tests are not). UI on the fake repository. API not built; the notification code is assumed (Q1) |
| QA | 72 tests pass (`violations_cubits_test.dart` 37, `violation_details_screen_test.dart` 24, `violations_screen_test.dart` 6, `open_violations_test.dart` 5). Details rendered headless for CL-5 (EN; AR layout only, the Arabic font was not loaded). Nothing checked on a device. No Maestro flows |

Newest first, using the same entry template as 001.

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
