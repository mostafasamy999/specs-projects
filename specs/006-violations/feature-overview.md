# 006 Attendance violations — Feature overview (HIGH-LEVEL)

> **Doc v0.12 · 2026-12-17 · spec v0.12 · synced to changelog CL-23**

## What it is

The attendance policy catches **violations**: late check in, early check out, missed check out, absence, break overrun, punch outside the location. Each one goes through a short flow:

1. **Initial**: the system found it; the **employee** adds a remark (why it happened).
2. **Remarked**: waiting for the **manager**.
3. The manager **approves**, **rejects** or **updates** it (changes its minutes; saved as an approve with the new minutes). Then it is closed.

The app has:
- a **card on #HomeScreen** with how many violations wait for the user (a remark, or a manager's decision);
- **#ViolationsScreen**: the user's own violations and, for a manager, the team's, by status; a manager can **pick several team violations and decide them at once**;
- **#ViolationDetailsScreen**: one violation, its timeline, the employee's remark and the manager's decision.

Design: `preview-talentlink/concestency_design/TalentLink Prototype.html` (Home card, list, details).

## Why

- Employees need to explain a violation before it affects them, and see what the manager decided.
- Managers need one place to review their team's explanations and close them, many at a time.

## Scope

**In scope**
- Home card (hidden when nothing waits), More row "Attendance violations"
- List: My violations / My team (manager), status chips with counts, cards with whose turn it is
- Details: info, timeline (hidden while there is a remark to write or a decision to make), remark (add, edit until decided), manager's decision (approve, reject, update minutes) with a note
- Files with the employee's remark (camera, gallery, files), seen by the employee and the manager
- Manager's select mode on My team: Select / long press, Select all, bulk Approve / Reject with one note
- English and Arabic, RTL; the screen's accent is the primary colour

**Not built yet (in scope)**
- The backend sending the violation notification: the app opens the list for the assumed `view` code (R33, Q1)
- Backend: the status filter and counts for the chips (Q22), `canDecide: false` after the manager's decision (Q15). The team permission id 6165 is to confirm (Q2)

**Out of scope (for now)**
- Detecting violations on the phone: the server does it (break overrun from 005 too)
- Payroll effect of a decision
- Changing a decision after it is made

## Status

**Built on `feature/shift-break-violation` and connected to the real API (CL-11 – CL-22).** CL-22 (the new list API: `status` filter, server counts, `group` as the status) is committed at `97ee98fa`. 107 tests pass. Some API values are guesses until backend answers (Q16, Q26 – Q29). The list was seen against the test server (logs, 2026-12-16); **the rest is not checked on a device**. See [next-tasks-open-questions.md](next-tasks-open-questions.md).

## Where to look next

| Need | File |
|---|---|
| Every rule, scenario and screen layout | [user-scenarios-rules.md](user-scenarios-rules.md) |
| Where it is in the code, how it works, the API shape | [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md) |
| The backend APIs, the gaps and the steps to connect them | [api-integration-plan.md](api-integration-plan.md) |
| The API fields and how the app reads them | [api-contracts.md](api-contracts.md) |
| History of the requirement and decisions | [changelog.md](changelog.md) |
| What's left, open questions | [next-tasks-open-questions.md](next-tasks-open-questions.md) |
