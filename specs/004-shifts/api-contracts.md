# 004 Shifts — API contracts

> **Doc v0.9 · 2026-12-14 · synced to changelog CL-18**
> Source: backend's PDF `Mobile_Attendance_Remark_APIs.pdf`, page 2, "Mobile – My schedule / My team", and backend's written answers of 2026-12-14 ([api-integration-plan.md](api-integration-plan.md) §1).
> **No real response seen yet (B1).** The fields marked **B1** are named in backend's answers but not in the PDF.
> App side: `lib/src/data/sources/remote/talent_link_hr/shifts/` (Retrofit `ShiftsApiService`, requests, models) and `lib/src/data/repositories/shifts/shifts_repository_implementation.dart` (all the mapping, filtering and grouping).

Both are `POST v2/Mobile/...` with the usual envelope: `data` in; `success`, `statusCode`, `responseMessage`, `result` out. The app treats `success && statusCode == 200` as success, else shows the error card. The employees come from the token: there is no user id in `data`.

Open questions B1 – B5: [next-tasks-open-questions.md](next-tasks-open-questions.md).

## GetMyShiftSchedule

`POST v2/Mobile/Home/GetMyShiftSchedule`

| `data` | Type | App sends |
|---|---|---|
| `from`, `to` | DateTime | `yyyy-MM-dd`, both days included |
| `team` | bool | `false`: the user's own days. `true`: the employees they manage **directly**. A non-manager gets an empty `employees` list |

`result`:

| Field | Type | App |
|---|---|---|
| `timeFormat` | int, 12 \| 24 | 12: times as "11:00 PM"; else "23:00" |
| `shifts[]` | `{ id, name, shiftCategoryId?, periods[] }` | The shifts used by the returned days |
| `shifts[].shiftCategoryId` | int? 1 morning · 2 evening · 3 night | The colour and the shift type filter. Null: from the start time (morning from 05:00, evening from 12:00, night from 19:00) |
| `shifts[].periods[]` | `{ startTime: "HH:mm:ss", noOfMinutes }` | Company time (B2). Start = the first period's start. End = the last period's start + its minutes, so a night shift reads "23:00 – 07:00" on its start day. A split shift has 2 or more |
| `employees[]` | `{ employeeId, employeeName, positionName?, homeBranchId?, days[] }` | With `team: false`, the first one is the user |
| `employees[].positionName` | string? | Under the name in the roster |
| `employees[].homeBranchId` | int? **B1** | The user's own branch (the default one, R23a). The branch of someone on full-day leave, and of a day with no `branchId` |
| `days[]` | `{ date: "yyyy-MM-dd", shiftId?, isWorkingDay, offKind, leave?, leaveId?, branchId? }` | One per day. A night shift is on its start day only |
| `days[].leaveId` | int? **B1** | Set: an approved **full-day** leave |
| `days[].leave` | string? | The leave type's name, as saved (not translated). Also set for an approved half-day or short leave, which keeps the shift |
| `days[].branchId` | int? | Where they work that day; null: their own company (the app uses `homeBranchId`) |
| `branches[]` | `{ id, name }` | The branches the returned days use, to show `branchId` as a name. Not "the branches I can see" |

Named by backend but not read: `source`, `shiftGroupId`, `shiftGroupIds` (B1: types unknown, not needed).

**A day in the app**

| API day | Calendar cell | Roster |
|---|---|---|
| no day, or `shiftId` null | Not assigned | Not listed |
| `leaveId` set | Leave | "On leave" group, pill = `leave` |
| `shiftId` set, `isWorkingDay` false, any `offKind` (0 weekly day off, 1 rest day, 2 accumulated rest, 3 official holiday off, 4 standby (B4)) | Day off | Not listed |
| `shiftId` set, `isWorkingDay` true | The shift's colour | Its shift's group |

**Calls**

| Screen need | Call |
|---|---|
| My calendar (the page on screen) | `from` – `to` of the page, `team: false` |
| Day roster, no branch (employee) | the day, `team: false` |
| Day roster, a manager | the day, `team: false` and `team: true`, merged by `employeeId`. The user is whoever the `team: false` answer returns |
| Filter lists | this month, `team: false` (own `homeBranchId`) and `team: true` (`branches`). No employees in the team answer: no branch field |

## GetMyTeamAttendance

`POST v2/Mobile/MyTeamAttendanceHistory/GetMyTeamAttendance`

Called only for a manager's roster of **today**, for the Missing / Late pills.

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
