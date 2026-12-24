# 006 Attendance violations — API contracts

> **Doc v0.15 · 2026-12-24 · synced to changelog CL-32**
> Source: backend's PDFs "Mobile – Violations APIs" and "Mobile APIs: My Violations & Team Violations" (2026-12-16), Postman "TalentLink HR" (V2 / Attendance History V2) with the examples saved on 2026-12-14 (server "Development Temp"). What the server does: [api-integration-plan.md](api-integration-plan.md) §0a.
> App side: `lib/src/data/sources/remote/talent_link_hr/violations/` (Retrofit `ViolationsApiService`, requests, models with `mapToDomain`).

All are `POST v2/Mobile/AttendanceHistory/{name}` with the usual envelope: `data` in; `success`, `statusCode`, `responseMessage`, `result` out. The app treats `success && statusCode == 200` as success, else shows `responseMessage`.

**Proposed** = asked of backend by the app, not on the server yet. The app sends it and reads it when it comes.

## GetMyViolations / GetTeamViolations

Source: backend PDF "Mobile APIs: My Violations & Team Violations" (2026-12-16), seen on the test server the same day (CL-22). Every line that is calculated and **not locked**, newest day first. No date filter.

| `data` | Type | Notes |
|---|---|---|
| `status` | `"all"` (default) \| `"waiting"` \| `"remarked"` \| `"approved"` \| `"rejected"` | **Both APIs.** Any other value → 400. App: the chip's `ViolationStatus.name`, always sent (CL-22) |
| `pageNumber`, `pageSize` | int | Default 1 / 50, max 200. App: 20 a page; Home: page 1 of 50 (Q17 fallback) |
| `companyIds[]`, `employeeIds[]`, `attendanceTransactionTypeId` | Team only, optional; empty / null = all | Not sent |
| ~~`fromDate`, `toDate`~~ | | Removed by backend (ignored if sent). Still in `GetViolationsRequest`, never set (general task 9) |
| ~~`violationStatus`~~ | | Was proposed (Q22); removed from the app (CL-22) |

**Breaking (Team):** the old `status: "waiting"` ("an excuse was sent and I didn't decide") is now `remarked`; `waiting` now means no excuse and no decision. The app never sent the old value (CL-22).

Errors: **403 `NotManager`** on GetTeamViolations when the user has no team (not handled yet, general task 10).

`result`:

| Field | Meaning | App |
|---|---|---|
| `totalCount` | lines of the status asked (for paging) | Parsed, **not used** (CL-23): paging goes by the selected chip's count, the same number |
| `allCount` | every line (not locked) | `ViolationsPage.allCount`, the All chip |
| `waitingCount`, `remarkedCount`, `approvedCount`, `rejectedCount` | each status; the four add up to `allCount` | `ViolationsPage` fields, each chip; missing = 0. Always with the other filters applied, **whatever `status` was asked** |
| `violationCount`, `overtimeCount` | the lines by kind (both lists, new 2026-12-24). Seen: 3 + 1 = `allCount` 4 = waiting 2 + remarked 2 + approved 0 + rejected 0. **Not known: do they count decided lines too? (Q30)** | `ViolationsPage` fields, the Home card (CL-27); missing = 0 |
| `items[]` | one page | below |

Seen 2026-12-16 (Team, test server): `totalCount: 4` with `items: []` (Q29).

`items[]`:

| Field | App |
|---|---|
| `attendanceTypeId` | `id` (the violation), sent back by the details, the remark and the decisions. `attendanceId` is **not** found by them (CL-19) |
| `attendanceId`, `employeeId`, `isMine` | as is |
| `employeeName` | shown on team ones only |
| `date`, `dayName` | info card |
| `code` (`in`, `out`, `missing check in`, `missing check out`, `Absent`, `break late`, `missing break end`, `over time`, `Advance`, `Public Holiday`) | icon (lower case, default icon for others) |
| `kindName` | the type text |
| `isOvertime` | `true` → shown (CL-24), with an amber icon, pill and hint (CL-25) |
| `minutes`, `originalMinutes` | difference; `originalMinutes` set = someone changed the minutes by hand |
| `employeeRemark` | `remark` ("" = none) |
| `attachmentsCount`, `hasExcuse` | `hasExcuse` = an excuse or a file was sent |
| `managerDecision`, `hrDecision` | `null` not decided; `true` counted (violation) / approved (overtime); `false` excuse accepted (violation) / refused (overtime). HR's applies when HR decided |
| `group` | **the status** (CL-22): `waiting` \| `remarked` \| `approved` \| `rejected`. Missing or unknown → the app works it out from `managerDecision` / `hasExcuse` |
| `status` | who decided: `Pending` \| `Manager` \| `HR`. Not read (general task 13) |
| `statusText` | the pill text |
| `counted` | what applies now (null = not decided). Kept, not shown |
| `canRemark` | mine, not locked, not decided in my favour: Add excuse |
| `canDecide` | my team's, not locked, not processed: Accept / Reject; the app also needs `managerDecision == null` (Q15, R4) |
| `waitingMe` | my team's line with an excuse and no decision from me. Kept, not used (Q17) |
| `managerRemark`, `hrRemark`, `isLocked` (always false here), `isProcessed` | kept, not shown |

## SaveManagerDecisions (one or several)

`data.items[]`: `attendanceTypeId`, `count`, `remarks?`, `newDuration?`

| Decision | `count` | `newDuration` |
|---|---|---|
| Approve | `false` (Postman example) | from the details: the violation's minutes; bulk: `null` |
| Reject | `true` (**guess**, Q16) | from the details: the violation's minutes; bulk: `null` |
| Update (Save update) | `false`, sent as an Approve (CL-20, Q16) | the new minutes |

**Overtime (`isOvertime`) is the other way round (CL-24):** Approve and Save update = `true`, Reject = `false`. From the meaning of `managerDecision` above; not tried on the server yet.

`result`: `savedCount`, `failed[]` (`attendanceTypeId`, `error`, `message`). Partial: some can save while others fail. No violation comes back, so the app reloads the list.

## GetAttendanceRemarkDetails

`data`: `{ attendanceTypeId }` (Postman; the PDF says `{ id }`, Q20).
`result`: `attachments[]` (`id`, `fileName`, `filePath`; one with no path is dropped), `history[]` (`id`, `createdAt`, `userName?`, `role?`, `action?`, `oldDuration?`, `newDuration?`, `remarks?`). Seen with items on 2026-12-24: `filePath` is a full link; `action` "Remark", `role` "Employee"; `createdAt` has no time zone and looked about an hour ahead of the phone (Q19). `attachments[]` also has `fileSource` and `isDeleted` (both null, not read). There is no "get one violation" call.

## SaveAttendanceRemark (multipart)

- `requestbody`: the envelope as a JSON string, `data` = `attendanceTypeId`, `remarks`, `deletedAttachmentIds[]`. An `attendanceId` there answers 400 `NotFound` (CL-19).
- `file`: one part per new file (**guess** for several, Q12; never sent with a file).
- `result`: `true`.
- After a manager's decision the server should refuse it with a clear error (R16c, Q21a).
