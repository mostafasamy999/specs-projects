# 006 Attendance violations — Next tasks and open questions (HIGH-LEVEL)

> **Doc v0.9 · 2026-12-01 · synced to changelog CL-9**

## 1. Next tasks

Done (CL-1): Home card, list, details, remark, single and bulk decisions, against sample data; 18 tests.

1. **Check it on a device** (dev build): Home card, both scopes, chips, remark and edit, approve / reject / update, select mode (Select, long press, Select all, chip drops picks, back), the bulk sheet, Arabic.
2. **Fix what the code review found (2026-11-29):**
   - a pull to refresh that fails while the list has items shows nothing; show the error snack bar.
3. **Notification:** get the real `view` code (Q1), put it in `RequestReferenceConfig.attendanceViolation`, then test push (app open, in the background, closed) and the notifications list on a device.
4. **Answer the open questions**, at least Q1, Q2, Q6.
5. **Design the API** with backend from [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md) §2, then add `api-contracts.md`, the Retrofit service and the real repository; swap it in `di/repository_injector.dart`.
6. **Maestro flows** for S1–S8.

## 2. Open questions

| # | Question | To | Status | Why it matters |
|---|---|---|---|---|
| Q1 | Which `view` (push) / `viewCode` (notifications list) does a violation notification send? One for all, or one each for "new violation", "remark sent" and "manager decided"? | Backend | Assumed: `attendanceViolationDetails` | R33. With another code the app only shows the message. Change it in `RequestReferenceConfig.attendanceViolation`. |
| Q2 | Which ESS permission shows My team? | Backend | Open. Stand-in: `canSeeTeam: true` | R10. |
| Q3 | Is My team everyone under the manager in the hierarchy, or only direct reports? | Product + Backend | Assumed: hierarchy, as in 004 (R10) | |
| Q4 | Can a manager decide a violation the employee never remarked? | Product | **Closed** (CL-9): yes (R18) | |
| Q5 | Bulk Update: the same minutes on each (up to the shortest), or a reduction (−10 min each) or a percentage? | Product | **Closed** (CL-4): bulk Update removed | R28. |
| Q6 | Bulk decision on the API: all or nothing, or partial with a result per id? | Backend | Assumed: all or nothing (R29) | Error handling and what the user sees. |
| Q7 | A summary endpoint for the Home card, or count from the lists? | Backend | Open | Loading two full lists for two numbers. |
| Q8 | What does each decision mean for payroll (approved = excused, rejected = deducted, updated = deduct the new minutes)? | Product | Open | Shown to the employee? |
| Q9 | Can a manager change a decision, or the employee answer it? | Product | Assumed: no (R4) | |
| Q10 | Should single Approve / Reject in the details ask for confirmation like the bulk sheet? | Product + Design | Open | Consistency (R19 vs R26). |
| Q11 | Which violation types exist on the server, and are break overrun and missed break (005 Q2) among them? | Backend | Open | R1. |
| Q12 | Remark files: the most files, the largest size, the allowed types? Uploaded with the remark (multipart) or first on their own? How are kept and removed files sent on an edit? | Backend + Product | Assumed: no limits, with the remark, kept ids (R15a, R16a) | The API and the messages to the user. |
| Q13 | Is there a deadline for the remark, after which the violation closes by itself or becomes the manager's turn? (was part of Q4) | Product | Open | An initial one nobody acts on stays open. |
| Q14 | The employee sends a remark while the manager has the initial violation open: should the server refuse the decision until the manager has seen the remark? | Product + Backend | Open. Today the decision is saved | The manager could decide without seeing the remark (R18). |
