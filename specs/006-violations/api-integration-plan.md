# 006 Attendance violations — API integration plan

> **2026-12-14. Steps 1 – 7 done in code (CL-11 – CL-16, not committed), except 7.3 (the device check). Q15 and Q22 decided by product; Q16 – Q21 still guesses, marked in the code.**
> Source: backend's PDF "Mobile – Violations APIs" (`Mobile_Attendance_Remark_APIs.pdf`) + Postman collection "TalentLink HR" (workspace "Hr new", folder V2 / Attendance History V2), read on 2026-12-14.
> **Real responses checked on 2026-12-14** (server "Development Temp", one account that is an employee and a manager): see §0a. Each of the 5 requests now has a saved example in Postman.
> Rule from 005: when the API returns something the app calculates today, use the API and keep the app simple.

## 0. Before starting

- Real responses are saved (§0a). Still not seen: a response with **files**, a non-empty **history**, a **Reject**, an **Update**, an **HR** decision, a locked one, and `waitingCount` above 0.
- The questions to backend are in [next-tasks-open-questions.md](next-tasks-open-questions.md) (Q15 – Q21); the one to product is Q22.

## 0a. What the real server does (2026-12-14)

Test data used: own violations 96613 (late check in) and 96622; team violations 96621, 96623 (early check out) and 96624 (overtime). A test remark was saved on 96613 and a test Approve on 96621; they are still on that server.

| Seen | Meaning for the app |
|---|---|
| New violation: `status: "Pending"`, `statusText: "Under review"`, `hasExcuse: false`, `managerDecision: null`, `counted: null` | initial |
| After the employee's remark: still `"Pending"` / `"Under review"`; only `hasExcuse: true` and `employeeRemark` change; `canRemark` stays `true` | remarked = `Pending` + `hasExcuse`. `canRemark` covers first remark and edit |
| After Approve (`count: false`): `status: "Manager"`, `statusText: "Not counted · Manager decision, waiting for HR"`, `managerDecision: false`, `counted: false`, `managerRemark` set | `managerDecision` holds the **`count` value**, so `false` = approved. **There is an HR step after the manager** |
| After the manager's decision `canDecide` is **still `true`** | The manager can change the decision until HR acts. **This is against R4** (Q15) |
| `canDecide: true` on a team violation with no remark | The same as R18 |
| `waitingCount: 0` and `waitingMe: false` everywhere, also with own violations that need a remark and team ones not decided; team `status: "waiting"` returned nothing | `waitingCount` is **not** "needs my remark" and not "can decide" (Q17). The Home card can't use it as planned |
| `code`: `"in"` (late check in), `"out"` (early check out), `"over time"` (overtime, `isOvertime: true`) | Overtime rows **do** come in the team list (Q18) |
| `originalMinutes: null` until the minutes are changed; `employeeRemark` / `managerRemark` are `""` when empty, `hrRemark` is `null` | Treat `""` and `null` the same |
| `date`: `"2026-12-13T00:00:00"`, no time zone; `dayName` in the request's language | Parse as a plain date |
| No `fromDate` / `toDate`: works, returned the same 2 violations | Period still unknown (Q21) |
| GetAttendanceRemarkDetails: `{ attendanceTypeId }` and `{ id }` both answer 200 with `attachments: []`, `history: []`, **also after a remark and a decision** | Q20 not settled (both empty). The history does not record remarks or decisions, or not yet (Q19): **the timeline may be empty** |
| SaveManagerDecisions with one good id and one unknown id: HTTP 200, `success: true`, `savedCount: 1`, `failed: [{ attendanceTypeId: 1, error: "NotFound", message: "This line wasn't found." }]` | Partial. `success: true` does not mean all saved: always read `failed` |
| SaveAttendanceRemark, text only, no `file` part: `result: true` | The file part is optional |
| Envelope: `version`, `statusCode`, `requestId`, `error[]`, `result`, `success`, `responseMessage`, `privileges` | The usual `TalentLinkResponse` |

## 1. What is known, and what is a guess

