# 004 Shifts — Next tasks and open questions (HIGH-LEVEL)

> **Doc v0.17 · 2026-12-24 · synced to changelog CL-26**

## 1. Next tasks

Done (CL-14, CL-15): the calendar + roster UI against sample data, the filter, the More entry, EN / AR, 13 tests.
Done (CL-18): the real repository for the shifts API, behind the same interface; 21 mapping tests (53 in all). **Not swapped in yet**: the app still runs on the sample data.

1. **Check it on a device** (dev build): More → Shifts, Week / Month by switch and swipe, sideways swipe, arrows, a day of a not-assigned week, the filter (the branch too: change, close, Reset, one only), Arabic.
2. **Fix what the code review found (2026-11-29):**
   - a calendar load error replaces the roster with the error card even when the roster loaded (`shift_content_widget.dart`, `_roster`): show the calendar error on the calendar only;
   - ~~remove the unused activities / requests data~~: removed (CL-18).
3. **Answer the open questions**, at least Q2, and B1 – B5 from backend.
4. **Home calendar shift event** and its tap → `Routes.shifts` with the event's day (needs Q2). The screen takes no arguments since CL-20: add one back for the day.
5. ~~Check the real repository against a real response~~: done 2026-12-22 (CL-21), except a leave day (none in the answer).
6. ~~Swap the fake repository for the real one, and delete it~~: done (CL-21; the sample data is in `test/helpers`).
7. **Maestro flows** for S1–S7.

## 2. Open questions

| # | Question | To | Status | Why it matters |
|---|---|---|---|---|
| Q1 | Does every user see #ShiftsScreen, or does it need an ESS permission too? | Product | Assumed: everyone (R3) | Decides whether the More row is always shown. |
| Q2 | What `referenceId` will shift events have in the calendar response? | Backend | Open | Without it, a shift event opens #RequestDetails (R2). |
| Q6 | Should tapping a person in the roster open anything? | Product | Assumed: no (R22) | Activities / requests tags were removed in CL-15. |
| Q14 | Is the "Not assigned" cell colour approved? The design has none. | Design | Assumed: yes (R11) | |
| Q15 | Is a person in the roster of the branch of their **shift that day** (on leave: their usual branch), or always of their own branch? Should the manager see their own row in every branch? | Product + Backend | Assumed: of the shift; the manager too (R23d) | Who is in each roster. |
| B1 | One sample answer with a **full-day leave** (`leaveId` set). | Backend | **Answered** 2026-12-24: `leaveId` 817, `leave` "Annual Leave", `isWorkingDay` true, `style.kind` `leave` | The "On leave" group. |
| B2 | The company's time zone: the shift start is company time, `checkInAt` is UTC. | Backend | Assumed: the phone is in the company's time zone (R20) | Missing / late can be off by the zone difference. |
| B3 | Is there a grace period before a check in counts as late? | Backend | Assumed: none (R20) | "Late 1m" for a check in one minute after the start. |
| B4 | Standby (`offKind` 4): a day off, or its own label? | Product + Backend | Assumed: a day off (R11) | The calendar cell and the roster. |
| B5 | When are GetShifts and the new GetMyShiftSchedule on the Development and production servers? | Backend | On Development Temp only (2026-12-22) | The screen shows its error card elsewhere. |
| B6 | How does GetShifts get the picked company? | Backend | Open: it ignores it | The chips are the same for every company. |
| B7 | Can GetMyShiftSchedule return today's check in? | Backend | Open: it has none | Missing / Late (R20) are not shown without it. |
| B8 | `isMyBranch`: my branch, or the employee's own branch? | Backend | **Closed** (CL-23): the employee's own main branch (user, 2026-12-24) | Whose branch a mark would be about. |
| B9 | `changeReason` reads "Your shift was changed for this day" also on a team member's day. Can it be neutral for a manager? | Backend | Open (CL-22) | A manager reads "Your shift" under someone else's name. |

Closed: Q11 (moving the page selects its first day, R10, CL-19), Q5 (no week flag: `shiftId` null = not assigned, a shift that isn't a working day = day off, CL-18), Q9 (no permission id: a manager is someone with direct reports, CL-18), Q12 (a night shift is on its start day only, CL-18), Q13 (no attendance per shift: the app compares today's check in with the shift start, today only, CL-18), Q16 (the branches the direct reports work in this month plus the manager's own; with none, only themselves, CL-18), Q10 (no people filter any more, CL-16), Q3 (no fixed week; now Sunday – Saturday as on Home, CL-14), Q4 (date range removed, CL-15), Q7 (the user is in the roster with a "You" tag, CL-14), Q8 (no "No matching shift" days; filter narrows the roster only, CL-14).
