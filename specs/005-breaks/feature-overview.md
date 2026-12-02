# 005 Breaks — Feature overview (HIGH-LEVEL)

> **Doc v0.4 · 2026-12-01 · spec v0.4 · synced to changelog CL-5**

## What it is

A **Break button** in the Check in / Check out bar on #HomeScreen. HR gives each employee **break allowances** for the day: each one **fixed** (taken at a set time) or **flexible** (a number of minutes, started any time in a window). Inside a break's time the user taps **Start break**, and later **End break**. The button shows where the user is: outside a break time, a break can start, on break (with the time to be back), or all taken.

A tap opens a menu with a header (the current break: type, time, status, punch), today's timeline (check in, breaks, check out) and three rows: **Start break**, **End break**, and for a manager **Team break status**, a screen with who of the team is on break or late back.

Design: `preview-talentlink/concestency_design/TalentLink Prototype.html` (break button, menu, toast, team status).

## Why

- The company sets when and how long employees may take breaks, and needs a record of when each break started and ended.
- Managers need to see who is on break now and who is late back.

## Scope

**In scope**
- The Break button next to Check out, shown only when the user's rule says so
- Several breaks a day, each fixed or flexible, with its own time window; windows that cross midnight
- Start and end, independent of check in / check out
- The menu (a header with the current break, Start, End, Team break status, today's timeline) and toasts for each result
- The button follows the clock: it changes when a break time opens or closes, without a reload
- Team break status screen for managers (read only)
- English and Arabic, RTL

**Not built yet (in scope)**
- The **break punch** (location, Wi-Fi, face checks) when the rule asks for it (Q1)
- The real API (sample data now)
- The team permission (`canSeeTeam: true` hard-coded, Q4)

**Out of scope (for now)**
- Creating a violation for a missed or overrun break on the phone: the server does it (see 006, Q2)
- Break history, editing a break
- Notifications ("your break ends in 5 min")
- Offline start / end

## Status

**UI built on `feature/shift-break-violation` against sample data, committed.** 55 tests pass (`break_cubit_test.dart` 12, `break_menu_sheet_test.dart` 16, `home_break_timeline_test.dart` 1, `day_step_test.dart` 26). Rendered headless; **not checked on a device**. See [next-tasks-open-questions.md](next-tasks-open-questions.md).

## Where to look next

| Need | File |
|---|---|
| Every rule, scenario and screen layout | [user-scenarios-rules.md](user-scenarios-rules.md) |
| Where it is in the code, how it works, the API shape | [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md) |
| History of the requirement and decisions | [changelog.md](changelog.md) |
| What's left, open questions | [next-tasks-open-questions.md](next-tasks-open-questions.md) |
