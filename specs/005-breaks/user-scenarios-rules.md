# 005 Breaks — User scenarios and rules

> **Doc v0.1 · 2026-11-29 · spec v0.1 · synced to changelog CL-1**
> What the feature must do. Where it is in the code: [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md).
> Rules marked **(Assumed)** are not confirmed yet; each one points to a question in [next-tasks-open-questions.md](next-tasks-open-questions.md).

## 1. Screen layout

```
#HomeScreen, Check in / Check out bar
1- [ Check in ] [ Check out ] [ Break ]        ( Break only when the rule shows it )

Break button states
   grey "Break"            outside every break time
   amber outline "Break"   a break can start now
   solid amber "End · 13:35"   on break, 13:35 = time to be back
   green "Taken"           no break left and at least one taken
   spinner "Starting…" / "Ending…"

Break menu ( bottom sheet, opened by a tap on the button )
1- Start break     sub: "Punch: Location, Wi-Fi, Face" / "No punch needed" / "Opens at 15:00" / "Not available now"
2- End break       sub: "Started 13:05 · return by 13:35" / "No break in progress"
3- Team break status ( manager only )   sub: "Team on break · 2 of 5 · 1 overrun"
   ( a row that can't be used now is faded and does nothing )

Toast ( dark card above the bar ): "Break started · 13:05", "Break ended · 13:31",
   "Break time opens at 15:00", "Break time ended at 18:00", "Break already taken today · long-press for more" (to fix, no long press), error "Couldn't update your break. Try again."

#TeamBreaksScreen ( manager )
1- app bar ( back, "Team break status" )
2- one card, a row per person: initials, name, "Since 13:05 · due 13:35" / "13:00 – 13:30" / "Break not started",
   pill "Overrun +12 min" / "On break" / "Working" / "Break taken"
```

## 2. Rules

### The button

| # | Rule | Why |
|---|---|---|
| R1 | The Break button is in the Check in / Check out bar on #HomeScreen, after Check out. It shows only when today's rule says so (`isShown`); otherwise the bar is as before. | HR turns breaks on per employee. |
| R2 | The break data loads **once** when Home first shows, and again when the user taps the Home tab again or the app comes back from the background. | Same as the rest of Home. |
| R3 | A tap on the button opens the **break menu** (R11). | Product owner: the sheet shows only the three actions. |
| R4 | The button follows the clock: when a break time opens or closes, it changes **without a reload**. | The user must not see "Break" active after its time. |

### Allowances

| # | Rule | Why |
|---|---|---|
| R5 | The user has **0 or more break allowances a day**, set by HR. Each has a time window `from – to` ("13:00 – 13:30") and is either **fixed** or **flexible**. | Product owner, 2026-11-29. |
| R6 | **Fixed:** starts inside its window, the user is due back at the window's end. | |
| R7 | **Flexible:** `minutes` long; starts any time inside its window; the user is due back `minutes` after the start, which can be after the window's end. | |
| R8 | A window whose end is not after its start runs **past midnight** ("23:30 – 00:30"). | Night shifts. |
| R9 | Breaks depend on **their own time, not on check in / check out**. The user can start a break without checking in. **(Assumed, Q3)** | Product owner, 2026-11-29: "independent of check in / out". |
| R10 | The break the button and menu act on is: the one **in progress**; else the first one **open now**; else the **next** one to come. None once every break is taken or over. | |

### Start and end

| # | Rule | Why |
|---|---|---|
| R11 | The menu has **Start break**, **End break** and, for a manager, **Team break status**. A row that can't be used now is faded and does nothing. Each row keeps a grey line under it saying why or what (layout above). | Product owner: only three actions, keep the lines. |
| R12 | **Start break** works only when the break is not started, **inside its window**, and no other break is in progress. | |
| R13 | Start before the window: toast "Break time opens at 15:00". After the last window with a break not taken: "Break time ended at 18:00". With every break taken: "Break already taken today". | The user knows why nothing happened. |
| R14 | **End break** works only after Start break, and **still works after the window or the due time**, so a late break can always end. | |
| R15 | One break at a time. A taken break can't start again. | |
| R16 | The server checks every start and end; a refused one shows the error toast and nothing changes. | The phone's clock can be wrong (Q5). |
| R17 | When the rule asks for a **punch** (`punchRequired`), Start and End go through its checks (location, Wi-Fi, face), as check in does. **Not built** (Q1). | HR rule per employee. |

### Team break status (manager)

| # | Rule | Why |
|---|---|---|
| R18 | Only a manager (team permission, Q4) sees the Team break status row and screen. | |
| R19 | The screen lists the team: **overrun** first (late back), then **on break**, then **working** (not started), then **taken**; the API order is kept inside each. | Who needs attention first. |
| R20 | Each row: initials, name, the times ("Since 13:05 · due 13:35", or "13:00 – 13:30" when taken, or "Break not started"), and a pill: "Overrun +12 min" (red), "On break" (amber), "Working" (grey), "Break taken" (green). Read only. | |
| R21 | The menu row reads "Team on break · 2 of 5", plus "· 1 overrun" when someone is late back. | |
| R22 | Loading, error ("Couldn't load your team's breaks") with Retry, empty ("No one in your team works today"), pull to refresh. | App standard. |

### General

| # | Rule | Why |
|---|---|---|
| R23 | English and Arabic, RTL in Arabic. Times "HH:mm". | App standard. |

## 3. Scenarios

**S1. Fixed break.** Ahmed's fixed break is 13:00 – 13:30. At 12:50 the button is grey; he taps it, the menu's Start row is faded with "Opens at 13:00". At 13:00 the button turns amber without a reload. At 13:05 he taps Start break: toast "Break started · 13:05", button "End · 13:30". At 13:28 he taps End break: toast "Break ended · 13:28".

**S2. Flexible break.** Ahmed's flexible break is 15 min between 15:00 and 18:00. He starts it at 16:10: button "End · 16:25".

**S3. Late back.** Ahmed forgets to end his 13:00 – 13:30 break. At 13:50 End break still works. (The overrun violation is the server's, 006.)

**S4. Missed break.** Ahmed never started his 13:00 – 13:30 break and has no other one. After 13:30 the Start row reads "Not available now"; a Start shows "Break time ended at 13:30".

**S5. Two breaks.** Ahmed has a fixed break at 13:00 and a flexible one 15:00 – 18:00. After ending the first, the button goes grey until 15:00, then amber for the second. After both: green "Taken".

**S6. Manager.** Sara opens the menu: "Team on break · 2 of 5 · 1 overrun". She taps it: the list starts with "Sara Al-Otaibi · Overrun +12 min", then "Khalid Mansour · On break".

**S7. Not checked in.** Ahmed didn't check in today (working from a client site). His break time opens; he can still start it (R9, Q3).
