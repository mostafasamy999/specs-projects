# 004 Shifts — Current state: codebase, logic, tech (LOW-LEVEL)

> **Doc v0.9 · 2026-12-14 · synced to changelog CL-18**
> Code in `~/StudioProjects/talentlink`, branch `feature/shift-break-violation`, 2026-11-29 (committed). §0 lists what is built; §1 how it works; §2 where it plugs in.
> Audience: an AI or dev building this feature cold. Rules (R1–R30): [user-scenarios-rules.md](user-scenarios-rules.md).

All paths are relative to `lib/src/`.

## 0. What is built (CL-15)

| Piece | Path | Notes |
|---|---|---|
| Entities | `domain/entities/shifts/`: `shift.dart` (`Shift`, `ShiftPartOfDay`, `shiftTypeMorning` / `Evening` / `Night`, `shiftPartOfDayOf` (colour from the category = `typeId`), `shiftPartOfDayAt` (only for a shift with no category)), `shift_day.dart` (`ShiftDay` with one `shift`, `ShiftDayKind`), `team_shift.dart` (`TeamShiftDay`, `TeamShiftGroup`, `ShiftEmployee` (`position`), `ShiftAttendance`), `shift_filter.dart` (`ShiftFilter` (types and `branchId`), `ShiftFilterOptions` (types, branches, `defaultBranch`, `branchOf`), `ShiftBranch`, `ShiftOption`, `shiftDateOnly`) | `team_shift_details.dart` and the activities / requests were removed (CL-18) |
| Repository + use cases | `domain/repositories/shifts/shifts_repository.dart`; `domain/usecase/shifts/`: `get_my_shifts_use_case.dart`, `get_team_shifts_use_case.dart` (the day roster), `get_shift_filter_options_use_case.dart` | |
| API | `data/sources/remote/talent_link_hr/shifts/`: `shifts_api_service.dart`, `request/` (`GetMyShiftScheduleRequest`, `GetMyTeamAttendanceRequest`), `model/` (`RemoteShiftSchedule` and its parts, `RemoteTeamAttendance`); `APIKeys.getMyShiftSchedule` / `getMyTeamAttendance` | [api-contracts.md](api-contracts.md). B1: built from the PDF, no real response seen |
| Real repository | `data/repositories/shifts/shifts_repository_implementation.dart` | All the mapping, the branch and type filters and the grouping, in static functions (`mapMyDays`, `buildRoster`, `buildFilterOptions`) tested on their own. Registered in `di/repository_injector.dart` (`cd46be8b`) |
| Sample data | `data/repositories/shifts/fake_shifts_repository.dart` | No longer in DI; used by the tests. It plays the API: applies the filter and the branch (3: New Cairo is the user's; everyone stays in one, 4 of the team in each, someone in every shift), follows the real clock for attendance. Swap for the real repository once a real response is checked, then delete it |
| Cubit | `presentation/blocs/shifts/shifts_cubit.dart` + `shifts_state.dart` | See §1 |
| Screen | `presentation/screens/shifts/shifts_screen.dart`, `shifts_args.dart` | Listens to the cubit, owns the app bar and the filter sheet |
| Widgets | `presentation/screens/shifts/widgets/` | `shift_content_widget.dart` (scroll view, day title, roster states), `shift_calendar_section_widget.dart` (owns the page, swipes, arrows), `shift_calendar_page.dart` (`ShiftCalendarPage`), `shift_calendar_cell_widget.dart`, `shift_calendar_legend_widget.dart`, `shift_roster_group_widget.dart` (sticky header + rows), `shift_roster_row_widget.dart`, `shift_roster_empty_widget.dart`, `shifts_filter_sheet_widget.dart`, `shifts_view_toggle_widget.dart`, `shift_palette.dart`, `shift_pill_widget.dart`, `shifts_format.dart`, `shifts_loading_widget.dart`, `shifts_error_widget.dart`, `shifts_filter_icon_widget.dart` |
| Shared widget | `presentation/widgets/swipeable_animated_container.dart` | The Home calendar's swipe down / up container (R8) |
| Route | `config/routes/routes_manager.dart`: `Routes.shifts`, `ShiftsArgs(focusDate)` | **Nothing passes `focusDate` yet** (R2, Q2) |
| More entry | `presentation/screens/more/widgets/more_items_widget.dart` | Shown to everyone (R3) |
| Tests | `test/data/repositories/shifts/shifts_repository_implementation_test.dart` (21), `test/presentation/blocs/shifts/shifts_cubit_test.dart` (20), `test/domain/entities/shifts/shift_filter_test.dart` (6), `test/presentation/screens/shifts/shifts_screen_test.dart` (6) | 53 pass |

**Stand-ins to remove:**
- The fake repository in DI (above).
- `canSeeTeam: true` in `shifts_screen.dart` **stays**: there is no permission id; the API returns no team for a non-manager, and the cubit then has no branch (R4, R23e). Its comment still names `myTeamAttendance`.

## 1. How it works

**Who owns what**
- The **calendar widget owns the page** on screen: `ShiftCalendarPage(pageStart, view)` in `_ShiftCalendarSectionWidgetState`. `pageStart` is the Sunday of the week or the 1st of the month. The arrows and the sideways swipe call `_move(±1)`; a Week / Month change (`didUpdateWidget` sees a new `view`) builds the page of the selected day again.
- After each page change the widget calls `onPageChanged(firstDay, lastDay)` after the frame → `ShiftsCubit.loadCalendar(from, to)`.
- **Today** is kept in the widgets (`shiftDateOnly(DateTime.now())`), not in the state.
- The **cubit** keeps the view, the selected day, the filter, the calendar range (`calendarFrom` / `calendarTo`, so pull to refresh loads the same days), the calendar days by date, the roster and the filter lists.

**Cubit functions (each commented with when it is called)**

| Function | Called | Does |
|---|---|---|
| `init({focusDate, canSeeTeam})` | screen opens | week view, today (or `focusDate`) selected; loads the filter options and the roster; a manager's roster waits for the branches (`_ensureOptions`, one shared load, tried again after a failure). The calendar widget asks for its days itself |
| `setView(view)` | Week / Month switch, swipe down / up | emits the view only |
| `loadCalendar(from, to)` | calendar page changed | stores the range, loads the user's days |
| `selectDay(day)` | day tapped | loads its roster |
| `applyFilter(filter)` / `clearFilter()` | Apply filters / Clear filters | one roster load for the types and the branch (not the calendar, R13). For a manager, no branch or an unknown one keeps the current one; for others it is always null. `clearFilter()` goes back to `defaultBranch`. In the sheet (`shifts_filter_sheet_widget.dart`) the field shows when the filter has a branch, and opens the shared `RequestTypeBottomSheetV2Widget` |
| `reload()` | pull to refresh, Retry | calendar range + roster |

A counter per load (`_calendarRequest`, `_rosterRequest`) drops an answer for a page or day the user already left.

**Grouping and sorting**
- Grouping (by shift type, then "On leave") is done by the **repository** (the API in future): `TeamShiftDay.groups`.
- `TeamShiftDay.visibleGroups` hides empty groups.
- Sorting is `TeamShiftGroup.rankedEmployees`: user, missing, late, rest, keeping the API order (stable sort by index).

## 2. Where it plugs in (still to do)

| Piece | Path | Change |
|---|---|---|
| Home calendar tap (R2) | `upcoming_calendar/widget/leave_groupedView_widget.dart`, `_notificationAction` | a branch for the shift `referenceId` → `Routes.shifts` with `ShiftsArgs(focusDate: event day)`. It must come **before** the "anything else → #RequestDetails" branch |
| DI swap | `di/repository_injector.dart` | `ShiftsRepositoryImplementation()` in place of `FakeShiftsRepository()`, after a real response is checked |

## 3. How the Home calendar routes events today

The Home calendar (`presentation/screens/home/widgets/calender_widget.dart`) uses `UpcomingBloc`, which loads `getLeaveInCalendarMobile` / `getLeaveCountInCalendarMobile` (`data/sources/remote/talent_link_hr/home/home_api_service.dart`). Each item is routed by `referenceId` in `_notificationAction`:
- `0` → #GeneralMessage
- `1024` or type name contains Task / Visit → #ActivityDetails
- anything else → #RequestDetails

## 4. Data the UI needs

Where each piece comes from in the shifts API, and how it is mapped: [api-contracts.md](api-contracts.md). The Home calendar shift event (a new `referenceId` in the calendar response) is in neither API (R2, Q2).

## 5. Constraints

- Follow the app structure (screen → cubit → use case → repository → Retrofit service).
- The screen listens to the cubit and handles navigation; content widgets only draw.
- Every public cubit function gets a comment saying when it's called (from `CLAUDE-Mistakes.md`).
- Run the full build_runner, never `--build-filter`.
- Until a real response is checked, the fake repository stays in DI (CL-18).
