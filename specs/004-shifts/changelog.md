# 004 Shifts: Changelog

## Latest status (2026-12-24)

| | |
|---|---|
| Spec version | **v0.17** |
| Latest entry | **CL-27**: an answer the app can't read is an error (not committed). CL-26: everyone in the roster (`3ee57fff`). CL-25: `60b68d9b`. CL-24: `7748ae7f` (crash fix), `1b5e4249` (Reset). CL-22 and CL-23: `6b83785d` |
| App code | branch `feature/shift-break-violation`. CL-18 committed (`cd46be8b`), with `ShiftsRepositoryImplementation` registered in DI. CL-19 committed (`17b51532`). CL-20 and CL-21: check git. Home calendar event not built |
| QA | All shifts tests pass. The mapping is checked against a real answer (2026-12-22), but no leave day. Nothing checked on a device. No Maestro flows |

Newest first, using the same entry template as 001.

---

## CL-27 · 2026-12-24 — v0.17 — An answer the app can't read is an error

- **Change:** when the server answers with something the app can't read (a wrong type), the Shifts screen shows its error card with Retry; the filter opens with no shifts. Before, only network errors were handled, so the loader or the button spun forever.
- **Reason:** user request, 2026-12-24, after the review of 004 – 006.
- **Affected area:** the repositories of 004, 005 and 006: a shared `unreadableAnswer` (`data/repositories/unreadable_answer.dart`) returns a failure with an empty message (the screen's own text) and still reports the error to Crashlytics.
- **QA impact:** new `unreadable_answer_test.dart` (11 tests, the three features, with a fake server). Not checked on a device.

---

## CL-26 · 2026-12-24 — v0.16 — Everyone in the roster, whatever the company

- **Change:** the roster starts on every company, with the "Other branch" pill on who works outside their own branch. The filter has "All companies", first and picked at first. Reset and Clear filters go back to it, and the badge counts any picked company.
- **Reason:** user request, 2026-12-24. On 27 Dec the current company had 1 person, and the user and 42 others were in another one.
- **Decisions:** the roster no longer waits for the shifts and companies of the filter, so a failure there can't hide it. R23e (always show the user when the company is locked) is not needed.
- **Affected area:** R5, R23a – R23e, R27, S4, S4a. `ShiftFilter.branchId` null = every company; `defaultBranch`, `isMine` and `alwaysShowMe` removed; new text `shiftAllCompanies`.
- **QA impact:** tests changed to the new default; all 62 shifts tests pass. Checked as an image with the real answer of 27 Dec, not on a device.

---

## CL-25 · 2026-12-24 — v0.15 — No pull to refresh

- **Change:** pull to refresh is removed from the Shifts screen (R29). The days still load on opening, another week or month, another company, and Retry.
- **Reason:** user request, 2026-12-24.
- **Affected area:** `ShiftContentWidget` (`onRefresh` is now `onRetry`), `ShiftsScreen`; R23b, R23c, R29.
- **QA impact:** no new test. Not checked on a device.

---

## CL-24 · 2026-12-24 — v0.14 — Reset closes the filter sheet

- **Change:** Reset in "Filter shifts" clears the filter at once and closes the sheet. Before, it only cleared the sheet and waited for Apply. With nothing to reset it only closes, with no call.
- **Fix:** the roster never showed on a device: reading GetShifts crashed on the look of a shift (CL-22), and the roster waits for that answer.
- **Reason:** user request and device log, 2026-12-24.
- **Affected area:** R24, S4a.
- **QA impact:** the Reset test now checks the sheet closes; 2 new tests (Reset with nothing to reset, the crash); all 64 shifts tests pass.

---

## CL-23 · 2026-12-24 — v0.13 — "Other branch" in the roster

- **Change:** someone who works outside their own branch that day (`isMyBranch` false) has an amber "Other branch" pill, and the branch's name in amber (R20).
- **Reason:** user request, 2026-12-24. B8 closed: the key is about the employee's own branch.
- **Affected area:** R17 (says what was already built: 12 / 24-hour times by `timeFormat`), R20.
- **QA impact:** 2 new tests (both time formats in the list; the pill); all 62 shifts tests pass. Checked as an image, not on a device.

---

## CL-22 · 2026-12-24 — v0.12 — The look comes from the API

- **Change:**
  - Calendar cells, legend, group headers and filter chips use the colours and icons of `style` / `styles` (GetMyShiftSchedule) and GetShifts. Cells show the icon under the number (R11).
  - Official holidays: their own kind, and the name under the day's title. Someone who works on one keeps their shift, with a flag (R11a).
  - `changeReason` shows under the person in the roster (R20).
  - A long shift name is cut in the group header instead of overflowing.
- **Reason:** backend added the keys; user request, 2026-12-24.
- **Decisions:** a working holiday is not drawn as `day.style` says (holiday), so that the user sees they work. With no styles from the server the old colours stay. `isMyBranch` is not read (B8).
- **Affected area:** R11, R11a (new), R17, R20, R24; B1 answered, new B8, B9.
- **QA impact:** new `shift_styles_test.dart` (10 tests); all 60 shifts tests pass. Checked as images with the real January answer, not on a device.

---

## CL-21 · 2026-12-22 — v0.11 — One schedule call, and the filter by shift and company

- **Change:**
  - GetMyShiftSchedule now returns the user and their team together: one call per page gives the calendar and the roster of each of its days. Picking a day or shifts calls nothing.
  - The filter has the shifts of **GetShifts** (new) in place of Morning / Evening / Night, and the companies of **GetCompaniesAndEmployeesList** in place of the team's branches. Empty or failed: the current company, locked.
  - GetMyTeamAttendance is no longer called, so **Missing / Late are not shown** (B7).
- **Reason:** user request, 2026-12-22.
- **Affected area:** R4, R5, R14, R15, R20, R23a – R23e, R24, R26, R27, R29. New B6, B7. Code: `shift_schedule.dart` (new), the shifts repository, use cases, cubit, state, filter sheet and screen. `canSeeTeam` and `teamShiftsStatus` removed.
- **QA impact:** the shifts tests are rewritten for the new calls. Not checked on a device.
- **Decisions:**
  - `companyIds` and `shiftIds` are not sent: they would drop days from the user's own calendar. The app narrows by company and shift itself, with the same result.
  - The grouping moved from the repository to the entity, and its result is in the cubit's state.

---

## CL-20 · 2026-12-20 — v0.10 — The unused screen arguments are removed

- **Change:** `ShiftsArgs` and `ShiftsScreen.args` are removed. The screen always opens on today. No change for the user: nothing in the app passed them.
- **Reason:** user request, 2026-12-20.
- **Affected area:** code only, no rule changes. `shifts_args.dart` (deleted), `shifts_screen.dart`, `routes_manager.dart`, comments in `shifts_cubit.dart` and `shifts_state.dart`.
- **QA impact:** the screen tests fix their day with a test cubit instead of the arguments. 56 pass. Not checked on a device.
- **Decisions:**
  - R2 (opening from a Home calendar shift event) stays in the spec, not built (Q2). It will need an argument for the day again.
  - `ShiftsCubit.init` keeps `focusDate`: the tests use it to start on a fixed day.

---

## CL-19 · 2026-12-14 — v0.10 — Moving the calendar selects the new page's first day

- **Change:** the arrows and a sideways swipe select the first day of the new page and load its roster: the Sunday of the week, or the 1st of the month. A Week / Month change still keeps the selected day.
- **Reason:** product owner, 2026-12-14 (Q11).
- **Affected area:** R10, S2; Q11 closed. `shift_calendar_section_widget.dart` (`_move` calls `onDayTap(pageStart)`), the comment of `ShiftsCubit.selectDay`. No new strings, no API change.
- **QA impact:** 3 screen tests (arrows in the week view, a sideways swipe, the month view selects the 1st). 56 pass. Not checked on a device.
- **Decisions:**
  - In the month view the 1st is selected, not the first cell (a faded day of the month before, which can't be tapped).

---

## CL-18 · 2026-12-14 — v0.9 — The shifts API: real repository, rules follow the API

- **Change:**
  - **API layer** (plan steps 1 – 5): `ShiftsApiService` (`GetMyShiftSchedule`, `GetMyTeamAttendance`), their requests and models, two `APIKeys`, and `ShiftsRepositoryImplementation` behind the same `ShiftsRepository`. The mapping, the branch and type filters and the grouping are in the repository, as the API has neither parameter. Contract: [api-contracts.md](api-contracts.md).
  - **Removed what the API can't give** (step 6): the "more than one shift" dots and their legend entry; a person in two groups (`ShiftDay.shifts` is now one `shift`); `team_shift_details.dart` and `ShiftEmployee.activities` / `requests`; the leave dates ("· to 25 Nov"); department under the name is now the position (`ShiftEmployee.position`).
  - The colour comes from the shift **category** (`Shift.typeId`, `shiftPartOfDayOf`), not the start time; `ShiftOption.start` is removed.
  - The fake repository follows: one shift a day, leave type names only.
- **Reason:** backend sent the two APIs on 2026-12-14 ([api-integration-plan.md](api-integration-plan.md)). Product owner, 2026-12-14: shifts only; where the API can't support a rule, the rule changes; the team is direct reports only; R23a stays.
- **Affected area:** R4, R5, R11, R18, R20, R23, R23a, R23e, R26, §1 legend and row, S1, S4. Q5, Q9, Q12, Q13 and Q16 closed; B1 – B5 added. Code: `data/sources/remote/talent_link_hr/shifts/`, `data/repositories/shifts/`, `domain/entities/shifts/`, `shift_calendar_cell_widget.dart`, `shift_calendar_legend_widget.dart`, `shift_palette.dart`, `shift_roster_row_widget.dart`, `shifts_filter_sheet_widget.dart`. No new strings; `shiftLegendMultiple` is no longer used. Cubit, screen and `ShiftsRepository` unchanged.
- **QA impact:** 21 new mapping tests (each kind of day, night and split shifts, 12-hour times, the branch and type filters, the "You" row, missing and late); 2 existing tests changed (one shift a day, colour from the category). 53 pass. Never called against a server; not checked on a device.
- **Decisions:**
  - The DI swap (plan step 7) waits for a real response; the fake stays until then.
  - Assumed until backend answers: models from the PDF plus `homeBranchId` / `leaveId` (B1); the phone is in the company's time zone (B2); no grace period (B3); standby is a day off (B4).
  - A manager's roster makes two schedule calls (own and team) and, today, the attendance call. If the attendance call fails, the roster shows with no pills.
  - The filter lists make two schedule calls for this month. The manager's own branch is added when the team has nobody there.
  - "Not assigned" in the roster comes from the user's own day (plan step 3), so a manager with no shift that day sees the banner, not the team (R23).
  - The user's own row gets a pill only if `GetMyTeamAttendance` lists them.

---

## CL-17 · 2026-12-01 — v0.8 — The branch is in the filter, not on the screen

- **Change:** the manager picks the branch in "Filter shifts", and it changes on Apply filters. The field above the roster (CL-16) is removed. One branch is still always selected.
- **Reason:** user request, 2026-12-01.
- **Affected area:** R23a – R23c, R24, R27, R28, S4a, S6. `ShiftFilter.branchId` (was `ShiftsState.branchId`), `activeCount(options)`, `ShiftFilterOptions.branchOf`, `ShiftsCubit` (`selectBranch` removed; `applyFilter`, `clearFilter`), `shifts_filter_sheet_widget.dart`, `shifts_screen.dart`, `shift_content_widget.dart`. No new strings, no API change.
- **QA impact:** the branch tests now go through the filter sheet; 32 tests. Rendered headless (EN / AR). Not checked on a device.
- **Decisions:**
  - Reset and Clear filters go back to the first branch (they kept it in CL-16).
  - A branch other than the first one adds 1 to the badge, as the screen no longer shows it.

---

## CL-16 · 2026-12-01 — v0.7 — A manager always has one branch; no people filter

- **Change:** a manager's roster is always of **one branch**, which they can change above the roster. The company · department · employee field is removed from the filter: a manager can't filter people.
- **Reason:** user request, 2026-12-01.
- **Affected area:** R5, R24, R26, R27, new R23a – R23e, S4 – S6, new S4a; Q10 closed, Q15 and Q16 new. `ShiftBranch`, `ShiftFilterOptions.branches`, `ShiftsState.branchId`, `ShiftsCubit.selectBranch`, `getDayRoster(branchId)` (replaces `includeTeam`, `departmentIds` and `employeeIds`), the sample data, `shifts_screen.dart`, `shift_content_widget.dart`, `shifts_filter_sheet_widget.dart`; 2 strings (`shiftBranch`, `shiftSelectBranch`) in English and Arabic.
- **QA impact:** 18 more tests. Rendered headless (EN / AR). Not checked on a device.
- **Decisions:**
  - The branch is on the screen and not in the filter sheet, so it always shows and Reset can't clear it. The design has no branch field.
  - The department choice goes too: in that field, picking a department picks its employees.
  - It isn't remembered: the screen always opens on the manager's own branch.
  - In the sample data, people no longer change branch every week.

---

## CL-15 · 2026-11-29 — v0.6 — Swipes, no date filter, no roster tags; rules rewritten

- **Change:**
  - **Calendar:** the card uses the Home calendar's `SwipeableAnimatedContainer`: swipe down opens the month, swipe up closes it to the week, animated, in sync with the Week / Month switch. A **sideways swipe** on the days moves one week or month (RTL aware, 250 px/s minimum) and the new page slides in from its side.
  - **The calendar widget owns the page** (`ShiftCalendarPage`, `anchor` renamed `pageStart`) and asks the cubit for the page's days (`loadCalendar(from, to)`). The range is in the state (`calendarFrom` / `calendarTo`) so pull to refresh reloads it. Today is in the widgets, not in the state.
  - **Filter:** the start / end date fields are removed from the sheet and from `ShiftFilter`; the calendar picks the day.
  - **Roster:** the "N activities" / "N requests" tags and the employee sheet (Activities / Requests tabs) are removed. Rows are read only.
  - **Docs:** the rules, overview, tech and next-tasks files are rewritten for the calendar + roster design (they still described the v0.4 tabs). Rules are numbered again (R1–R30).
- **Reason:** product owner, 2026-11-29: same expand / collapse as the Home calendar; swipe sideways too; the date range repeated the calendar; remove activities and requests from the items.
- **Affected area:** R8 – R10, R13, R14, R22, R24 – R27; `ShiftFilter`, `ShiftsState`, `ShiftsCubit`, `shift_calendar_section_widget.dart`, `shift_calendar_page.dart`, `shifts_filter_sheet_widget.dart`, `shift_roster_row_widget.dart`. Deleted: the date fields and the employee details sheet.
- **QA impact:** `shifts_cubit_test.dart` 9 and `shift_filter_test.dart` 4 pass. Rendered headless; not checked on a device.
- **Decisions:**
  - Changing the page keeps the selected day (R10, Q11 open).
  - `ShiftActivity` / `ShiftRequest` and the fake data that fills them are still in the code, unused (next task 2).
  - Code review found that a calendar load error hides a loaded roster (next task 2).
  - New questions Q11 – Q14; Q4, Q7 and Q8 closed.

---

## CL-14 · 2026-11-29 — v0.5 — Screen rebuilt to the "Shift Module" design

- **Change:** #ShiftsScreen follows `preview-talentlink/feature/Shift Module.html` instead of `TalentLink Shifts.html`. No more My shift / My team tabs, day cards or period bar. Now: a **calendar** (Week / Month, Sunday – Saturday) whose cells take the colour of the user's own shift that day (gold morning, red evening, grey night, green leave, dashed day off, grey not assigned), dots for more than one shift, a red bar under today, a red outline on the selected day, and a legend. Under it the **roster of the selected day**: one card per shift (sticky header with "5 people · 1 missing · 1 late"), then "On leave". Each row: the user first ("You", red ring), then missing, late, the rest; attendance pill (Missing / Late 18m / leave); department · branch; "N activities" and "N requests" tags that open a sheet with Activities / Requests tabs, an item's details and "Open activity" / "Open request". New filter: start / end date (both or neither), several shift types, the Activities "Company · department · employee" field with the shared expandable company tree picker (kept from CL-12 at the product owner's request, instead of the design's search chips; the badge counts it once), "Apply filters".
- **Reason:** product owner: refactor the screen to the new design.
- **Affected area:** supersedes CL-5, CL-7, CL-8, CL-10, CL-11 and rules R2, R9 – R12, R14 – R24, R26 – R32, R37, R38. Entities: `ShiftDay.isOnLeave`; `ShiftEmployee` gains `isMe`, `attendance`, `leaveLabel`, `activities` (`ShiftActivity` replaces `ShiftVisit` / `ShiftTask`); `ShiftRequest.submittedOn`; `ShiftFilter` has optional dates and `typeIds`. Repository: `getMyShifts(from, to)` for the calendar, `getDayRoster(day, includeTeam, typeIds, departmentIds, employeeIds)` instead of `getTeamShifts`. 35 new strings (EN / AR).
- **QA impact:** new `shifts_cubit_test.dart` (visible days, fake roster, cubit); `shift_filter_test.dart` rewritten. 13 tests pass. Checked by rendering the screen headless (EN week / month, sheet, detail, filter; AR week); not checked on a device.
- **Decisions:**
  - The calendar is not narrowed by the filter; the shift type and people filters narrow the roster only. The date period dims and blocks days outside it, and moves the selection into it.
  - Without the team permission the roster shows only the user's own row (the design doesn't say). `canSeeTeam: true` is still hard-coded for testing.
  - People with no shift that day are not listed (no "Day off" group), as in the design.
  - Attendance, activities and requests are sample data from the fake repository; the API must send them per person per shift (open for backend).
  - "Not assigned" got its own cell colour and legend item, which the design doesn't have.

---

## CL-13 · 2026-11-12 — v0.4 — Branch, visits and tasks on every shift

- **Change:** each shift shows its **branch** (pin + name) and two counters, **visits** and **tasks** (grey pills), from the design (`TalentLink Shifts.html`). My shift: a second line under each shift's name and time (branch on the start, counters on the end). My team: under each employee's department a branch line, and the counters on the end of the row. The Day off group and the "Not assigned yet" / "Day off" pills have none. `Shift` and `ShiftEmployee` gain `branch`, `visitsCount`, `tasksCount`; new `ShiftBranchWidget` and `ShiftCountsWidget`.
- **Reason:** product owner: show the branch and the visits / tasks indicators on My shift and My team items.
- **Affected area:** feature overview, tech §4 (entities), the shift line and the employee row.
- **Decisions:** the values are per shift (an employee with two shifts has a branch and counters in each). Counts of 0 are shown as 0. The fake API makes up the branch names (English only). Open for the API: where the branch name comes from and whether it comes translated.

---

## CL-12 · 2026-11-12 — v0.4 — Department and employee are one field

- **Change:** the filter's Department and Employee fields are one `ActivitySelectFieldWidget` ("Company · department · employee") opening the shared `CompanyEmployeePickerSheet` (the Activities picker). `ShiftFilter` holds `departmentIds` and `employeeIds` (lists) instead of one id each, and `ShiftFilterOptions` carries a `CompanyTree` instead of flat lists. The repository, use case, cubit and fake API take the two lists. `ShiftsOptionPickerSheet` is deleted. The badge counts the field once.
- **Reason:** product owner: one field for employee and department, like the Activities screen.
- **Affected area:** R26, R28, R31, R36, tech §4
- **Decisions:** it is multi-select, as in Activities. The fake API matches an employee when picked or when their department is.

---

## CL-11 · 2026-11-12 — v0.4 — Tap the period title: a date-only filter

- **Change:** the period title in the period bar is tappable and opens `ShiftsDatesFilterSheetWidget`: the main filter's frame with only Start Date / End Date on one line and Cancel / Apply. New rule R38.
- **Reason:** product owner: a small filter to change only the dates, with the same UI and behavior as the main filter.
- **Decisions:** Apply keeps every other filter field. The header Reset puts only the period back to 7 days from today (the main filter's Reset clears everything). The title of the sheet is "Date Range".

---

## CL-10 · 2026-11-12 — v0.4 — The filter sheet follows the Activities approach

- **Change:** `ShiftsFilterSheetWidget` no longer swaps pages inside one sheet. It uses the Activities pieces: `ActivitiesSheetHeaderWidget` (title + Reset), `ActivitiesFilterChipGroupWidget` (type), `ActivitySelectFieldWidget` (department, employee), `StartEndDateFieldsWidget` (dates) and `PickerActionsWidget` (Cancel / Apply), opened with `showModalBottomSheet` (white, 24 radius). Department and employee open a separate `ShiftsOptionPickerSheet` (search, Clear, Cancel / Select; employees show an initials avatar and their department).
- **Reason:** product owner: a different UI approach for department, employee and the filter, the same as the Activities bottom sheet.
- **Affected area:** R26, R30; filter sheet only. The "All" chip is gone (tap the chosen chip again to clear). The sheet fits its content, up to 85% of the screen, instead of the Activities fixed 620 height.
- **Decisions:** picking a department clears an employee of another department, and the employee list only offers the chosen department's employees (R36).

---

## CL-9 · 2026-11-12 — v0.4 — The screen uses the general `SliverOrganizerWidget`

- **Change:** `ShiftsScreen` now uses `SliverOrganizerWidget` / `SliverOrganizerContent` (the widget of the Requests screen) instead of its own slivers. No rule changed.
- **Reason:** product owner: use the general widget of the Requests screen.
- **Decisions:** the tabs and period bar scroll with the list and **come back when the user scrolls up** (the organizer's floating pre-fixed behavior, as on Requests); before they only scrolled away. The empty My shift state is the organizer's `emptyChild`, centered in the space left.

---

## CL-8 · 2026-11-12 — v0.4 — The period is dynamic: 7 days from today the first time, then the selection

- **Change:** the Saturday – Friday week is gone (`shiftWeekStart`, `ShiftFilter.week`, `isWeek`, `isCustomRange`, `currentWeekStart`, `weekOffset`). The first period is today + 6 days (`ShiftFilter.initial`, 12 – 18 Nov). The arrows move by the length of the current period (`lengthInDays`; `previousPeriod` / `nextPeriod` replace `previousWeek` / `nextWeek`) and always work. Reset goes back to 7 days from today. The badge counts the period when it differs from that first period. A single-day period reads "20 Nov 2026".
- **Reason:** product owner: make the 7 dynamic from the current selection; only the first time shows the current 7 days.
- **Affected area:** R9 – R12, R31, Q3 (closed), cubit, state, period bar, fake repository
- **Decisions:**
  - "Current 7 days" is read as **today + 6 days**, not the calendar week. From a Home calendar event it starts at the event's day.
  - The fake API treats today + 6 days (and the past) as assigned and later days as "Not assigned yet". Real rule: Q5.
  - The cubit's `now` clock is kept (the test pins it).

---

## CL-7 · 2026-11-12 — v0.3 — Filter dates: same fields and calendar as the Activities filter

- **Change:** the From / To fields of the filter sheet are now the V2 form fields of the Activities filter (label above, calendar icon), **start and end on one line**, opening the same dialog as the Activities date-time picker but date only (title, red date chip, calendar, Cancel / Ok, no clock). The "Date Range" heading is gone; the field labels are "Start Date" / "End Date". The picker offers 2000 – 2100.
- **Reason:** product owner: same design as the Activities filter, date only.
- **Affected area:** filter sheet only. Two new general widgets, usable by any screen: `showDateCalendarPicker` (`presentation/widgets/start_end_date_time/date_calendar_picker.dart`) and `StartEndDateFieldsWidget` (`start_end_date_fields_widget.dart`). No existing widget was changed.
- **Decisions:** the end can't be picked before the start, and a start moved past the end moves the end to the same day.

---

## CL-6 · 2026-11-12 — v0.3 — No limit on the date range

- **Change:** `kMaxShiftRangeDays` (31) removed. The filter's From / To pick any dates (the only rule: To is never before From). My shift is now a lazy list, and the scroll to the day opened from the Home calendar jumps near it first, since the card may not be built yet. Closes Q4.
- **Reason:** product owner: unlimited range.
- **Affected area:** R12, Q4, screen list
- **Decisions:** the date picker itself still offers only the years today ± 2. A very long range makes a big My team response, so the real API may need paging or its own cap.

---

## CL-5 · 2026-11-12 — v0.3 — No "No matching shift": the API leaves those days out

- **Change:** with a shift type, the (fake) API returns no mismatched items on My shift either: days with none of that type are left out, like on My team. The "No matching shift" pill, its string and `unfilteredShiftCount` / `hasNoMatchingShift` are removed. An empty My shift shows "No shifts to show." (new strings `shiftsEmpty`, `shiftsEmptyHint`).
- **Reason:** product owner: the repo must not return mismatched items, so "No matching shift" isn't needed.
- **Affected area:** R32, tech §4, repository contract · supersedes the `unfilteredShiftCount` decision of CL-4
- **QA impact:** screen tests: type filter lists only the evening days and no Day off; a type with no shift shows the empty state.
- **Decisions:** the real API must do the same (drop assigned days with no shift of the type; for My team also no day off group).

---

## CL-4 · 2026-11-12 — v0.3 — The shift type filter is sent to the API

- **Change:** `typeId` is now a parameter of the my-shifts and team-shifts calls (repository, use cases, cubit). The phone no longer filters by type. The fake repository plays the API and applies it. `ShiftDay` gets `unfilteredShiftCount`; the local helpers `shiftsOfType`, `hasNoShiftOfType` and `filteredByType` are gone.
- **Reason:** product owner: filter by shift type at the API, not locally (fake API for now).
- **Affected area:** R32, tech §0 / §4, repository contract
- **QA impact:** screen test checks that both tabs reload with the type id and show what the repository returns.
- **Decisions:**
  - Without the local filter, "No matching shift" needs a count from the API: each day says how many shifts it has before the type filter.
  - With a type, My team has no day off group and no day without a group of that type (the fake does this; the real API must too).
  - Known: the period bar was simplified in code (no caption, no Today chip, arrows always active). R11 and R12 still describe the earlier design and need updating once that is confirmed.

---

## CL-3 · 2026-11-12 — v0.3 — One shared filter for both tabs, both always loaded

- **Change:** R29 rewritten. The period and filter are one object for My shift and My team. Every change (week arrows, Today, Apply, Reset, pull to refresh, Retry) reloads both tabs, and so does opening the screen. Switching tabs makes no API call.
- **Reason:** product owner: "both using same filtration and every time load both".
- **Affected area:** user-scenarios-rules R29, S6 · cubit and state (`filter` replaces `myFilter` / `teamFilter`)
- **QA impact:** cubit test rewritten (both tabs load together; no team load without the permission).
- **Decisions:**
  - The filter badge counts the fields of the tab being shown: My shift counts range and type, My team also counts department and employee. A department or employee filter set on My team therefore still narrows My team while My shift is open, without a badge there.
  - A manager's screen makes two requests per change instead of one.
  - **Badge counts the period** when from / to differs from the current week (R31), not only a range picked in the filter. A week moved with the arrows now shows 1. `isCustomRange` is derived (the period is not a whole Saturday – Friday week) and only decides whether the arrows work.
  - `_moveWeeks` moves by the period length, both end days included (7 for a week).
  - Known: `shifts_screen.dart` currently has `canSeeTeam: true` hard-coded (permission check commented out) for testing, so the "no tabs for an employee" widget test fails until the permission line is restored.

---

## CL-2 · 2026-11-12 — v0.2 — UI built from the approved design, on sample data

- **Change:** #ShiftsScreen built from the approved design (`TalentLink Shifts.html`): My shift cards, My team grouped by day and shift with sticky day headers, period bar, filter bottom sheet with department / employee pickers, loading / error / empty states, Arabic RTL, and the More row. Data comes from a fake repository. New rules R36, R37; R11, R12, R32 changed (below).
- **Reason:** to start building before the API exists (API is out of scope for now).
- **Affected area:** user-scenarios-rules R11, R12, R32, R36, R37 · tech §0 (new), §4 · overview status · next tasks
- **QA impact:** 27 tests (18 cubit and entity, 9 screen). No Maestro flows yet.
- **Decisions:**
  - **Arrows frozen on a custom range** (R12): the design dims them, so the earlier "move by the range length" was dropped. Today clears the range.
  - **A Today chip** sits in the period bar when another week is shown (R11). The design's notes describe it; its markup was missing, so it was added beside the caption.
  - **The type filter runs on the phone**, so the API must send all shifts of a day (tech §4).
  - **Shift icon from the start time** (sun before 12:00, sunset before 19:00, moon after), because the API doesn't define an icon.
  - **Stand-in for Q9:** the team tab follows the team attendance permission until the real id exists.
  - **Home calendar event not built:** needs Q2 (reference id).
  - Toggle animation fades from clear white, not `Colors.transparent`, which flashed grey (found in the screenshots of the widget test).

---

## CL-1 · 2026-11-12 — v0.1 — First spec

- **Change:** new feature folder with overview, rules R1–R35, scenarios S1–S7, code entry points and open questions Q1–Q10.
- **Reason:** users need to see their weekly shifts (assigned by the admin each week), and managers their team's shifts.
- **Affected area:** all files (new).
- **QA impact:** none yet.
- **Decisions** (from the product owner, 2026-11-12):
  - An employee can have 2 shifts a day, and different shifts on different days.
  - Shift shows name, start, end. Team employee item shows name and department.
  - Overnight shifts are out of scope for now.
  - The screen shows only shifts and "Day off"; an unassigned week shows "Not assigned yet". No leaves or holidays.
  - My team covers everyone under the manager (full hierarchy), gated by a new ESS permission.
  - Filters: date range, shift type; team also department and employee. Bottom sheet with apply / reset.
  - Entry from More and from a shift event in the Home calendar; a day the user works has a shift event.
  - Swap requests, publish notification, offline cache and the API contracts are out of scope for now.
  - No separate tab in the bottom bar (already 5 tabs); one new screen instead.
