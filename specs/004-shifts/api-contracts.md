# 004 Shifts — API contracts

> **Doc v0.14 · 2026-12-24 · synced to changelog CL-25**
> Source: backend's PDF `Mobile_Attendance_Remark_APIs.pdf`, page 2, "Mobile – My schedule / My team", and backend's written answers of 2026-12-14 ([api-integration-plan.md](api-integration-plan.md) §1).
> Checked against real responses of the Development Temp server on 2026-12-22 (saved as examples in Postman), and again on 2026-12-24 with the styles (Dec 2026 and Jan 2027, 44 employees; a short one is saved in Postman). It is not on the Development server yet.
> App side: `lib/src/data/sources/remote/talent_link_hr/shifts/` (Retrofit `ShiftsApiService`, requests, models) and `lib/src/data/repositories/shifts/shifts_repository_implementation.dart` (all the mapping, filtering and grouping).

All are `POST v2/Mobile/...` with the usual envelope: `data` in; `success`, `statusCode`, `responseMessage`, `result` out. The app treats `success && statusCode == 200` as success, else shows the error card. The employees come from the token: there is no user id in `data`.

Open questions B1 – B5: [next-tasks-open-questions.md](next-tasks-open-questions.md).

## GetMyShiftSchedule

`POST v2/Mobile/Home/GetMyShiftSchedule`

| `data` | Type | App sends |
|---|---|---|
| `from`, `to` | DateTime | `yyyy-MM-dd`, both days included |
| `companyIds`, `shiftIds` | int[]? | **Not sent.** They filter **by day**: a day worked in another company or shift is dropped, for the user too, and their calendar would show it as not assigned. The app gets the same result by comparing `branchId` (checked for 3 companies) |

`team` is ignored by the server since 2026-12: the answer always has the user and their team.

`result`:

| Field | Type | App |
|---|---|---|
| `timeFormat` | int, 12 \| 24 | 12: times as "11:00 PM"; else "23:00" |
| `shifts[]` | `{ id, name, shiftCategoryId?, periods[] }` | The shifts used by the returned days |
| `shifts[].shiftCategoryId` | int? 1 morning · 2 evening · 3 night | The order of the groups, and the colour when there is no `style`. Null: from the start time (morning from 05:00, evening from 12:00, night from 19:00) |
| `shifts[].style`, `days[].style`, `styles[]` | `{ kind, name, icon?, color, backgroundColor, shiftCategoryId }` | The look (R11). `kind`: `work`, `leave`, `holiday`, `off`, `none`. `name` is translated (`langId`). `icon` is a Font Awesome name, null for `none`; the app maps it to a Material icon, an unknown one to a clock. Colours `#RRGGBB`. `styles[]` is the legend |
| `days[].officialHoliday` | string? | The holiday's name. **40 of 85 holiday days seen were working days** (`isWorkingDay` true, `style.kind` `holiday`) |
| `days[].changeReason` | string? | Why the shift isn't the planned one, translated. **Sent only on a changed day** (2 of 1,364 days in Jan 2027), not null on the others |
| `days[].isMyBranch` | bool | False: the employee works outside their own branch that day (R20). Missing = true |
| `shifts[].periods[]` | `{ startTime: "HH:mm:ss", noOfMinutes }` | Company time (B2). Start = the first period's start. End = the last period's start + its minutes, so a night shift reads "23:00 – 07:00" on its start day. A split shift has 2 or more |
| `employees[]` | `{ employeeId, employeeName, positionName?, homeBranchId?, days[] }` | The user and their team; the user is the one with the phone's `employeeId`, in any position |
| `employees[].positionName` | string? | Under the name in the roster |
| `employees[].homeBranchId` | int? **B1** | The user's own branch (the default one, R23a). The branch of someone on full-day leave, and of a day with no `branchId` |
| `days[]` | `{ date: "yyyy-MM-dd", shiftId?, isWorkingDay, offKind, leave?, leaveId?, branchId? }` | One per day. A night shift is on its start day only |
| `days[].leaveId` | int? **B1** | Set: an approved **full-day** leave |
| `days[].leave` | string? | The leave type's name, as saved (not translated). Also set for an approved half-day or short leave, which keeps the shift |
| `days[].branchId` | int? | Where they work that day; null: their own company (the app uses `homeBranchId`) |
| `branches[]` | `{ id, name }` | The branches the returned days use, to show `branchId` as a name. Not "the branches I can see" |

