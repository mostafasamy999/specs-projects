# 006 Attendance violations — Feature overview (HIGH-LEVEL)

> **Doc v0.9 · 2026-12-01 · spec v0.9 · synced to changelog CL-9**

## What it is

The attendance policy catches **violations**: late check in, early check out, missed check out, absence, break overrun, punch outside the location. Each one goes through a short flow:

1. **Initial**: the system found it; the **employee** adds a remark (why it happened).
2. **Remarked**: waiting for the **manager**.
3. The manager **approves**, **rejects** or **updates** it (changes its minutes). Then it is closed.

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
- The real API (sample data now)
- The team permission (`canSeeTeam: true` hard-coded, Q2)

**Out of scope (for now)**
- Detecting violations on the phone: the server does it (break overrun from 005 too)
- Payroll effect of a decision
- Changing a decision after it is made

## Status

**UI built on `feature/shift-break-violation` against sample data, committed.** 72 tests pass (`violations_cubits_test.dart`, `violation_details_screen_test.dart`, `violations_screen_test.dart`). Rendered headless (EN / AR); **not checked on a device**. See [next-tasks-open-questions.md](next-tasks-open-questions.md).

## Where to look next

| Need | File |
|---|---|
| Every rule, scenario and screen layout | [user-scenarios-rules.md](user-scenarios-rules.md) |
| Where it is in the code, how it works, the API shape | [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md) |
| History of the requirement and decisions | [changelog.md](changelog.md) |
| What's left, open questions | [next-tasks-open-questions.md](next-tasks-open-questions.md) |
