# 004 Shifts — Next tasks and open questions (HIGH-LEVEL)

> **Doc v0.10 · 2026-12-14 · synced to changelog CL-19**

## 1. Next tasks

Done (CL-14, CL-15): the calendar + roster UI against sample data, the filter, the More entry, EN / AR, 13 tests.
Done (CL-18): the real repository for the shifts API, behind the same interface; 21 mapping tests (53 in all). **Not swapped in yet**: the app still runs on the sample data.

1. **Check it on a device** (dev build): More → Shifts, Week / Month by switch and swipe, sideways swipe, arrows, a day of a not-assigned week, the filter (the branch too: change, close, Reset, one only), Arabic.
2. **Fix what the code review found (2026-11-29):**
   - a calendar load error replaces the roster with the error card even when the roster loaded (`shift_content_widget.dart`, `_roster`): show the calendar error on the calendar only;
   - ~~remove the unused activities / requests data~~: removed (CL-18).
3. **Answer the open questions**, at least Q2, and B1 – B5 from backend.
4. **Home calendar shift event** and its tap → `Routes.shifts` with `ShiftsArgs(focusDate)` (needs Q2).
5. **Check the real repository against a real response** of each API (B1, B5): `ShiftsRepositoryImplementation`, [api-contracts.md](api-contracts.md). Built (CL-18), never called against a server.
6. ~~Swap the fake repository for the real one~~: done in `cd46be8b` (`di/repository_injector.dart`). Left: delete `FakeShiftsRepository` and its now unused import there, once task 5 is done. `canSeeTeam: true` stays (no permission id, R4).
7. **Maestro flows** for S1–S7.

## 2. Open questions

| # | Question | To | Status | Why it matters |
|---|---|---|---|---|
| Q1 | Does every user see #ShiftsScreen, or does it need an ESS permission too? | Product | Assumed: everyone (R3) | Decides whether the More row is always shown. |
| Q2 | What `referenceId` will shift events have in the calendar response? | Backend | Open | Without it, a shift event opens #RequestDetails (R2). |
| Q6 | Should tapping a person in the roster open anything? | Product | Assumed: no (R22) | Activities / requests tags were removed in CL-15. |
| Q14 | Is the "Not assigned" cell colour approved? The design has none. | Design | Assumed: yes (R11) | |
| Q15 | Is a person in the roster of the branch of their **shift that day** (on leave: their usual branch), or always of their own branch? Should the manager see their own row in every branch? | Product + Backend | Assumed: of the shift; the manager too (R23d) | Who is in each roster. |
| B1 | The full response shape with `leaveId`, `homeBranchId`, `source`, `shiftGroupId`, `shiftGroupIds`, or one sample response of each API. | Backend | Open. Models built from the PDF plus backend's answers; `source` and the shift group fields not read | Every mapping (api-contracts.md). |
| B2 | The company's time zone: the shift start is company time, `checkInAt` is UTC. | Backend | Assumed: the phone is in the company's time zone (R20) | Missing / late can be off by the zone difference. |
| B3 | Is there a grace period before a check in counts as late? | Backend | Assumed: none (R20) | "Late 1m" for a check in one minute after the start. |
| B4 | Standby (`offKind` 4): a day off, or its own label? | Product + Backend | Assumed: a day off (R11) | The calendar cell and the roster. |
| B5 | When are both APIs on the dev server? | Backend | Open | Nothing can be checked against real data (next task 5). |

Closed: Q11 (moving the page selects its first day, R10, CL-19), Q5 (no week flag: `shiftId` null = not assigned, a shift that isn't a working day = day off, CL-18), Q9 (no permission id: a manager is someone with direct reports, CL-18), Q12 (a night shift is on its start day only, CL-18), Q13 (no attendance per shift: the app compares today's check in with the shift start, today only, CL-18), Q16 (the branches the direct reports work in this month plus the manager's own; with none, only themselves, CL-18), Q10 (no people filter any more, CL-16), Q3 (no fixed week; now Sunday – Saturday as on Home, CL-14), Q4 (date range removed, CL-15), Q7 (the user is in the roster with a "You" tag, CL-14), Q8 (no "No matching shift" days; filter narrows the roster only, CL-14).