Not read: `groups` (rotation groups such as "Group A (Day / Night)", **not** the groups of the roster), `source`, `shiftGroupId(s)`, `requirements`, `coverages`, `canEdit`, `groupRules`, `holidayDecisions`, `holiday`, `isDayChange`, `leaveAfterPlan`.

**A day in the app**

| API day | Calendar cell | Roster |
|---|---|---|
| no day, or `shiftId` null | Not assigned | Not listed |
| `leaveId` set | Leave | "On leave" group, pill = `leave` |
| `shiftId` set, `isWorkingDay` false, `style.kind` `holiday` | Official holiday | Not listed |
| `shiftId` set, `isWorkingDay` false, else, any `offKind` (0 weekly day off, 1 rest day, 2 accumulated rest, 3 official holiday off, 4 standby (B4)) | Day off | Not listed |
| `shiftId` set, `isWorkingDay` true | The shift's look; on a holiday also a flag | Its shift's group |

## GetShifts

`POST v2/Mobile/Home/GetShifts`, `data`: null. `result`: `[{ id, name, kind, icon, color, backgroundColor }]` (the last four since 2026-12-24), the chips of the filter.

- **B6:** it has no company parameter. The same 5 shifts come back whatever company is sent (tried in the envelope's `companyId` and in `data`).
- It can leave out a shift the schedule uses (id 95, of the parent company): that one can't be picked.

## GetCompaniesAndEmployeesList

`POST v2/Mobile/MyTeamRequests/GetCompaniesAndEmployeesList`, `data`: `{ employeeId }`. Shared with other screens. Only `allowedCompanies[].companyId` / `companyName` are used here. It can leave out the user's own company.

**Calls**

| The user | Calls |
|---|---|
| opens the screen, taps Retry | GetMyShiftSchedule (the page), GetShifts, GetCompaniesAndEmployeesList |
| changes Week / Month, moves the calendar | GetMyShiftSchedule |
| picks a day, applies other shifts | none |
| picks another company in the sheet | GetShifts |
| applies another company | GetMyShiftSchedule, GetShifts |

## GetMyTeamAttendance

`POST v2/Mobile/MyTeamAttendanceHistory/GetMyTeamAttendance`

**Not called by this screen since CL-21** (the breaks feature uses it). Kept for B7.

| `data` | Type | App sends |
|---|---|---|
| `from`, `to` | DateTime | Today, `yyyy-MM-dd` (they narrow `lines` only) |
| `employeeId` | int? | Not sent (the whole team) |

`result`:

| Field | Type | App |
|---|---|---|
| `isManager` | bool | Not read (the schedule's empty team answer says the same) |
| `members[]` | `{ employeeId, name, checkInAt?, checkOutAt?, onBreak, attendedDays }` | The team **today** |
| `members[].checkInAt` | DateTime? UTC | Compared with the shift start (company time, B2: the phone is taken to be in the company's time zone). **Missing:** the shift started, no `checkInAt`. **Late:** `checkInAt` after the start (B3: no grace period). Someone not in `members`: no pill |
| `lines[]` | the team's violations / overtime of the period | Not read: no violations work here; lates and absences there come only after the attendance calc |

If this call fails, the roster still shows, with no pills.

## Not covered by either API

- The Home calendar shift event (R2, Q2).
- The user's own check in: their row gets a pill only if `members` includes them.
