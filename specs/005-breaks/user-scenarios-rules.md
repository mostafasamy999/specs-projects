# 005 Breaks — User scenarios and rules

> **Doc v0.15 · 2026-12-24 · spec v0.15 · synced to changelog CL-19**
> What the feature must do. Where it is in the code: [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md).
> Rules marked **(Assumed)** are not confirmed yet; each one points to a question in [next-tasks-open-questions.md](next-tasks-open-questions.md).

## 1. Screen layout

```
#HomeScreen, Check in / Check out bar
1- [ Check in ] [ Check out ] [ Break ]        ( Break only when the rule shows it )

Break button states ( break2 design: 106 wide, as tall as Check in / Check out )
   grey "Break" + "13:00"      outside every break time; the small line is when the next one opens
   amber outline "Break"       a break can start now
   solid amber "End · 24:59"   on break, time left until back, counting down ( amber ring )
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
         "Today's timeline" ( R11b ): the server's timeline: Check In 09:59 · Break started 13:05 · Break ended 13:20 · 15 min · Check Out 17:16
         "Open team page ›" ( manager; no team list here, the team page has it )

Toast ( dark card above the bar ): "Break started · 13:05 · back by 13:30", "Break ended · 13:28", "Break ended · 13:42 · 12 min late",
   "Break time opens at 15:00", "Break time ended at 18:00", "Break already taken today · long-press for more" (to fix, no long press), error "Couldn't update your break. Try again."

#TeamBreaksScreen ( manager )
1- app bar ( back, "Team break status" )
2- one card, a row per person: initials, name, "Checked in 09:05" (nothing when not checked in),
   pill "On break" / "Working" / "Not checked in" / "Checked out"
   ( "Overrun +12 min", "Break taken" and "Since 13:05 · due 13:35" only when break times come, Q14 )
```

## 2. Rules

### The button

| # | Rule | Why |
|---|---|---|
| R1 | The Break button is in the Check in / Check out bar on #HomeScreen, after Check out. It shows only when the server says the user has a break today (`hasBreak`); otherwise the bar is as before. | HR turns breaks on per employee. |
| R2 | The break state (`GetBreakPunchState`, which also carries the timeline times) and the team load **once** when Home first shows, and again when the user taps the Home tab again, the app comes back from the background, and after every Start / End. After a check in / check out **succeeds** on Home, the break state alone loads again, not the team (CL-17). | Same as the rest of Home; the timeline must show a new check in. |
| R3 | A tap on the button opens the **mini card** (R11c); its "See details" opens the **details sheet** (R11) at full height. | Design `preview-talentlink/feature/break2.html` (user, 2026-12-09), which refines A6c of `break.html`. |
| R4 | The button follows the clock **by reloading**: one timer asks the server again when the status can change: not available → the next break `from` today (a break not taken); available → the open break's `to`; on break → `breakEndsAt` or the break's `to`, whichever is first; late / hidden → no timer. + 2 s, at least 5 s. A failed load does nothing (no retry). Reloads otherwise only on Home first shown, the Home tab opened from another tab (not a tap on the open Home tab), resume on Home, after Start / End, and after a check in / check out succeeds on Home (CL-17; CL-13 had taken it out). Opening "See details" does not reload (CL-16). The phone does no window maths. | The user must not see "Break" active after its time; the server is the source of truth (CL-11, CL-13). |

### Allowances

| # | Rule | Why |
|---|---|---|
| R5 | The user has **0 or more break allowances a day**, set by HR. Each has a time window `from – to` ("13:00 – 13:30") and is either **fixed** or **flexible**. | Product owner, 2026-11-29. |
| R6 | **Fixed:** starts inside its window, the user is due back at the window's end. | |
| R7 | **Flexible:** `minutes` long; starts any time inside its window; the user is due back `minutes` after the start, which can be after the window's end. | |
| R8 | A window whose end is not after its start runs **past midnight** ("23:30 – 00:30"). | Night shifts. |
| R9 | Breaks depend on **their own time, not on check in / check out**. The user can start a break without checking in. **(Assumed, Q3)** | Product owner, 2026-11-29: "independent of check in / out". |
| R10 | The break the button and menu are about: the one **in progress** (`open`); else the one **open now** (`now`); else the **next** (`later`); else the **last taken** (`done`). None when all are missed or there are none. | CL-11: from the server's `state`. |

