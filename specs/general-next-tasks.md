# TalentLink — General next tasks (outside the feature folders)

> **2026-12-16** · Tasks that come from backend docs or reviews before they are folded into a feature's own `next-tasks-open-questions.md`. When a task is done or moved into a feature folder, mark it here.

## 1. Violations list API update (backend PDF "Mobile APIs: My Violations & Team Violations", 2026-12-16)

Source: `~/Downloads/Mobile-Violations-APIs.pdf`. Affects 006 (violations) and the Home card (008). Checked against the code on `feature/shift-break-violation` @ `79f1d104`. Nothing changed in the app yet.

### What the PDF changes

- `GetMyViolations` and `GetTeamViolations` (`v2/Mobile/AttendanceHistory/`): no date filter; every line that is calculated and not locked; newest day first.
- Request `data.status`: `waiting` / `remarked` / `approved` / `rejected` / `all` (default `all`, both APIs). Any other value → **400**.
- **Breaking (Team):** the old `waiting` ("excuse sent, I didn't decide") is now `remarked`. `waiting` now means no excuse and no decision.
- Response: `totalCount` (the status asked, for paging), `allCount`, `waitingCount`, `remarkedCount`, `approvedCount`, `rejectedCount`. The counts always use the other filters, whatever the status.
- New item field `group` (`waiting` / `remarked` / `approved` / `rejected`). HR's decision wins over the manager's.
- `fromDate` / `toDate` removed (ignored if sent). `pageSize` max 200.
- Team: **403 `NotManager`** when the user has no team.

### 🔴 Breaking — do first

- [ ] 1. **Request status field.** The app sends `violationStatus` with `initial`; the server reads `status`. Send `status` with `waiting` / `remarked` / `approved` / `rejected`, and `all` (or nothing) for All. Rename `ViolationStatus.initial` → `waiting`, or map it.
  - Files: `request/get_violations_request.dart`, `violations_repository_implementation.dart` (`getViolations`).
- [ ] 2. **Response counts.** The app reads a `statusCounts` object; the server sends flat `allCount`, `waitingCount`, `remarkedCount`, `approvedCount`, `rejectedCount`. Replace `RemoteViolationStatusCounts`.
  - Files: `model/remote_violations_page.dart`, `domain/entities/violations/violations_page.dart`.
- [ ] 3. **Status from the server.** `AttendanceViolation.status` uses only `managerDecision`: it ignores HR's decision, and for overtime `true` means approved, not rejected. Map the new `group` field and use it as the status.
  - Files: `model/remote_violation_item.dart`, `domain/entities/violations/attendance_violation.dart`.
- [ ] 4. **Team to-do = `remarked`.** Everywhere "waiting for the manager" was assumed, use `remarked`.

### 🟡 Should change

- [ ] 5. **Remove the client-side status filter** (`ViolationsState.visible`, Q22 comment). The server filters now; two rules can hide cards.
- [ ] 6. **All chip number** = `allCount` (`ViolationsState.countOf(null)` sums the chips today).
- [ ] 7. **Home card numbers** (`violations_summary_cubit.dart`, Q17 fallback counts page 1 only):
  - [ ] needs my decision → `remarkedCount` of GetTeamViolations;
  - [ ] needs my remark → `waitingCount` of GetMyViolations (confirm with backend, see Q-B1);
  - [ ] then the calls can use a small `pageSize`.
- [ ] 8. **Overtime.** The app hides overtime rows (repository, Q18) but the server counts them, so chip numbers and `totalCount` are higher than the cards and pages can look short. Decide: show overtime, or ask backend for a filter (Q-B2).
- [ ] 9. **Remove `fromDate` / `toDate`** from `GetViolationsRequest`.
- [ ] 10. **403 `NotManager`** on GetTeamViolations: hide the Team tab / Home team number, no error.

### 🟢 Small checks

- [ ] 11. Page sizes (20 list, 50 Home) are under the 200 max; `hasMore` still works with `totalCount` per status.
- [ ] 12. `canRemark` / `canDecide` now match the PDF (remark again after a reject). Recheck the Q15 / Q16 / Q17 workarounds in `attendance_violation.dart`; e.g. `canDecide` adds `managerDecision == null`, which hides Accept / Reject when only HR is left.
- [ ] 13. Map the item `status` (`Pending` / `Manager` / `HR`) if the UI should show who decided.
- [ ] 14. Update `fake_violations_repository.dart` (new statuses and counts), the 006 spec (`api-contracts.md`, `next-tasks-open-questions.md`, `changelog.md`), run the full `build_runner`, run the tests.
- [ ] 15. Check on a device with an employee and a manager account: each chip, its number, paging, Arabic, a user with no team.

### 006 questions the PDF answers (fold into `006-violations/open-questions`)

| 006 Q | Answer from the PDF |
|---|---|
| Q17 | `waitingCount` = no excuse and no decision (both APIs). Every line is in one of four groups; the four counts add up to `allCount`. |
| Q21 (b), (c) | No date filter: every calculated, not locked line. Newest day first. |
| Q22 | Done by backend in another form: `status` in the request, flat counts in the response (not `violationStatus` / `statusCounts`). |
| Q24 | No `updated` group any more: four groups only. |

- [ ] Write these answers in `006-violations/open-questions` and close the questions.

### New questions for backend

| # | Question | Why |
|---|---|---|
| Q-B1 | Is `waitingCount` of GetMyViolations the same as "needs my remark" (`canRemark` and no excuse)? A line decided against me with no excuse: `waiting` or `rejected`? | The Home card number. |
| Q-B2 | Can the lists leave out overtime (a filter), or send overtime with its own count? | Counts vs cards shown (task 8). |
| Q-B3 | `group` for overtime: `approved` = overtime approved, `rejected` = refused? | Chip colours for overtime. |

- [ ] Send Q-B1 – Q-B3 to backend.
- [ ] Write their answers here and in `006-violations/open-questions`.