| Topic | Known (source) | Guess until answered |
|---|---|---|
| Approve | `count: false`, `newDuration: null` (Postman example, remark "excuse accepted") | |
| Reject | | `count: true`, `newDuration: null` (Q16) |
| Update | | `count: true`, `newDuration: <minutes>` (Q16). **Changed in CL-20:** sent as Approve, `count: false` + `newDuration` |
| Remark files | multipart, parts `requestbody` + **`file`** (Postman) | several files = the `file` part repeated |
| Removed files on an edit | `deletedAttachmentIds` (PDF, Postman) | |
| Dates in a request | `"yyyy-MM-dd"` (Postman) | |
| Details request body | PDF: `{ id }`. Postman: `{ attendanceTypeId }` | **Postman** (`attendanceTypeId`) (Q20) |
| Status of a violation | `status`: `"Pending"`, `"Manager"` seen (§0a); more exist (HR, locked) | see §3 G4 (Q15) |
| Home card numbers | `waitingCount` was 0 while violations needed a remark (§0a) | Not usable until Q17 is answered; see §3 "Home card" |

## 2. The APIs

All are `POST v2/Mobile/AttendanceHistory/{name}`, with the usual envelope (`data` in, `result` out). The base URL already ends in `/api/v2/`.

**GetMyViolations**
- `data`: `fromDate?`, `toDate?`, `pageNumber`, `pageSize`
- `result`: `totalCount`, `waitingCount`, `items[]` (MobileViolationItem)

**GetTeamViolations**
- `data`: `companyIds[]?`, `fromDate?`, `toDate?`, `employeeIds[]?`, `attendanceTransactionTypeId?`, `status?` (`"waiting"` | `"all"`), `pageNumber`, `pageSize`
- `result`: the same as GetMyViolations

