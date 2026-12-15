# 006 Attendance violations — Next tasks and open questions (HIGH-LEVEL)

> **Doc v0.11 · 2026-12-15 · synced to changelog CL-21**

## 1. Next tasks

Done (CL-1): Home card, list, details, remark, single and bulk decisions, against sample data; 18 tests.

1. **Check it on a device** (dev build): Home card, both scopes, chips, remark and edit, approve / reject / update (saved as approve, CL-20), select mode (Select, long press, Select all, chip drops picks, back), the bulk sheet, Arabic.
2. **Fix what the code review found (2026-11-29):**
   - a pull to refresh that fails while the list has items shows nothing; show the error snack bar.
3. **Notification:** get the real `view` code (Q1), put it in `RequestReferenceConfig.attendanceViolation`, then test push (app open, in the background, closed) and the notifications list on a device.
4. **Answer the open questions**, at least Q1, Q2, Q6.
5. **Connect the real API**: **done in code** (CL-11 – CL-16, not committed), plan steps 1 – 7 except the device check (7.3). Still to do: run it against the server with an employee and a manager account (S1 – S8, a remark with a camera photo and a PDF, an edit that removes a file, a bulk save where one fails, paging, Arabic), and send backend the asks for Q15 and Q22.
6. **Maestro flows** for S1–S8.
7. **Clean up after CL-20:** remove the unused `ViolationNotice.updated`, `vioUpdatedNotice` and `vioStatusUpdated`, fix the comments that still name Update, run `dart format` on the repository.

## 2. Open questions

