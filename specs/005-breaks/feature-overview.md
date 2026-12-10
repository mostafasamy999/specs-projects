# 005 Breaks — Feature overview (HIGH-LEVEL)

> **Doc v0.7 · 2026-12-10 · spec v0.7 · synced to changelog CL-9**

## What it is

A **Break button** in the Check in / Check out bar on #HomeScreen. HR gives each employee **break allowances** for the day: each one **fixed** (taken at a set time) or **flexible** (a number of minutes, started any time in a window). Inside a break's time the user taps **Start break**, and later **End break**. The button shows where the user is: outside a break time, a break can start, on break (with the time to be back), or all taken.

A tap opens a small **mini card** above the button: the current break's header, one Start / End button, **Team break status** for a manager, and "See details". "See details" opens a **details sheet** with a handle (half / full height): the header, the button, the punch, **today's breaks**, today's timeline (check in, breaks, check out) and "Open team page". Team break status is a screen with who of the team is on break or late back. Past the time to be back the button turns red "End · +12" ("Late back").

Design: `preview-talentlink/concestency_design/TalentLink Prototype.html` (break button, menu, toast, team status); the button, mini card and details sheet follow `preview-talentlink/feature/break2.html`.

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
- The real API (sample data now), including the **timeline API** (check in, breaks, check out for the details sheet)
- The team permission (`canSeeTeam: true` hard-coded, Q4)

**Out of scope (for now)**
- Creating a violation for a missed or overrun break on the phone: the server does it (see 006, Q2)
- Break history, editing a break
- Notifications ("your break ends in 5 min")
- Offline start / end

## Status

**UI built on `feature/shift-break-violation` against sample data; CL-8 not committed.** 65 tests (`break_cubit_test.dart` 12, `break_menu_sheet_test.dart` 16, `break_mini_card_test.dart` 8, `home_break_timeline_test.dart` 1, `day_step_test.dart` 26, `remote_break_timeline_response_test.dart` 2); 64 pass, 1 cubit test fails on the date, from before CL-6. Rendered headless; **not checked on a device**. See [next-tasks-open-questions.md](next-tasks-open-questions.md).

## Where to look next

| Need | File |
|---|---|
| Every rule, scenario and screen layout | [user-scenarios-rules.md](user-scenarios-rules.md) |
| Where it is in the code, how it works, the API shape | [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md) |
| History of the requirement and decisions | [changelog.md](changelog.md) |
| What's left, open questions | [next-tasks-open-questions.md](next-tasks-open-questions.md) |
