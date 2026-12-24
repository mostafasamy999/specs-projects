# 004 Shifts — Current state: codebase, logic, tech (LOW-LEVEL)

> **Doc v0.15 · 2026-12-24 · synced to changelog CL-25**
> Code in `~/StudioProjects/talentlink`, branch `feature/shift-break-violation`, 2026-11-29 (committed). §0 lists what is built; §1 how it works; §2 where it plugs in.
> Audience: an AI or dev building this feature cold. Rules (R1–R30): [user-scenarios-rules.md](user-scenarios-rules.md).

All paths are relative to `lib/src/`.

## 0. What is built (CL-15)

| Piece | Path | Notes |
|---|---|---|
| Entities | `domain/entities/shifts/`: `shift.dart` (`Shift`, `ShiftPartOfDay`, `shiftTypeMorning` / `Evening` / `Night`, `shiftPartOfDayOf` (colour from the category = `typeId`), `shiftPartOfDayAt` (only for a shift with no category)), `shift_day.dart` (`ShiftDay` with one `shift`, `ShiftDayKind`), `team_shift.dart` (`TeamShiftDay`, `TeamShiftGroup`, `ShiftEmployee` (`position`), `ShiftAttendance`), `shift_schedule.dart` (`ShiftSchedule`: everyone's days of a page, `myDays`, `rosterOf` = the grouping and the filter; `ShiftPerson`), `shift_filter.dart` (`ShiftFilter` (`shiftIds` and `branchId`, a company id), `ShiftFilterOptions` (shifts, branches, `defaultBranch`, `canPickBranch`, `branchOf`), `ShiftBranch`, `ShiftOption`, `shiftDateOnly`) | `team_shift_details.dart` and the activities / requests were removed (CL-18) |
| Repository + use cases | `domain/repositories/shifts/shifts_repository.dart`; `domain/usecase/shifts/`: `get_shift_schedule_use_case.dart`, `get_shifts_use_case.dart`, `get_shift_filter_options_use_case.dart` (shifts + companies + the current company; never fails) | |
| API | `data/sources/remote/talent_link_hr/shifts/`: `shifts_api_service.dart`, `request/` (`GetMyShiftScheduleRequest`, `GetMyTeamAttendanceRequest`), `model/` (`RemoteShiftSchedule` and its parts, `RemoteTeamAttendance`); `APIKeys.getMyShiftSchedule` / `getMyTeamAttendance` | [api-contracts.md](api-contracts.md). B1: built from the PDF, no real response seen |
| Repository | `data/repositories/shifts/shifts_repository_implementation.dart` | Calls and maps only (`mapSchedule`, tested on its own) |
| Sample data | `test/helpers/fake_shifts_repository.dart` | Tests only (moved out of `lib` in CL-21). Counts the calls |
| Look (CL-22) | `domain/entities/shifts/shift_style.dart` (`ShiftStyle`, on `Shift`, `ShiftDay`, `ShiftOption`, `TeamShiftGroup`, `ShiftSchedule.styles`), `model/remote_shift_style.dart` (`RemoteShiftStyle`, `RemoteShiftOption`), `widgets/shift_palette.dart` | `ShiftPalette.ofStyle(style, fallback)` gives colours and icon, the fallback when the API sends no colours; `ShiftMarkWidget` draws the icon in the legend, group header and chips. `ShiftDayKind.holiday` = a holiday off; `ShiftDay.isHoliday` with a `shift` = works on a holiday |
| Cubit | `presentation/blocs/shifts/shifts_cubit.dart` + `shifts_state.dart` | See §1 |
| Screen | `presentation/screens/shifts/shifts_screen.dart` | Listens to the cubit, owns the app bar and the filter sheet |
| Widgets | `presentation/screens/shifts/widgets/` | `shift_content_widget.dart` (scroll view, day title, roster states), `shift_calendar_section_widget.dart` (owns the page, swipes, arrows), `shift_calendar_page.dart` (`ShiftCalendarPage`), `shift_calendar_cell_widget.dart`, `shift_calendar_legend_widget.dart`, `shift_roster_group_widget.dart` (sticky header + rows), `shift_roster_row_widget.dart`, `shift_roster_empty_widget.dart`, `shifts_filter_sheet_widget.dart`, `shifts_view_toggle_widget.dart`, `shift_palette.dart`, `shift_pill_widget.dart`, `shifts_format.dart`, `shifts_loading_widget.dart`, `shifts_error_widget.dart`, `shifts_filter_icon_widget.dart` |
| Shared widget | `presentation/widgets/swipeable_animated_container.dart` | The Home calendar's swipe down / up container (R8) |
| Route | `config/routes/routes_manager.dart`: `Routes.shifts` | No arguments: always opens on today. `ShiftsArgs` was removed as unused (CL-20) |
| More entry | `presentation/screens/more/widgets/more_items_widget.dart` | Shown to everyone (R3) |
| Tests | `test/data/repositories/shifts/shifts_repository_implementation_test.dart`, `test/presentation/blocs/shifts/shifts_cubit_test.dart`, `test/domain/entities/shifts/shift_filter_test.dart`, `test/presentation/screens/shifts/shifts_screen_test.dart` | Also `shift_styles_test.dart` (CL-22). All pass |

## 1. How it works

**Who owns what**
- The **calendar widget owns the page** on screen: `ShiftCalendarPage(pageStart, view)` in `_ShiftCalendarSectionWidgetState`. `pageStart` is the Sunday of the week or the 1st of the month. The arrows and the sideways swipe call `_move(±1)`; a Week / Month change (`didUpdateWidget` sees a new `view`) builds the page of the selected day again.
- After each page change the widget calls `onPageChanged(firstDay, lastDay)` after the frame → `ShiftsCubit.loadCalendar(from, to)`.
- **Today** is kept in the widgets (`shiftDateOnly(DateTime.now())`), not in the state.
- The **cubit** keeps the view, the selected day, the filter, the range on screen (`calendarFrom` / `calendarTo`), the loaded `ShiftSchedule`, the calendar days and the roster worked out from it, and the filter lists.

**Cubit functions** (which APIs each one calls: [api-contracts.md](api-contracts.md), "Calls")

| Function | Called | Does |
|---|---|---|
| `init({focusDate})` | screen opens | week view, today selected; loads the shifts and companies. The calendar widget asks for its days itself |
| `setView(view)` | Week / Month switch, swipe down / up | emits the view only |
| `loadCalendar(from, to)` | calendar page changed | loads the page's days, then the roster of the selected day |
| `selectDay(day)` | day tapped, page moved | the roster from the loaded days; while a new page loads, `selectedTeamShifts` is null (shimmer) |
| `applyFilter(filter)` / `clearFilter()` | Apply filters / Clear filters | the roster at once; another company also loads the days and the shifts |
| `fetchShifts()` | another company picked in the sheet | the sheet's chips |
| `reload()` | Retry | everything; keeps the picked company and shifts that still exist |

`_buildTeamShifts()` works out the roster and stores it in the state. It waits for the companies' first answer and for days that cover the selected day. A counter per load drops an answer for a page the user already left.

**Grouping and sorting**
- Grouping (by shift, then "On leave") is `ShiftSchedule.rosterOf`, kept in the cubit's state.
- `TeamShiftDay.visibleGroups` hides empty groups.
- Sorting is `TeamShiftGroup.rankedEmployees`: user, missing, late, rest, keeping the API order (stable sort by index).

## 2. Where it plugs in (still to do)

| Piece | Path | Change |
|---|---|---|
| Home calendar tap (R2) | `upcoming_calendar/widget/leave_groupedView_widget.dart`, `_notificationAction` | a branch for the shift `referenceId` → `Routes.shifts` with the event's day. The screen takes no arguments since CL-20: add one back and pass it to `ShiftsCubit.init(focusDate)`. It must come **before** the "anything else → #RequestDetails" branch |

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
