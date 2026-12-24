# 005 Breaks — Feature overview (HIGH-LEVEL)

> **Doc v0.13 · 2026-12-24 · spec v0.13 · synced to changelog CL-17**

## What it is

A **Break button** in the Check in / Check out bar on #HomeScreen. HR gives each employee **break allowances** for the day: each one **fixed** (taken at a set time) or **flexible** (a number of minutes, started any time in a window). Inside a break's time the user taps **Start break**, and later **End break**. The button shows where the user is: outside a break time, a break can start, on break (counting down the time left), late back, or all taken.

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
- The button follows the clock: the app asks the server again at the moment a break time opens or closes or the break is due, so the user never has to reload
- Team break status screen for managers (read only)
- English and Arabic, RTL

**Not built yet (in scope)**
- Late back in Team break status: the team API (GetMyTeamAttendance) sends `onBreak` only, no break times (Q14)
- The team permission (`canSeeTeam: true` hard-coded, Q4)

**Out of scope (for now)**
- Creating a violation for a missed or overrun break on the phone: the server does it (see 006, Q2)
- Break history, editing a break
- Notifications ("your break ends in 5 min")
- Offline start / end

## Status

**Built on `feature/shift-break-violation` (committed up to `8d06f83c`; the on-break countdown not committed).** The real API (`GetBreakPunchState`, `InsertBreakPunch`) is wired, but **the app currently runs on the demo stub** (`BreaksStubRepository`, bound in `use_case_injector.dart`, TODO) so it can be tested without the backend. The server decides Start / End and each break's state; the app turns that into one status (hidden, late, on break, available, not available) and asks again only when that status can change. Start / End run the location, Wi-Fi and face checks the server asks for, reusing check in's. Team break status uses GetMyTeamAttendance `onBreak` (CL-16). 97 break tests pass. **Not checked against a real server response or on a device** (plan §0). API: [api-contracts.md](api-contracts.md). See [next-tasks-open-questions.md](next-tasks-open-questions.md).

## Where to look next

| Need | File |
|---|---|
| Every rule, scenario and screen layout | [user-scenarios-rules.md](user-scenarios-rules.md) |
| Where it is in the code, how it works | [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md) |
| The API | [api-contracts.md](api-contracts.md), [api-integration-plan.md](api-integration-plan.md) |
| History of the requirement and decisions | [changelog.md](changelog.md) |
| What's left, open questions | [next-tasks-open-questions.md](next-tasks-open-questions.md) |
