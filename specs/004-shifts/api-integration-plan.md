# 004 Shifts — API integration plan

> **2026-12-14. Steps 1 – 6, 8 and 9 done (CL-18). Step 7 (the DI swap) waits for a real response (B1, B5).**
> Source: backend's PDF `Mobile_Attendance_Remark_APIs.pdf`, section "Mobile – My schedule / My team" (page 2), and backend's written answers of 2026-12-14 (§1).
> **No real response seen yet.** Dev server deployment and sample responses are to be confirmed by backend.
> Decisions by the product owner, 2026-12-14: shifts only (no breaks, no violations); where the API can't support a rule, **the spec changes to match the API**; the team is **direct reports only**, final.

All code paths are relative to `lib/src/` in `~/StudioProjects/talentlink`.

## 0. The two APIs

**`GetMyShiftSchedule`**: `POST api/v2/Mobile/Home/GetMyShiftSchedule`

```
REQUEST   { from: DateTime, to: DateTime, team: bool }
          // team = false: my days · true: the employees I manage directly
RESPONSE  { timeFormat: int (12 | 24),
            shifts: [ { id: int, name: string, shiftCategoryId: int? (1 morning · 2 evening · 3 night),
                        periods: [ { startTime: "HH:mm:ss" (company time), noOfMinutes: int } ] } ],
            employees: [ { employeeId: int, employeeName: string, positionName: string?,
                           days: [ { date: "yyyy-MM-dd", shiftId: int?, isWorkingDay: bool, offKind: int,
                                     leave: string?, branchId: int? } ] } ],
            branches: [ { id: int, name: string } ] }
```

**`GetMyTeamAttendance`**: `POST api/v2/Mobile/MyTeamAttendanceHistory/GetMyTeamAttendance`

```
REQUEST   { from: DateTime, to: DateTime, employeeId: int? }
RESPONSE  { isManager: bool,
            members: [ { employeeId: int, name: string, checkInAt: DateTime? (UTC), checkOutAt: DateTime? (UTC),
                         onBreak: bool, attendedDays: int } ],   // the team today
            lines: [ ... ] }                                     // the team's violations / overtime of the period
```

Backend's answers name fields the PDF does not list: `leaveId`, `homeBranchId`, `source`, `shiftGroupId`, `shiftGroupIds` (B1).

## 1. Backend's answers (2026-12-14)

| Topic | Answer |
|---|---|
| `offKind` | 0 none, 1 rest day, 2 accumulated rest, 3 official holiday off, 4 standby. Above 0 only from a shift-group plan. |
| Not assigned vs day off | No "week not assigned" value. **Not assigned:** `shiftId` null (`isWorkingDay` false). **Day off of a weekly shift:** `shiftId` set, `isWorkingDay` false, `offKind` 0. **Group rest / standby / holiday:** `shiftId` set, `offKind` 1 – 4. **On leave:** `leave` = the name (full day: `leaveId` set). |
| Two shifts in a day | Never. One `shiftId` per employee per day. `periods` are the parts of that one shift (a split shift has 2 or more). |
| `branches` | Not "the branches I can see": the branches used by the returned days, to show `day.branchId` as a name. The employee's own branch is `employee.homeBranchId`. `day.branchId` is where they work that day, else their own company. |
| `leave` | The leave type's name only, no dates, as saved (not translated). Full day, half day or short leave, approved only. `leaveId` only for a full day. |
| Night shift | On its start day only. End = `startTime` + `noOfMinutes`, can pass midnight. Company time. |
| Missing / late | No flag. `members` is today only (`checkInAt`, `checkOutAt`, `onBreak`). The app compares the shift start with `checkInAt`. Calculated lates and absences are in `lines`, only after the attendance calc ran for that day. |
| Manager | No permission id. Manager = has direct reports. `isManager` in `GetMyTeamAttendance`; `GetMyShiftSchedule` with `team: true` returns an empty `employees` list for a non-manager. |
| Ready | Both are in the backend code. Deployment and samples: to be confirmed. |

## 2. Approach

Keep the cubit, the screen and the `ShiftsRepository` interface (`getMyShifts`, `getDayRoster`, `getFilterOptions`) as they are. Add a real repository that calls the two APIs and maps the response to the entities the UI already uses. Filtering by branch and by shift type, and grouping, move into that mapping, because the API has no branch or type parameter.

## 3. Steps