### Start and end

| # | Rule | Why |
|---|---|---|
| R11c | The **mini card** shows the header (R11a, no punch), one button, **Team break status** (manager) and "See details". The button: **Start break** within the break time; **End break** on break (red once late, amber before); a grey **Start break** otherwise, whose tap closes the card and shows the reason toast (R13). While a start runs it reads "Checking Location, Wi-Fi, Face…" (the punch checks; "Starting…" without a punch). Start / End close the card; the Break button then shows the spinner and a toast says how it went. The card follows the cubit while open. | break2 design. |
| R11 | The **details sheet** has a handle and two heights. Half: the header, the one button with a grey line under it (the punch before a start, or why Start is off), Team break status and "Drag up…". Full (where "See details" opens it): plus the punch checks, **Today's breaks** (a card per break with its status, the current one in amber), Today's timeline, and for a manager "Open team page". The full sheet has **no team list**: "Open team page" shows it (CL-9). Tap the handle to switch; drag it up for full, down for half, down from half to close. | break2 design; replaces the three-row menu of CL-1 – CL-6. |
| R11d | **Late back**: on break and past the due time. The button turns red "End · +N" (N = minutes late, worked out from the clock every second, so it is right after the app was in the background), the header pill "Late back" and icon red, End break red, the line "Started 13:05 · was due 13:30". | break2 design. |
| R11a | Above the rows, a **header** shows one break (R10): its type and time, status, a line about it, and the punch checks (`requireLocation` / `requireWifi` / `requireFace`). With none (no breaks, or all missed) only the title and the punch show, so a missed break never reads "Not started" (Q7). A taken break's line is "Break taken" (the API sends no start / end per break). A break with no time set shows no times. | User request, 2026-12-01 (CL-2); CL-11. |
| R11b | Under the rows, **Today's timeline** lists the server's `timeline` (CL-15), in its order, each with its time (HH:mm, `at` in the phone's time): **Check In**, **Break started**, **Break ended** ("Break ended · 15 min" when the server sends `minutes`), **Check Out**; a step the app doesn't know shows the server's `name` (Q12). When the server sends no `timeline`, the app builds it: **Check In** (`checkInAt`), **Break started** (`breakStartedAt`, only while on break), **Check Out** (`checkOutAt`), in time order. Only what happened; "You haven't checked in yet today" when empty. It comes with the break state, not from Home's check in / check out. | CL-4, CL-8, CL-11. Server timeline: user, 2026-12-16 (CL-15). |
| R12 | **Start break** works only when the server says so (`canStart`). | CL-11: the server decides. |
| R13 | When Start / End is refused, the toast shows the server's `startMessage` / `endMessage`. Without one: "Break time opens at 15:00" before the next break, else "Not available now". After a punch, the toast shows the server's `message`; without one the app's own ("Break started · 13:05 · back by 13:35", "Break ended · 13:28"). A failed punch shows the server's error. | The user knows why nothing happened. |
| R14 | **End break** works only after Start break, and **still works after the window or the due time**, so a late break can always end. | |
| R15 | One break at a time. A taken break can't start again. | |
| R16 | The server checks every start and end; a refused one shows the error toast and the state is reloaded. | The phone's clock can be wrong (Q5). |
| R17 | When the server asks for checks (`requireLocation`, `requireWifi`, `requireFace`), Start and End go through them as check in does, before `InsertBreakPunch`: the permissions, the geofence (`requireLocation`), the Wi-Fi (`requireWifi`), the camera and face match (`requireFace`). A failed check shows check in's dialog and nothing is sent; closing a permission or the camera sends nothing, no message. The punch sends the position, `distance`, the Wi-Fi details and the photo. | HR rule per employee. Built in CL-12; not checked on a device. |

### Team break status (manager)

| # | Rule | Why |
|---|---|---|
| R18 | Only a manager sees the Team break status row and screen: the team attendance permission, `checkEssPermission(RequestTypeId.myTeamAttendance)`, id 6165, as My team of 006 (**to confirm, Q4**). Without it the team is not loaded either. | User request, 2026-12-24 (CL-18). |
| R19 | The screen lists the team from GetMyTeamAttendance `members` (CL-16): **overrun** first (late back), then **on break**, **working**, **taken**, **not checked in**, **checked out**; the API order is kept inside each. Today the API gives only on break / working / not checked in / checked out (`onBreak`, `checkInAt`, `checkOutAt`). | Who needs attention first. |
| R20 | Each row: initials, name, a line under it, and a pill: "On break" (amber), "Working" (grey), "Not checked in" (grey), "Checked out" (grey); with break times also "Overrun +12 min" (red), "Break taken" (green). The line: "Since 13:05 · due 13:35" / "13:00 – 13:30" when break times are known, else "Checked in 09:05"; nothing when not checked in. Read only. | |
| R21 | The menu row reads "Team on break · 2 of 5", plus "· 1 overrun" when someone is late back. | |
| R22 | Loading, error ("Couldn't load your team's breaks") with Retry, empty ("No one in your team works today"), pull to refresh. | App standard. |

### General

| # | Rule | Why |
|---|---|---|
| R23 | English and Arabic, RTL in Arabic. Times "HH:mm". | App standard. |

## 3. Scenarios

**S1. Fixed break.** Ahmed's fixed break is 13:00 – 13:30. At 12:50 the button is grey; he taps it, the menu's Start row is faded with "Opens at 13:00". At 13:00:02 the button turns amber on its own (the refresh timer asks the server; Ahmed does nothing). At 13:05 he taps Start break: toast "Break started · 13:05", button "End · 25:00", counting down to 13:30. At 13:28 he taps End break: toast "Break ended · 13:28".

**S2. Flexible break.** Ahmed's flexible break is 15 min between 15:00 and 18:00. He starts it at 16:10: button "End · 16:25".

**S2a. Header.** At 14:00, with his fixed break taken, Ahmed opens the menu. The header is about the next one: "Flexible · 15 min · 15:00 – 18:00", "Not started", "Take 15 min any time from 15:00 to 18:00". Once he has taken both it reads "Taken" and "Break taken 16:10 – 16:24".

**S2b. Timeline.** Ahmed checked in at 09:59 and is on a break since 13:05: the timeline reads Check In 09:59, Break started 13:05. At the end of the day it also has Break ended 13:28 and Check Out 17:16. The break he didn't take isn't there. On a night shift it reads Check In 22:00, Break started 00:10, Break ended 00:25, Check Out 06:00.

**S3. Late back.** Ahmed forgets to end his 13:00 – 13:30 break. At 13:50 End break still works. (The overrun violation is the server's, 006.)

**S4. Missed break.** Ahmed never started his 13:00 – 13:30 break and has no other one. After 13:30 the Start row reads "Not available now"; a Start shows "Break time ended at 13:30".

**S5. Two breaks.** Ahmed has a fixed break at 13:00 and a flexible one 15:00 – 18:00. After ending the first, the button goes grey until 15:00, then amber for the second. After both: green "Taken".

**S6. Manager.** Sara opens the menu: "Team on break · 2 of 5 · 1 overrun". She taps it: the list starts with "Sara Al-Otaibi · Overrun +12 min", then "Khalid Mansour · On break".

**S7. Not checked in.** Ahmed didn't check in today (working from a client site). His break time opens; he can still start it (R9, Q3).