**MobileViolationItem**
`attendanceTypeId` (the violation's id), `attendanceId`, `employeeId`, `employeeName`, `isMine`, `date?`, `dayName`, `code`, `kindName`, `isOvertime`, `minutes?`, `originalMinutes?`, `isLocked`, `isProcessed`, `employeeRemark?`, `attachmentsCount`, `hasExcuse`, `managerDecision?` (bool), `managerRemark?`, `hrDecision?` (bool), `hrRemark?`, `status`, `statusText`, `counted?`, `canRemark`, `canDecide`, `waitingMe`

**SaveManagerDecisions** (one or several)
- `data`: `items[]`: `attendanceTypeId`, `count` (bool), `remarks?`, `newDuration?`
- `result`: `savedCount`, `failed[]`: `attendanceTypeId`, `error`, `message`
- **Partial**: some can save while others fail. It does not return the changed violations.

**GetAttendanceRemarkDetails**
- `data`: `attendanceTypeId` (Q20)
- `result`: `attachments[]` (`id`, `fileName`, `filePath`), `history[]` (`id`, `createdAt`, `userName?`, `role?`, `action?`, `oldDuration?`, `newDuration?`, `remarks?`)
- It does **not** return the violation itself. There is no "get one violation" API.

**SaveAttendanceRemark** (multipart)
- `requestbody`: the envelope with `data` = `attendanceTypeId`, `remarks?`, `deletedAttachmentIds[]?`
- `file`: the new files
- `result`: `true`

## 3. What changes in the app (the 12 gaps)

| # | Today (sample data) | With the API | Decision |
|---|---|---|---|
| G1 | The details load one violation by id (`getViolation`) | No such API | The list gives the violation to the details in `ViolationDetailsArgs`; the details then call GetAttendanceRemarkDetails for files and history |
| G2 | After a failed save, `_onSaveFailed` loads the violation again to see if a manager closed it (R16c) | No such API | Show the server's message; pop with `true` so the list reloads. If the error has a code for "already decided" (Q21), show "Closed by manager" |
| G3 | The whole list in one call; status chips filter on the phone, with counts (R11) | Pages; only `totalCount` and `waitingCount`; the team filter is `waiting` / `all` only | **Product, Q22.** Proposal: load more on scroll; chips become **All / Waiting**, with `totalCount` and `waitingCount`; on My violations "Waiting" filters the loaded pages |
| G4 | `ViolationStatus`: initial, remarked, approved, rejected, updated | `status` string + flags, and an HR step | From §0a: `managerDecision == null` → initial, or remarked with `hasExcuse`; `managerDecision == false` → approved; `== true` → rejected, or updated when `originalMinutes != null` (guess, Q16; **CL-20:** no updated status, `true` is always rejected). **The pill shows the server's `statusText`** (it also tells the HR step); the app's status is only for colours and chips. "Closed" for the app = `!canRemark` (mine) / `!canDecide` (team), not the status |
| G5 | `decide(decision, note, minutes)` | `count`, `remarks`, `newDuration` | §1 |
| G6 | Bulk is all or nothing and returns the changed ones (R29) | Partial, returns `savedCount` + `failed[]` | Reload the list after every bulk save. All saved: "3 violations approved". Some failed: "2 of 3 saved" and the failed ones stay picked. R29 changes; Q6 closed |
| G7 | `sendRemark` returns the violation | Returns `true` | Details pop / reload from the list after a save |
| G8 | 6 types as an enum, labels and icons in the app | `code` + `kindName`, `isOvertime` | Label = `kindName`. Icon by `code`, with a default icon for an unknown code (Q18). Overtime rows: hide until Q18 says to show them |
| G9 | `needsMyRemark`, `canEditRemark`, `canDecide`, `needsMyDecision` worked out from the status | `canRemark`, `canDecide`, `waitingMe` | Use the server's: remark form = `isMine && canRemark`; decision = `!isMine && canDecide`; "your turn" (red line) = `waitingMe` |
| G10 | Info card rows: shift, expected, actual | Not sent | The rows hide by themselves; add `dayName`. No code change needed beyond the entity |
| G11 | Timeline step: status, `isMe`, `isSystem`, `isEdited` | `action`, `role`, `userName`, `oldDuration`, `newDuration`, `remarks` | Draw `action` (or `role`) as the title, `userName`, time, `remarks`, "22 → 10 min" when the durations differ. No "edited", no "me" (Q19) |
| G12 | `id` is a `String`; `minutes` is never null | `attendanceTypeId` int; `minutes?` | `id` becomes `int`; `hasMinutes` = `minutes != null && minutes > 0` |

Also:
- **Home card** (`ViolationsSummaryCubit`): `waitingCount` does not give the numbers (§0a, Q17). Until backend fixes or explains it: load the first page of each list and count on the phone, needs my remark = `isMine && canRemark && !hasExcuse`, needs my decision = `!isMine && canDecide && hasExcuse && managerDecision == null`. It is wrong above one page; ask backend for the two counts (Q17).
- **Which tab opens** (R7, R33): the same two numbers.
- **Team permission** (Q2): `checkEssPermission(RequestTypeId.myTeamAttendance)`, already written as a comment in `violations_screen.dart`; also in `home_violations_card_widget.dart`. Confirm the id with backend.
- **Period**: the API takes `fromDate` / `toDate`; the screen has no date filter. Send none until Q21 says what that returns.

## 4. Steps

### Step 1 — Data layer (no backend answer needed)
1. `api_keys.dart`: `getMyViolations`, `getTeamViolations`, `saveManagerDecisions`, `getAttendanceRemarkDetails`, `saveAttendanceRemark` (`"Mobile/AttendanceHistory/..."`).
2. New Retrofit `ViolationsApiService` (`data/sources/remote/talent_link_hr/violations/`), like `BreaksApiService`: four `@Body() TalentLinkHrRequest` calls; `saveAttendanceRemark` with `@MultiPart`, `@Part('requestbody') String`, `@Part('file') List<MultipartFile>`.
3. Requests: `GetViolationsRequest` (my + team fields, nulls left out), `SaveManagerDecisionsRequest` (+ item), `AttendanceRemarkDetailsRequest`, `SaveAttendanceRemarkRequest`.
4. Responses, every field nullable, with `mapToDomain`: `RemoteViolationsPage`, `RemoteViolationItem`, `RemoteManagerDecisionsResult` (+ failed item), `RemoteAttendanceRemarkDetails` (+ attachment, history step).
5. Run the full build_runner (never `--build-filter`).

### Step 2 — Domain
1. `AttendanceViolation`: `id` int, `attendanceId`, `employeeId`, `kindName`, `code`, `isOvertime`, `dayName`, `minutes?`, `originalMinutes?`, `managerRemark`, `hrRemark`, `statusText`, `attachmentsCount`, `canRemark`, `canDecide`, `waitingMe`. Remove `shiftName`, `shiftTime`, `expected`, `actual`, `timeline`. The getters (`needsMyRemark`, `canEditRemark`, `canDecide`, `needsMyDecision`) read the server flags (G9); `status` is mapped in one place (G4).
2. New `ViolationsPage` (`items`, `totalCount`, `waitingCount`), `ViolationDetails` (`attachments`, `history`), `ViolationHistoryStep`, `ViolationDecisionsResult` (`savedCount`, `failed`).
3. `ViolationsRepository`:
   - `getViolations({team, waitingOnly, page, pageSize})` → `ViolationsPage`
   - `getDetails(id)` → `ViolationDetails` (replaces `getViolation`)
   - `sendRemark({id, remark, newFiles, deletedIds})` → success
   - `decide(items)` → `ViolationDecisionsResult` (one call for single and bulk; replaces `decide` + `decideMany`)
4. Use cases follow: `GetViolationsUseCase`, `GetViolationDetailsUseCase`, `SendViolationRemarkUseCase`, `DecideViolationsUseCase`; `GetViolationUseCase` and `DecideViolationUseCase` removed. Update `use_case_injector.dart`.

### Step 3 — Real repository
1. `ViolationsRepositoryImplementation` (`data/repositories/violations/`), like `BreaksRepositoryImplementation`: success = `success && statusCode == 200`, else `DataFailed(responseMessage)`.
2. `sendRemark`: `MultipartFile.fromFile` for each new file (id 0); `deletedAttachmentIds` = sent ids no longer in the form.
3. Swap in `di/repository_injector.dart`. `FakeViolationsRepository` moves to the new contract and stays for the tests.

### Step 4 — Cubits
1. `ViolationsCubit`: pages (`loadMore()`, `hasMore`), `totalCount`, `waitingCount`; the filter is All / Waiting (G3); `reload()` goes back to page 1; `decideSelected` handles a partial result (G6).
2. `ViolationDetailsCubit`: `load(violation)` takes the violation from the list, then `getDetails`; `submitRemark` sends new files + deleted ids; `decide` builds one item (G5); after a save `hasChanged` and, as the API returns no violation, the screen pops to the reloaded list (G7); `_onSaveFailed` without the second load (G2).
3. `ViolationsSummaryCubit`: `waitingCount` of two `pageSize: 1` calls.
4. Every public function keeps its "called when" comment.

### Step 5 — Screens
1. `ViolationDetailsArgs`: the violation instead of the id; `routes_manager.dart`.
2. List: load more at the end of the list; chips (G3); the bulk snack bars (G6); `kindName` and the default icon (G8).
3. Details: info card (G10), timeline from `history` (G11), files from the details call, the pill from the mapped status or `statusText` (G4).
4. Permission instead of `canSeeTeam: true` (two places).
5. Strings: partial save, load more error. Remove the unused ones listed in CL-4.

### Step 6 — Spec
Update the rules that changed (R3, R11, R16c, R29, the screen layout), the tech doc §0 – §2, close the answered questions, add `api-contracts.md` from §2 once a real response is saved, and a changelog entry per step.

### Step 7 — Check
1. Fix the 72 tests (most build on the old entity and the fake's old contract); add tests for paging, the partial bulk result and the status mapping.
2. `flutter analyze`, the full build_runner.
3. On a device, dev build, an employee and a manager account: S1 – S8, a remark with a camera photo and a PDF, an edit that removes a file, a bulk save where one fails, Arabic.

## 5. Risks

- **The status mapping (G4) is a guess.** A wrong one shows a closed violation as open, or the other way. The buttons are safe either way: they follow `canRemark` / `canDecide`.
- **Chips (G3) change what the user sees.** Don't build step 4.1 before Q22 is answered.
- **HR step, confirmed (§0a).** After a manager's decision the status is "waiting for HR" and `canDecide` stays `true`, so the manager can decide again. R4 ("a closed violation can't change") and R16c are not what the server does. Product must choose: follow the server, or hide the decision after the first one (Q15).
- **The timeline may be empty** (§0a): R17a's timeline has nothing to show until the history returns steps.
- **Overtime rows come in the team list** (§0a); the screens are written for violations only.
