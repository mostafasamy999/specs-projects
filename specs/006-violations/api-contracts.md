# 006 Attendance violations — API contracts

> **Doc v0.11 · 2026-12-14 · synced to changelog CL-16**
> Source: backend's PDF "Mobile – Violations APIs", Postman "TalentLink HR" (V2 / Attendance History V2) with the examples saved on 2026-12-14 (server "Development Temp"). What the server does: [api-integration-plan.md](api-integration-plan.md) §0a.
> App side: `lib/src/data/sources/remote/talent_link_hr/violations/` (Retrofit `ViolationsApiService`, requests, models with `mapToDomain`).

All are `POST v2/Mobile/AttendanceHistory/{name}` with the usual envelope: `data` in; `success`, `statusCode`, `responseMessage`, `result` out. The app treats `success && statusCode == 200` as success, else shows `responseMessage`.

**Proposed** = asked of backend by the app, not on the server yet. The app sends it and reads it when it comes.

## GetMyViolations / GetTeamViolations

| `data` | Type | Notes |
|---|---|---|
| `pageNumber`, `pageSize` | int | App: 20 a page; Home: page 1 of 50 (Q17) |
| `fromDate`, `toDate` | string? | Not sent (Q21b) |
| `companyIds[]`, `employeeIds[]`, `attendanceTransactionTypeId` | Team only, optional | Not sent |
| `status` | `"waiting"` \| `"all"`, team only | Not sent |
| `violationStatus` | **Proposed** (Q22): `"initial"` \| `"remarked"` \| `"approved"` \| `"rejected"` \| `"updated"` | Sent when a chip other than All is on. The app no longer sends `"updated"` (CL-20) |

`result`: `totalCount`, `waitingCount` (not used, Q17), **proposed** `statusCounts { initial, remarked, approved, rejected, updated }` (Q22; the app doesn't read `updated`, CL-20, Q24), `items[]`:

| Field | App |
|---|---|
| `attendanceTypeId` | `id` (the violation), sent back by the details, the remark and the decisions. `attendanceId` is **not** found by them (CL-19) |
| `attendanceId`, `employeeId`, `isMine` | as is |
| `employeeName` | shown on team ones only |
| `date`, `dayName` | info card |
| `code` (`in`, `out`, `over time`, …) | icon (lower case, default icon for others) |
| `kindName` | the type text |
| `isOvertime` | `true` → dropped (Q18) |
| `minutes`, `originalMinutes` | difference; `originalMinutes` set = the manager changed the minutes |
| `employeeRemark` | `remark` ("" = none) |
| `attachmentsCount`, `hasExcuse` | `hasExcuse` = remarked |
| `managerDecision` | `null` open; `false` approved; `true` rejected (G4, Q16, Q23) |
| `managerRemark`, `hrDecision`, `hrRemark`, `counted`, `isLocked`, `isProcessed`, `waitingMe` | kept, not shown |
| `status`, `statusText` | `statusText` is the pill text |
| `canRemark`, `canDecide` | the buttons, and only while `managerDecision == null` (Q15, R4) |

## SaveManagerDecisions (one or several)

`data.items[]`: `attendanceTypeId`, `count`, `remarks?`, `newDuration?`

| Decision | `count` | `newDuration` |
|---|---|---|
| Approve | `false` (Postman example) | from the details: the violation's minutes; bulk: `null` |
| Reject | `true` (**guess**, Q16) | from the details: the violation's minutes; bulk: `null` |
| Update (Save update) | `false`, sent as an Approve (CL-20, Q16) | the new minutes |

`result`: `savedCount`, `failed[]` (`attendanceTypeId`, `error`, `message`). Partial: some can save while others fail. No violation comes back, so the app reloads the list.

## GetAttendanceRemarkDetails

`data`: `{ attendanceTypeId }` (Postman; the PDF says `{ id }`, Q20).
`result`: `attachments[]` (`id`, `fileName`, `filePath`; one with no path is dropped), `history[]` (`id`, `createdAt`, `userName?`, `role?`, `action?`, `oldDuration?`, `newDuration?`, `remarks?`; seen empty, Q19). There is no "get one violation" call.

## SaveAttendanceRemark (multipart)

- `requestbody`: the envelope as a JSON string, `data` = `attendanceTypeId`, `remarks`, `deletedAttachmentIds[]`. An `attendanceId` there answers 400 `NotFound` (CL-19).
- `file`: one part per new file (**guess** for several, Q12; never sent with a file).
- `result`: `true`.
- After a manager's decision the server should refuse it with a clear error (R16c, Q21a).