1. **API layer**, following the violations feature (`data/sources/remote/talent_link_hr/violations/`):
   - `data/sources/remote/talent_link_hr/shifts/shifts_api_service.dart` with `getMyShiftSchedule` and `getMyTeamAttendance`;
   - request and response models for both;
   - two paths in `APIKeys`;
   - full build_runner run (never `--build-filter`).

2. **My calendar** (`getMyShifts`): one call with `team: false`. Each day:

   | API day | Calendar cell |
   |---|---|
   | `shiftId` null | Not assigned |
   | `leave` set, full day (`leaveId` set) | Leave |
   | `shiftId` set, `isWorkingDay` false (any `offKind`) | Day off |
   | `shiftId` set, `isWorkingDay` true | Shift, colour from `shiftCategoryId` |

   - Start = the first period's `startTime`. End = the last period's `startTime` + `noOfMinutes`, so a night shift reads "23:00 – 07:00" on its start day.
   - `shiftCategoryId` null: the colour falls back to the start-time rule (`shiftPartOfDayAt`).
   - Times are shown in 12 or 24 hours from `timeFormat`.

3. **Day roster** (`getDayRoster`): two calls for the selected day, `team: true` and `team: false`, merged by `employeeId`. The user's own id comes from the `team: false` answer, so the "You" row is right whether or not the team call includes the user.
   - Keep only people whose `branchId` that day is the selected branch (on full-day leave: `homeBranchId`).
   - One card per shift (`shiftId`), coloured by category, then "On leave" (full-day leave only).
   - The shift type filter is applied in the app.
   - A non-manager gets an empty team list, so the roster has only their own row.
   - `isAssigned` of the roster = the user's own day has a `shiftId`.

4. **Missing / late pills, today only**: when the selected day is today, also call `GetMyTeamAttendance` and compare each member's `checkInAt` with their shift start. **Missing:** the shift started and there is no `checkInAt`. **Late:** `checkInAt` after the start. Other days show no pill. Needs B2 and B3.

5. **Filter lists** (`getFilterOptions`):
   - Shift types = the three fixed categories (Morning, Evening, Night), named from the app's translations (`S.current`).
   - Branches = `branches` of the team schedule of the current month; the user's own = `homeBranchId`.
   - A non-manager gets no branches, which the cubit already treats as "only me" (R23e). So `canSeeTeam: true` in `shifts_screen.dart` needs no permission id.

6. **Remove what the API can't give:**
   - the "more than one shift" dots and their legend entry;
   - a person listed in two groups;
   - the unused activities / requests data (`team_shift_details.dart`, `ShiftEmployee.activities` / `requests`), already a code review finding;
   - the "· to 25 Nov" part of the leave label: it is the leave type's name only;
   - department under the name becomes `positionName`.

7. **Swap** `FakeShiftsRepository` for the real one in `di/repository_injector.dart`. Delete the fake once a real response has been checked.

8. **Tests**: unit tests for the mapping (each row of the table in step 2, the branch filter, the type filter, the "You" row, late and missing), and update the existing 32 for the removed rules.

9. **Spec 004**:
   - add `api-contracts.md`;
   - change R5 (direct reports), R11 (colour from the category, no dots), R18 (one shift a day), R20 (pills today only, position, leave label), R23 (not assigned = `shiftId` null), R23a (where the branches come from);
   - close Q5, Q9, Q12, Q13 and Q16;
   - add a changelog entry and bump the version.

**Not in this plan:** the Home calendar shift event (R2, Q2). Neither API covers it.

## 4. Still needed from backend

| # | Question | Until answered |
|---|---|---|
| B1 | The full response shape with `leaveId`, `homeBranchId`, `source`, `shiftGroupId`, `shiftGroupIds`, or one sample response of each API. | Models are built from the PDF plus the names in §1. |
| B2 | The company's time zone: the shift start is company time, `checkInAt` is UTC. | Assumed: the phone is in the company's time zone. |
| B3 | Is there a grace period before a check in counts as late? | Assumed: none. |
| B4 | Standby (`offKind` 4): a day off, or its own label? | Shown as a day off. |
| B5 | When are both APIs on the dev server? | Nothing can be checked against real data. |

## 5. Decision kept for now

"Exactly one branch is always selected" (R23a) was made for a full hierarchy across branches. With direct reports only, the team is small. **The rule stays** as it is; the other choice is to show all direct reports and make the branch an optional filter (product owner to say).
