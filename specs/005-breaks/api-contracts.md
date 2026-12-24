# 005 Breaks — API contracts

> **2026-12-24 · synced to changelog CL-17.** From backend's message "Mobile – Break Start / End APIs" and the Postman collection "TalentLink HR" (V2 / Home V2). **Not checked against a real response yet** (plan §0). Keys only; the envelope is the usual `TalentLinkHrRequest` / `TalentLinkResponse`.

## GetBreakPunchState

`POST v2/Mobile/Home/GetBreakPunchState`, `data: {}`. Called when Home first shows, the Home tab is opened again, the app comes back on Home, a check in / check out succeeds on Home (CL-17), after every Start / End, and by the refresh timer (R2, R4).

| Key | Type | Meaning |
|---|---|---|
| `hasBreak` | bool | false hides the Break button |
| `isCheckedIn` | bool | |
| `breakOpen` | bool | on a break now, or a break time open now? (A1). The app reads on break = `breakOpen || canEnd` (CL-13) |
| `canStart` / `canEnd` | bool | the server's yes / no for Start / End |
| `startMessage` / `endMessage` | string | why not; shown as the toast |
| `breakMinutes` / `breakMinutesLeft` | int | the current break; the real response sends the break's length in both even when not on break (30 / 30). The app uses `breakMinutesLeft` only on break with no `breakEndsAt` |
| `breakStartedAt` / `breakEndsAt` | UTC | the break in progress; `breakEndsAt` = due time |
| `requireFace` / `requireLocation` / `requireWifi` | bool | the punch checks |
| `checkInAt` / `checkOutAt` | UTC | today's timeline only when `timeline` is not sent |
| `timeline[]` | list | **Today's timeline** (CL-15): `code`, `name`, `at` (UTC), `time` ("HH:mm", not read), `minutes` (int?). Seen 2026-12-16: `{ code: "in", name: "Check in", at: "2026-12-16T07:53:50.85Z", time: "10:53", minutes: null }`. App: `in` → Check In, `out` → Check Out, `brk_s` → Break started, `brk_e` → Break ended (**assumed**, Q12), any other → the server's `name`; `minutes` > 0 adds "· 15 min"; a step with no readable `at` is dropped; server order kept |
| `breaks[]` | list | `name` (not read), `from`, `to` ("HH:mm", zone A3), `minutes`, `isFixed`, `maxTimes`, `taken`, `state` (`done` / `open` / `now` / `later` / `missed`) |

## InsertBreakPunch

`POST v2/Mobile/Home/InsertBreakPunch`, multipart:
- `requestbody`: envelope, `data` = `punchTypeSystemCode` (`brk_s` start, `brk_e` end), `fingerPrintNo`, `latitude`, `longitude`, `wifiNetworkName`, `ipAddress`, `macAddress`, `distance` (metres to the matched geofence; left out when none)
- `file`: the face photo, only when there is one

Response: `punchTime`, `punchTypeSystemCode`, `remainingTime`, `message`, `employeeName`.

## GetMyTeamAttendance (Team break status, CL-16)

`POST v2/Mobile/MyTeamAttendanceHistory/GetMyTeamAttendance`, the same API as the Shifts screen (spec 004). `data` = `{ from, to }` (`yyyy-MM-dd`, both today; they narrow `lines` only). The app reads `members[]` only ("the team today"):

| Field | Type | Use |
|---|---|---|
| `employeeId` | int | row id |
| `name` | string | row name, initials |
| `checkInAt` / `checkOutAt` | UTC | status (below) and "Checked in 09:05" under the name |
| `onBreak` | bool | **On break** |
| `attendedDays` | int | not read |

Status: `onBreak` → On break; else `checkOutAt` → Checked out; else `checkInAt` → Working; else Not checked in. No break start / due time per member, so no "Overrun" (late back) and no "Break taken" from this API (Q14). `isManager` and `lines` are not read. No real response seen yet (004 B1).

## Seen in a real response (2026-12-13)

A `GetBreakPunchState` from the device log matches the keys above, plus `breaks[].name`. Its envelope showed `version`, `statusCode` 200, `requestId`, `error: []`, `result`; `success` / `responseMessage` were not in the part of the log seen. **Check `success: true` is sent**: without it the app reads every answer as a failure. Not seen yet: an on-break response (format of `breakStartedAt` / `breakEndsAt`), an `InsertBreakPunch` response.

The stub (`BreaksStubRepository`) answers with `result` only (no envelope), no `breaks[].name`, always checked in, `breakMinutes` / `breakMinutesLeft` 0 when not on break, its own message texts.

## App reading

- Times ending in `At` are UTC; one sent without a zone is read as UTC too.
- Unknown `state` → `later`. Missing values → false / 0 / empty.
- Success = `success && statusCode == 200`; otherwise `responseMessage` is the error.
