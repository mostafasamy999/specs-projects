# 005 Breaks — Next tasks and open questions (HIGH-LEVEL)

> **Doc v0.7 · 2026-12-10 · synced to changelog CL-9**

## 1. Next tasks

Done (CL-1): the button, menu, toasts, team screen, window logic and timer, against sample data; 11 tests.

1. **Check it on a device** (dev build): the four button states, the timer opening and closing a window, start / end, the toasts' position, the team screen, Arabic.
2. **Fix what the code review found (2026-11-29):**
   - the button shows green **"Taken"** when one break was taken and another was **missed** (`home_break_widget.dart`, `isAllTaken: active == null && today.hasTaken`): show a missed break differently (Q7);
   - "Break already taken today · long-press for more" (`breakAlreadyTaken`) and the comments in `break_button_widget.dart` / `break_cubit.dart` still talk about a long press: there is none, a tap opens the menu;
   - `BreakCubit.tap()` is unused: remove it;
   - a reload that started before a Start / End can answer after it and put back the old state: drop a reload answer older than the last start / end;
   - reload the break when the connection comes back (Home already listens to connectivity);
   - the menu (header and timeline too) shows the values of when it opened; it doesn't update while open.
3. **Wire the punch** (R17) once Q1 is answered: reuse the check-in flow's location, Wi-Fi and face steps before Start / End.
4. **Answer the open questions**, at least Q1, Q2, Q4, Q5.
5. **Design the API** with backend from [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md) §3 (today's breaks, start, end, team, **timeline**), then add `api-contracts.md`, a Retrofit service and the real repository; swap it in `di/repository_injector.dart`.
6. **Maestro flows** for S1–S7 (needs a test account with a break rule).

## 2. Open questions

| # | Question | To | Status | Why it matters |
|---|---|---|---|---|
| Q1 | When `punchRequired`, do both Start and End need the punch? Same checks as check in (location, Wi-Fi, face), and what happens when one fails? | Product | Open | R17; today nothing is checked. |
| Q2 | Does the server create a violation for an **overrun** break (`breakOverrun`, 006) and for a **missed** break? When (at the due time, at end of day)? | Backend + Product | Open | Links 005 and 006. The app shows violations only. |
| Q3 | Can a user start a break without checking in, or while checked out? | Product | Assumed: yes (R9) | Product owner said "independent of check in / out"; confirm for checked out. |
| Q4 | Which ESS permission shows Team break status? | Backend | Open. Stand-in: `canSeeTeam: true` | R18. |
| Q5 | The phone decides "open" from **its own clock**. A user who changes the device time sees Start as active. Does the server refuse a start outside the window (server time)? | Backend | Assumed: yes (R16) | Trust; the phone must not be the source of truth. |
| Q6 | Which time zone are `from` / `to` in, and what does "today" mean for a window past midnight (whose day is 23:30 – 00:30)? | Backend | Open | R8 maths. |
| Q7 | How should a **missed** break look on the button and in the menu (it is neither taken nor open)? | Product + Design | Open | Today the button reads "Taken" when another break was taken. The menu's header leaves a missed break out (R11a), and so does its timeline (R11b). |
| Q8 | Can a flexible break run past its window's end (start at 17:55 with 15 min, window ends 18:00)? | Product | Assumed: yes (R7) | The due time is start + minutes. |
| Q9 | Should the team list refresh by itself (every minute) while open? | Product | Assumed: no, pull to refresh | Overrun minutes go stale. |
| Q10 | Which format are the timeline API's times? After several punches in a day, does it send every check in / out, or the first in and the last out? | Backend | Open. Proposed: ISO 8601, every punch. The app reads 12 h (AM / PM, ص / م), 24 h and a full date | R11b. Home's `checkInTime` ("9:59 AM") is no longer used for it (CL-8). |
| Q11 | Is the timeline its own endpoint, or a `timeline` field in today's breaks? Does it include breaks of a night shift that started yesterday? | Backend | Open. Built as its own call (`getTimeline()`) | One call less if it rides with today's breaks. |
