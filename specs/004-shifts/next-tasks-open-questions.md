# 004 Shifts — Next tasks and open questions (HIGH-LEVEL)

> **Doc v0.8 · 2026-12-01 · synced to changelog CL-17**

## 1. Next tasks

Done (CL-14, CL-15): the calendar + roster UI against sample data, the filter, the More entry, EN / AR, 13 tests.

1. **Check it on a device** (dev build): More → Shifts, Week / Month by switch and swipe, sideways swipe, arrows, a day of a not-assigned week, the filter (the branch too: change, close, Reset, one only), Arabic.
2. **Fix what the code review found (2026-11-29):**
   - a calendar load error replaces the roster with the error card even when the roster loaded (`shift_content_widget.dart`, `_roster`): show the calendar error on the calendar only;
   - remove the unused activities / requests data (`team_shift_details.dart`, `ShiftEmployee.activities` / `requests`, the fake repository's `_activities` / `_requests`), or decide to bring the tags back.
3. **Answer the open questions**, at least Q2, Q5, Q9 and Q11.
4. **Home calendar shift event** and its tap → `Routes.shifts` with `ShiftsArgs(focusDate)` (needs Q2).
5. **Design the API** with backend from [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md) §4, then add `api-contracts.md`.
6. **Swap the fake repository for the real one**, and `canSeeTeam: true` for the real permission.
7. **Maestro flows** for S1–S7.

## 2. Open questions

| # | Question | To | Status | Why it matters |
|---|---|---|---|---|
| Q1 | Does every user see #ShiftsScreen, or does it need an ESS permission too? | Product | Assumed: everyone (R3) | Decides whether the More row is always shown. |
| Q2 | What `referenceId` will shift events have in the calendar response? | Backend | Open | Without it, a shift event opens #RequestDetails (R2). |
| Q5 | How does the app know a week is assigned vs day off? (a published flag per week / day) | Backend | Open | "Day off" vs "Not assigned yet" (R11, R23). |
| Q6 | Should tapping a person in the roster open anything? | Product | Assumed: no (R22) | Activities / requests tags were removed in CL-15. |
| Q9 | ESS permission id for the team in the roster. | Backend | Open. Stand-in: `canSeeTeam: true` hard-coded | R4. |
| Q11 | When the user moves to another week or month, should the selected day move with it (same weekday, or the 1st) or stay? | Product | Assumed: stays (R10) | Today the roster can show a day that is no longer on screen. |
| Q12 | A night shift (23:00 – 07:00) crosses midnight: is it on the day it starts only? The v0.2 overview had overnight shifts out of scope; the sample data has them. | Product + Backend | Open | Which day's roster and calendar cell show it. |
| Q13 | Does the API send attendance (in / late / missing) per person per shift, and is "missing" decided by the server? | Backend | Open | R20 depends on it. |
| Q14 | Is the "Not assigned" cell colour approved? The design has none. | Design | Assumed: yes (R11) | |
| Q15 | Is a person in the roster of the branch of their **shift that day** (on leave: their usual branch), or always of their own branch? Should the manager see their own row in every branch? | Product + Backend | Assumed: of the shift; the manager too (R23d) | Who is in each roster. |
| Q16 | Which branches can a manager see (from which API), which one is theirs, and what does one with no branch see? | Backend + Product | Assumed: the API sends the list and marks theirs; with none, only themselves (R23a, R23e) | The first branch, and the field. |

Closed: Q10 (no people filter any more, CL-16), Q3 (no fixed week; now Sunday – Saturday as on Home, CL-14), Q4 (date range removed, CL-15), Q7 (the user is in the roster with a "You" tag, CL-14), Q8 (no "No matching shift" days; filter narrows the roster only, CL-14).