| # | Question | To | Status | Why it matters |
|---|---|---|---|---|
| Q1 | Which `view` (push) / `viewCode` (notifications list) does a violation notification send? One for all, or one each for "new violation", "remark sent" and "manager decided"? | Backend | Assumed: `attendanceViolationDetails` | R33. With another code the app only shows the message. Change it in `RequestReferenceConfig.attendanceViolation`. |
| Q2 | Which ESS permission shows My team? | Backend | Assumed (CL-15): `RequestTypeId.myTeamAttendance` (id 6165), the one 004 uses. **Confirm the id** | R10. |
| Q3 | Is My team everyone under the manager in the hierarchy, or only direct reports? | Product + Backend | Assumed: hierarchy, as in 004 (R10) | |
| Q4 | Can a manager decide a violation the employee never remarked? | Product | **Closed** (CL-9): yes (R18) | |
| Q5 | Bulk Update: the same minutes on each (up to the shortest), or a reduction (−10 min each) or a percentage? | Product | **Closed** (CL-4): bulk Update removed | R28. |
| Q6 | Bulk decision on the API: all or nothing, or partial with a result per id? | Backend | **Closed** (CL-10): partial, `savedCount` + `failed[]`. R29 changes when the API is connected (plan G6) | Error handling and what the user sees. |
| Q7 | A summary endpoint for the Home card, or count from the lists? | Backend | Answered in part (CL-10): no summary endpoint; both lists return `waitingCount`, so a `pageSize: 1` call is enough. Its meaning: Q17 | Loading two full lists for two numbers. |
| Q8 | What does each decision mean for payroll (approved = excused, rejected = deducted)? Since CL-20 an update is an approve (`count: false`) with new minutes: are the new minutes deducted or not? | Product | Open | Shown to the employee? |
| Q9 | Can a manager change a decision, or the employee answer it? | Product | Assumed: no (R4) | |
| Q10 | Should single Approve / Reject in the details ask for confirmation like the bulk sheet? | Product + Design | Open | Consistency (R19 vs R26). |
| Q11 | Which violation types exist on the server, and are break overrun and missed break (005 Q2) among them? | Backend | Open | R1. |
| Q12 | Remark files: the most files, the largest size, the allowed types? Uploaded with the remark (multipart) or first on their own? How are kept and removed files sent on an edit? | Backend + Product | Answered in part (CL-10): with the remark, multipart (`requestbody` + `file`); removed files as `deletedAttachmentIds`. Limits still open | The API and the messages to the user. |
| Q13 | Is there a deadline for the remark, after which the violation closes by itself or becomes the manager's turn? (was part of Q4) | Product | Open | An initial one nobody acts on stays open. |
| Q14 | The employee sends a remark while the manager has the initial violation open: should the server refuse the decision until the manager has seen the remark? | Product + Backend | Open. Today the decision is saved | The manager could decide without seeing the remark (R18). |
| Q15 | What are the `status` values of a violation, and what do `managerDecision`, `hrDecision`, `counted`, `isLocked`, `isProcessed` mean for each? Is there an HR step after the manager, and can the manager still decide then? | Backend + Product | Answered in part (2026-12-14, plan §0a): `Pending`, `Manager` seen; `managerDecision` = the `count` value; an HR step exists and the manager can still decide after deciding. Open: the other values. **Decided** (product, CL-14): R4 stays; the app hides the decision and the remark once `managerDecision` is set. Backend is asked to return `canDecide: false` (and `canRemark: false`) after the manager's decision and to refuse a second one | The status pill, the chips, what is "closed" (R2, R4). |
| Q16 | SaveManagerDecisions: Approve is `count: false` (Postman example). Is Reject `count: true`? Since CL-20 an update is sent as Approve, `count: false` + `newDuration`: does the server apply the new minutes with `count: false`? A decision from the details always sends `newDuration` (the same minutes when unchanged, Reject too): is that read as a change? | Backend | Open. Reject `count: true` assumed (CL-13, marked Q16 in the code); Update changed by the user (CL-20) | A wrong value saves the opposite decision, or minutes that are never deducted. |
| Q17 | `waitingCount`: in GetMyViolations is it "waiting for my remark", and in GetTeamViolations "waiting for my decision" (the same as `waitingMe`)? | Backend | Open, and **not** as assumed: it was 0 while own violations needed a remark and team ones were not decided (plan §0a). What does it count? Can the API return the two Home numbers? **Fallback in use** (CL-14): Home counts on page 1 (50) of each list | The Home card and the tab that opens (R5 – R7, R33). |
| Q18 | Which `code` values exist (answers Q11)? Do overtime rows (`isOvertime`) come in these lists, and should the app show them? | Backend + Product | Answered in part: `in`, `out`, `over time` seen; overtime rows do come in the team list. Open: the full list, and show overtime or not. Hidden in the app (CL-13) | Icons, and a screen written for violations only. |
| Q19 | `history`: which `action` and `role` values exist? Is `createdAt` UTC? Why is it empty after a remark and a manager's decision (plan §0a)? | Backend | Open | The timeline (R17a). |
| Q20 | GetAttendanceRemarkDetails: is the body `{ id }` (PDF) or `{ attendanceTypeId }` (Postman)? | Backend | **Answered by the server** (CL-19): `{ attendanceTypeId }` with the violation's `attendanceTypeId`; an `attendanceId` answers 400 `NotFound` | The details would load nothing. |
| Q21 | (a) Which error comes when a remark is saved after a manager decided (R16c)? (b) With no `fromDate` / `toDate`, which period comes back? (c) Are the items newest first? (d) Is `filePath` a full link? | Backend | Open | R12, R16c, the file preview. |
| Q22 | The lists come in pages with only `totalCount` and `waitingCount`, and the team filter is `waiting` / `all`. Keep the five status chips with counts (R11), or change to All / Waiting? | Product + Backend | **Decided** (product, CL-15): keep the five chips with counts. Proposed to backend: `violationStatus` in the list request and `statusCounts` in the answer ([api-contracts.md](api-contracts.md)). Until then only All has a number | R11 can't be exact with pages. |
| Q23 | Violations updated before CL-20 were saved with `count: true` + `newDuration`, so they come back as `managerDecision: true` with `originalMinutes`. The app now shows them as **rejected** (red). Is that right, or should the server send them as approved? | Backend + Product | Open (CL-20) | The colour and the chip of old updated violations. |
| Q24 | Does the server still count updated violations under `statusCounts.updated`? The app drops that count, and All is the sum of the counts, so All would be too low. Fold them into `approved`, or remove `updated`? | Backend | Open (CL-20) | The All chip's number (R11). |
| Q25 | After a Reject, does the server keep `canRemark: true` for the employee, and after the new remark does it set `managerDecision` back to null (remarked) so the manager can decide again? What happens to the HR step? | Backend | Open. Assumed yes (CL-21, user) | R16d. If `canRemark` is false the app shows no form; if `managerDecision` stays `true` the manager can't decide again in the app. |
