# 005 Breaks — API contracts

> **2026-12-13 · synced to changelog CL-13.** From backend's message "Mobile – Break Start / End APIs" and the Postman collection "TalentLink HR" (V2 / Home V2). **Not checked against a real response yet** (plan §0). Keys only; the envelope is the usual `TalentLinkHrRequest` / `TalentLinkResponse`.

## GetBreakPunchState

`POST v2/Mobile/Home/GetBreakPunchState`, `data: {}`.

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
| `checkInAt` / `checkOutAt` | UTC | for today's timeline |
| `breaks[]` | list | `name` (not read), `from`, `to` ("HH:mm", zone A3), `minutes`, `isFixed`, `maxTimes`, `taken`, `state` (`done` / `open` / `now` / `later` / `missed`) |

## InsertBreakPunch

`POST v2/Mobile/Home/InsertBreakPunch`, multipart:
- `requestbody`: envelope, `data` = `punchTypeSystemCode` (`brk_s` start, `brk_e` end), `fingerPrintNo`, `latitude`, `longitude`, `wifiNetworkName`, `ipAddress`, `macAddress`, `distance` (metres to the matched geofence; left out when none)
- `file`: the face photo, only when there is one

Response: `punchTime`, `punchTypeSystemCode`, `remainingTime`, `message`, `employeeName`.

## Seen in a real response (2026-12-13)

A `GetBreakPunchState` from the device log matches the keys above, plus `breaks[].name`. Its envelope showed `version`, `statusCode` 200, `requestId`, `error: []`, `result`; `success` / `responseMessage` were not in the part of the log seen. **Check `success: true` is sent**: without it the app reads every answer as a failure. Not seen yet: an on-break response (format of `breakStartedAt` / `breakEndsAt`), an `InsertBreakPunch` response.

The stub (`BreaksStubRepository`) answers with `result` only (no envelope), no `breaks[].name`, always checked in, `breakMinutes` / `breakMinutesLeft` 0 when not on break, its own message texts.

## App reading

- Times ending in `At` are UTC; one sent without a zone is read as UTC too.
- Unknown `state` → `later`. Missing values → false / 0 / empty.
- Success = `success && statusCode == 200`; otherwise `responseMessage` is the error.
