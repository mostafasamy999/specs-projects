# 004 Shifts — Feature overview (HIGH-LEVEL)

> **Doc v0.9 · 2026-12-14 · spec v0.9 · synced to changelog CL-18**

## What it is

A **#ShiftsScreen** with two parts:

1. **My calendar**: the user's own shifts by **week or month** (Sunday – Saturday). Each day takes the colour of the user's shift that day: morning, evening, night, leave, day off, or not assigned yet. A day can have more than one shift.
2. **The roster of the selected day**: who works each shift that day (the user or, for a manager, their team in the selected branch), with their attendance (missing, late), then who is on leave.

The admin assigns shifts every week. A week the admin hasn't assigned yet shows **not assigned yet**, never a day off.

The design is `preview-talentlink/feature/Shift Module.html` (CL-14), with the changes of CL-15.

## Why

- Employees need to know when they work before they check in, and shifts change every week.
- Managers need to see who works each shift today, and who is missing or late, without asking HR.

## Scope

**In scope**
- Week / Month calendar of the user's own shifts, with arrows, a sideways swipe to change week or month, and a swipe down / up on the card to open the month or close it to the week (as on the Home calendar)
- A legend of the cell colours
- The roster of the selected day: one card per shift (sticky header with people, missing and late counts), then "On leave"; the user first, then missing, late, the rest
- Filter sheet: shift types (several) and, for a manager, the branch: one is always selected, and they can change it
- Entry from #MoreScreen → work overview
- Entry from a shift event in the #HomeScreen calendar, opening the screen on that day (**not built**, needs Q2)
- Loading, empty, error and pull-to-refresh states, English and Arabic (RTL)

**Out of scope (for now)**
- A date range in the filter: the calendar picks the day (removed in CL-15)
- Activities and requests on the roster (removed in CL-15)
- Filtering by employee or department (removed in CL-16), and a roster of all the branches
- Tapping a person in the roster
- Shift swap requests, editing shifts from mobile
- Notification when the admin publishes a week
- Offline cache
- Backend API contracts (no `api-contracts.md` yet; the data the screen needs is in [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md) §4)

## Status

**UI built on `feature/shift-break-violation`, on the real shifts API** (CL-18, [api-contracts.md](api-contracts.md)); never checked against a real response (B1, B5). 56 tests pass (`shifts_repository_implementation_test.dart` 21, `shifts_cubit_test.dart` 20, `shift_filter_test.dart` 6, `shifts_screen_test.dart` 9). Rendered headless in English and Arabic; **not checked on a device**. **Not done:** the Home calendar shift event (Q2), the real API, the team permission id (Q9, `canSeeTeam: true` is hard-coded). See [next-tasks-open-questions.md](next-tasks-open-questions.md).

## Where to look next

| Need | File |
|---|---|
| Every rule, scenario and screen layout | [user-scenarios-rules.md](user-scenarios-rules.md) |
| Where it plugs into the code, how it works, data the UI needs | [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md) |
| History of the requirement and decisions | [changelog.md](changelog.md) |
| What's left, open questions | [next-tasks-open-questions.md](next-tasks-open-questions.md) |
