# 005 Breaks — Next tasks and open questions (HIGH-LEVEL)

> **Doc v0.15 · 2026-12-24 · synced to changelog CL-19**

## 1. Next tasks

Done: the UI (CL-1 – CL-9); the API, plan steps 1 – 7 (CL-10 – CL-12), the punch checks included; one break status, the refresh timer and the on-break countdown (CL-13). From the 2026-11-29 review, done in CL-11: `tap()` removed; "Taken" now needs every break taken (a missed one leaves the button grey). CL-13 took out the drop of a reload answered after a Start / End (see 8).

0. **Switch back to the real API before release:** remove the `BreaksStubRepository` binding in `use_case_injector.dart` (TODO) so the break use cases use `BreaksRepository`.
1. **Check the real response** (plan §0): save a `GetBreakPunchState` and an `InsertBreakPunch` response in Postman and compare with [api-contracts.md](api-contracts.md).
2. **Check it on a device** (dev build): the button states, Start / End against the server, the punch checks (inside / outside the geofence, wrong Wi-Fi, face match and no match, camera closed, permission refused), the reload at a break time (+2 s), the on-break countdown and the flip to late, back from the background, the Break button and timeline right after a check in and a check out (CL-17), the toasts, Arabic. Also check in once, since its location helpers moved (CL-12).
3. **Answer A1 – A8** of [api-integration-plan.md](api-integration-plan.md) §5 with backend, and Q4 (team permission).
4. Left from the review: "Break already taken today · long-press for more" and the Start / End hints still talk about a long press; reload the break when the connection comes back.
5. **Team break status: late back.** It now uses GetMyTeamAttendance `onBreak` (CL-16); "Overrun" and "Break taken" need break times per member (Q14).
6. **Maestro flows** for S1–S7 (needs a test account with a break rule).
7. **A tap on the open Home tab** doesn't reload Home or the break (the nav listener only runs on a tab change). A fix was tried in CL-13 and taken out; decide whether it is wanted.
8. **Overlapping and stale loads are not guarded** (taken out in CL-13 on request): two triggers together send two requests, and an answer asked before a Start / End that arrives after it can show the old state until the next load. Decide whether to bring a guard back.
9. **No retry after a failed load** (CL-13, on request): the card keeps the last state until the next Home tab open, resume or Start / End.

## 2. Open questions

| # | Question | To | Status | Why it matters |
|---|---|---|---|---|
| Q1 | When `punchRequired`, do both Start and End need the punch? Same checks as check in, and what happens when one fails? | Product | **Answered (CL-11):** the server sends `requireFace` / `requireLocation` / `requireWifi`; both Start and End use `InsertBreakPunch`. A failed check shows the check-in dialog (plan step 3) | R17. |
| Q2 | Does the server create a violation for an **overrun** break (`breakOverrun`, 006) and for a **missed** break? When (at the due time, at end of day)? | Backend + Product | Open | Links 005 and 006. The app shows violations only. |
| Q3 | Can a user start a break without checking in, or while checked out? | Product | Assumed: yes (R9) | Product owner said "independent of check in / out"; confirm for checked out. |
| Q4 | Which ESS permission shows Team break status? | Backend | Assumed (CL-18): id 6165, as 006 (Q2 there). **Confirm the id** | R18. |
| Q5 | The phone decides "open" from its own clock. Does the server refuse a start outside the window? | Backend | **Answered (CL-11):** the server decides (`canStart`, `startMessage`); the phone only reloads on time | R16. |
| Q6 | Which time zone are `from` / `to` in, and what does "today" mean for a window past midnight (whose day is 23:30 – 00:30)? | Backend | Open | R8 maths. |
| Q7 | How should a **missed** break look on the button and in the menu? | Product + Design | **Partly (CL-11):** "Missed" pill in Today's breaks; the header skips it; the button is grey "Break" with no time when nothing is left. Product to confirm the button | R10, R11a. |
| Q8 | Can a flexible break run past its window's end (start at 17:55 with 15 min, window ends 18:00)? | Product | Assumed: yes (R7) | The due time is start + minutes. |
| Q9 | Should the team list refresh by itself (every minute) while open? | Product | Assumed: no, pull to refresh | Overrun minutes go stale. |
| Q10 | Which format are the timeline API's times? | Backend | **Answered (CL-11):** no timeline API; `checkInAt`, `breakStartedAt`, `checkOutAt` in UTC (ISO 8601) | R11b. |
| Q11 | Is the timeline its own endpoint? | Backend | **Answered (CL-11):** it rides in `GetBreakPunchState`; past breaks' start / end are not sent. **Changed (CL-15):** `GetBreakPunchState` now sends `timeline[]` | R11b. |
| Q12 | Which `code` values does `timeline[]` send? Only `in` was seen. Are break start / end `brk_s` / `brk_e` (the punch codes)? Is the check out `out`? | Backend | Assumed: `in`, `out`, `brk_s`, `brk_e` (CL-15); others show the server's `name` | R11b: an unknown code still shows, but with the server's text and a grey dot. |
| Q13 | Is the timeline's `name` in the request's language? Is `time` the company's local time (07:53Z → "10:53" looks like +3 h, may answer Q6 / A3)? On which steps is `minutes` set (the break's length on its end)? | Backend | Open (CL-15). The app shows its own text for the known codes and `at` in the phone's time | Arabic text, and the time shown. |
| Q14 | Can GetMyTeamAttendance `members` send each person's break start and due time (`breakStartedAt`, `breakEndsAt`), or late-back minutes? | Backend | Open (CL-16). Now only `onBreak` | R19, R20, R21: no "Overrun" / "1 late", no "Break taken". |


API questions A1 – A8 (what `breakOpen` means, `from` / `to` time zone, which break a punch applies to, …) are in [api-integration-plan.md](api-integration-plan.md) §5.
