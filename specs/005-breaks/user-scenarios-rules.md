# 005 Breaks — User scenarios and rules

> **Doc v0.7 · 2026-12-10 · spec v0.7 · synced to changelog CL-9**
> What the feature must do. Where it is in the code: [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md).
> Rules marked **(Assumed)** are not confirmed yet; each one points to a question in [next-tasks-open-questions.md](next-tasks-open-questions.md).

## 1. Screen layout

```
#HomeScreen, Check in / Check out bar
1- [ Check in ] [ Check out ] [ Break ]        ( Break only when the rule shows it )

Break button states ( break2 design: 106 wide, as tall as Check in / Check out )
   grey "Break" + "13:00"      outside every break time; the small line is when the next one opens
   amber outline "Break"       a break can start now
   solid amber "End · 13:30"   on break, 13:30 = time to be back ( amber ring )
   red "End · +12"             on break and 12 min late ( red ring; counts up every minute )
   green "Taken"               no break left and at least one taken ( not in break2 )
   grey spinner "Starting…" / "Ending…"

Break mini card ( break2 design, R11c: a card just above the button, arrow pointing at it; a tap outside closes it )
   header ( R11a, small icon, no punch ): icon · "Break" · "Fixed · 13:00 – 13:30" · pill
      pill: "Not started" grey / "Open now" blue / "On break" amber / "Late back" red / "Taken" green
      line: "Starts at 13:00 · 30 min" / "Open now · until 13:30" / "Started 13:05 · return by 13:30" / "Started 13:05 · was due 13:30"
   one button: red "Start break" (break time open) / grey "Start break" (not open: a tap shows why)
              / amber "End break" (on break; red once late) / dark spinner "Checking Location, Wi-Fi, Face…" / "Ending…"
   Team break status ( manager ) "Team on break · 2 of 5 · 1 late" ›
   "See details ›"  → the details sheet below, at full height

Break details sheet ( bottom sheet with a handle: tap it to switch height, drag up = full, drag down = half / close )
   header ( big icon, no punch )
   one big button as in the card; under it "Punch: Location, Wi-Fi, Face" before a start, or why Start is off ("Opens at 13:00" / "Not available now")
   half: Team break status row ( manager ) + "Drag up: all breaks, timeline and team"
   full: "Punch required" + Location, Wi-Fi, Face
         "Today's breaks": a card per break ( the current one amber ), sub + pill:
            "Opens at 13:00" Not started ( or "Later" for a later one ) / "Start any time until 13:30" Open now /
            "Back by 13:30" On break / "Was due 13:30 · 12 min late" Late back / "Taken 13:05 – 13:28" Taken /
            "Break time ended at 13:30" Missed
         "Today's timeline" ( R11b ): Check In 09:59 · Break started 13:05 · Break ended 13:28 · Check Out 17:16, only what happened
         "Open team page ›" ( manager; no team list here, the team page has it )

Toast ( dark card above the bar ): "Break started · 13:05 · back by 13:30", "Break ended · 13:28", "Break ended · 13:42 · 12 min late",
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
| R2 | The break data (today's breaks, the timeline, the team) loads **once** when Home first shows, and again when the user taps the Home tab again, the app comes back from the background, or a check in / check out succeeds on Home. | Same as the rest of Home; the timeline must show a new check in. |
| R3 | A tap on the button opens the **mini card** (R11c); its "See details" opens the **details sheet** (R11) at full height. | Design `preview-talentlink/feature/break2.html` (user, 2026-12-09), which refines A6c of `break.html`. |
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
| R11c | The **mini card** shows the header (R11a, no punch), one button, **Team break status** (manager) and "See details". The button: **Start break** within the break time; **End break** on break (red once late, amber before); a grey **Start break** otherwise, whose tap closes the card and shows the reason toast (R13). While a start runs it reads "Checking Location, Wi-Fi, Face…" (the punch checks; "Starting…" without a punch). Start / End close the card; the Break button then shows the spinner and a toast says how it went. The card follows the cubit while open. | break2 design. |
| R11 | The **details sheet** has a handle and two heights. Half: the header, the one button with a grey line under it (the punch before a start, or why Start is off), Team break status and "Drag up…". Full (where "See details" opens it): plus the punch checks, **Today's breaks** (a card per break with its status, the current one in amber), Today's timeline, and for a manager "Open team page". The full sheet has **no team list**: "Open team page" shows it (CL-9). Tap the handle to switch; drag it up for full, down for half, down from half to close. | break2 design; replaces the three-row menu of CL-1 – CL-6. |
| R11d | **Late back**: on break and past the due time. The button turns red "End · +N" (N = minutes late, updated every minute), the header pill "Late back" and icon red, End break red, the line "Started 13:05 · was due 13:30". | break2 design. |
| R11a | Above the rows, a **header** shows one break: its type and time, status, a line about it, and the punch checks. The break is the one of R10, else **the last one that ended**. With neither (no breaks, or all missed) only the title and the punch show, so a missed break never reads "Not started" (Q7). A break with no time set shows no times, and no line before it starts. | User request, 2026-12-01 (CL-2). |
| R11b | Under the rows, **Today's timeline** lists what the user did today, each with its time (HH:mm): **Check In**, **Break started** and **Break ended** for every break, **Check Out**. It comes from the **timeline API**, not from Home's check in / check out: the Break widget takes nothing from Home. The API sends only what happened, first to last (by time, as breaks don't depend on check in, R9), and the app keeps its order. With no step the whole section is hidden. A time with no date is **its last time before now** (up to an hour ahead, for a slow phone clock); a text that isn't a time shows as it is. A step of an unknown type is left out. It reloads with the break (R2) and after each Start / End. | User request, 2026-12-01 (CL-4); from the timeline API, user request 2026-12-10 (CL-8). |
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

**S2a. Header.** At 14:00, with his fixed break taken, Ahmed opens the menu. The header is about the next one: "Flexible · 15 min · 15:00 – 18:00", "Not started", "Take 15 min any time from 15:00 to 18:00". Once he has taken both it reads "Taken" and "Break taken 16:10 – 16:24".

**S2b. Timeline.** Ahmed checked in at 09:59 and is on a break since 13:05: the timeline reads Check In 09:59, Break started 13:05. At the end of the day it also has Break ended 13:28 and Check Out 17:16. The break he didn't take isn't there. On a night shift it reads Check In 22:00, Break started 00:10, Break ended 00:25, Check Out 06:00.

**S3. Late back.** Ahmed forgets to end his 13:00 – 13:30 break. At 13:50 End break still works. (The overrun violation is the server's, 006.)

**S4. Missed break.** Ahmed never started his 13:00 – 13:30 break and has no other one. After 13:30 the Start row reads "Not available now"; a Start shows "Break time ended at 13:30".

**S5. Two breaks.** Ahmed has a fixed break at 13:00 and a flexible one 15:00 – 18:00. After ending the first, the button goes grey until 15:00, then amber for the second. After both: green "Taken".

**S6. Manager.** Sara opens the menu: "Team on break · 2 of 5 · 1 overrun". She taps it: the list starts with "Sara Al-Otaibi · Overrun +12 min", then "Khalid Mansour · On break".

**S7. Not checked in.** Ahmed didn't check in today (working from a client site). His break time opens; he can still start it (R9, Q3).
