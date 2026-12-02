# 004 Shifts — User scenarios and rules

> **Doc v0.8 · 2026-12-01 · spec v0.8 · synced to changelog CL-17**
> What the feature must do. Where it goes in the code: [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md).
> Rules marked **(Assumed)** are not confirmed yet; each one points to a question in [next-tasks-open-questions.md](next-tasks-open-questions.md).
> **v0.6 numbers the rules again** for the calendar + roster design. Rule numbers in changelog entries before CL-15 refer to the v0.4 rules (tabs, period bar, day cards).

## 1. Screen layout

```
#ShiftsScreen
1- app bar ( back, title "Shifts", filter icon with count badge )
2- "Calendar" title + Week / Month switch
3- calendar card ( swipe down = month, swipe up = week )
     previous arrow · "29 Nov – 5 Dec 2026" or "November 2026" · next arrow
     weekday row ( Sun … Sat; today's weekday red in the week view )
     days ( 1 row in the week view, 4–6 rows in the month view; swipe sideways for the previous / next page )
     legend ( Morning, Evening, Night, Leave, Not assigned, More than one shift )
4- day title ( "Today · Sun, 29 Nov" or "Mon, 30 Nov" )
5- roster of the selected day
     one card per shift ( sticky header: colour, name, 07:00 – 15:00, "6 people · 1 missing · 1 late" )
       person row ( initials, name, "You" tag, pill, department · branch )
     "On leave" card ( person row with the leave pill )
     or "Not assigned yet" banner / empty message / loading / error
6- filter bottom sheet ( manager only: "Branch" · New Cairo · chevron, or a lock with one branch; shift types, Reset, Apply filters )
7- "Select branch" bottom sheet, over the filter ( manager only: one choice, Select )
```

## 2. Rules

### Access and entry

| # | Rule | Why |
|---|---|---|
| R1 | #ShiftsScreen opens from #MoreScreen → work overview, a row "Shifts" after "upcoming calendar". | Next to the other work overviews. |
| R2 | #ShiftsScreen also opens when the user taps a **shift event** in the #HomeScreen calendar, with that day selected (its week in the week view). **Not built** (Q2). | The user tapped their own shift for that day. |
| R3 | Every user sees their own calendar and their own row in the roster. **(Assumed, Q1)** | Every employee has shifts. |
| R4 | The rest of the team is in the roster only when the user has the shift-team ESS permission (id TBD, Q9). Without it the roster has only the user's own row. **Stand-in:** `canSeeTeam: true` is hard-coded. | Managers only. |
| R5 | The team is **everyone under the manager in the hierarchy** (direct reports and their reports, down to the bottom) **in the selected branch** (R23a). | Answer 6 (v0.2); user request, 2026-12-01. |

### Calendar

| # | Rule | Why |
|---|---|---|
| R6 | The screen opens on the **week view** with **today** selected (or the Home calendar event's day, R2). | The current week first. |
| R7 | Weeks run **Sunday – Saturday**, as on the Home calendar. The month view shows whole weeks, from the Sunday before the 1st to the Saturday after the last day. | Same as Home. |
| R8 | Week / Month changes with the switch, or by **swiping the calendar card down (month) or up (week)**, animated, as on the Home calendar. The new view shows the week or month of the **selected day**. | Product owner, 2026-11-29. |
| R9 | The arrows and a **sideways swipe** on the days move one week or one month. Towards the start of the line (left in English, right in Arabic) is the next page. A swipe slower than 250 px/s is ignored. The new page slides in from its side. | Product owner, 2026-11-29. |
| R10 | Changing the page **keeps the selected day**, even when it is no longer on screen. **(Assumed, Q11)** | Not decided yet. |
| R11 | Each cell takes the colour of the user's **own** shift that day, from its start time: **morning** (gold) from 05:00, **evening** (red) from 12:00, **night** (grey) from 19:00. **Leave** is green, a **day off** is dashed, a day of a week **not assigned** yet is grey. A day with more than one shift has one dot per shift. | Design "Shift Module". "Not assigned" got its own colour (CL-14). |
| R12 | Today has a red bar under its number. The selected day has a red outline. In the month view the days of the month before and after are faded and can't be tapped. | Design. |
| R13 | The calendar is the user's own shifts only. **The filter does not change it.** | CL-14 decision. |
| R14 | Each time the page changes (first shown, arrows, swipe, Week / Month) the days of that page are loaded. | Only what is on screen. |

### Selected day and roster

| # | Rule | Why |
|---|---|---|
| R15 | Tapping a day selects it and loads its roster. The title above the roster reads "Today · Sun, 29 Nov" for today, else "Mon, 30 Nov". | |
| R16 | The roster is grouped **by shift** (morning, evening, night), then **"On leave"** (approved full-day leave). Only groups with people show. | Design. |
| R17 | A shift card's header stays at the top while its people scroll under it: colour, shift name, start – end, and "6 people · 1 missing · 1 late" (missing and late only when > 0). | Design. |
| R18 | Someone with two shifts that day is in both groups. People with **no shift** that day are **not listed** (no "Day off" group). | Design (CL-14). |
| R19 | Inside a group: **the user first**, then **missing**, then **late**, then everyone else; the API order is kept inside each of those. | Product owner. |
| R20 | A row: initials avatar, name, then a pill: **Missing** (red) when the shift started with no check in, **Late 18m** (amber) when checked in late, the leave label ("Annual · to 25 Nov", green) in the On leave group; no pill when checked in on time or not started yet. Under the name: department · branch of that shift. | Design. |
| R21 | The user's own row is tinted, its avatar has a red ring, and its name has a "You" tag. | Design. |
| R22 | Rows are read only, no tap action. **(Assumed, Q6)** | Activities and requests were removed (CL-15). |
| R23 | A day of a week the admin hasn't assigned shows a "Not assigned yet" banner in place of the roster. | Must not look like a day off. |

### Branch (manager only)

| # | Rule | Why |
|---|---|---|
| R23a | **Exactly one branch is always selected**. It is **in the filter sheet, not on the screen** (CL-17). It starts on the manager's **own** branch, else the first one. The roster loads only once there is a branch, and there is no roster of all the branches. If the branches can't load, the roster shows the error, and Retry loads both. | User request, 2026-12-01 (CL-16). |
| R23b | The manager can **change** it in "Filter shifts": the branch field opens "Select branch", one choice, and it changes on **Apply filters**, with the shift types. Closing the picker, or Select with the branch unticked, keeps the current one. With only one branch the field is locked. | User request, 2026-12-01 (CL-17). |
| R23c | Changing it keeps the day. It stays when the day or the week changes, and on pull to refresh. **Reset and Clear filters go back to the first branch** (R23a), never to none. The next time the screen opens, it starts as in R23a. | A Reset that skips a field of its sheet looks broken. |
| R23d | A person is in the roster of the branch **of their shift that day**; someone on leave, of their usual branch. **The same goes for the manager**: not in the roster of another branch (the calendar still shows their shifts). **(Assumed, Q15)** | A row must not be under another branch. |
| R23e | A manager with **no branch** sees only themselves and no field, like an employee. **(Assumed, Q16)** | Never the whole team. |

### Filter

| # | Rule | Why |
|---|---|---|
| R24 | The filter icon opens "Filter shifts": for a manager, the **branch** (R23b); for everyone, **shift types** as chips (several at once, tap again to clear). **Nobody can filter by employee or department**, managers included. Header **Reset**, then **Apply filters**. Nothing changes until Apply. | User request, 2026-12-01 (CL-16); it replaces the people field of CL-12. |
| R25 | **No date range.** The calendar picks the day. | Product owner, 2026-11-29 (CL-15): the date range in the filter repeated the calendar. |
| R26 | Shift types keep only those groups in the roster; **"On leave" always stays**. The filter and the branch are sent to the API. | |
| R27 | The badge counts one per shift type, plus one for a **branch other than the first one** (R23a). Reset brings it to 0. | The branch isn't on the screen: the badge says it changed. |
| R28 | When the roster is empty: "No one works on this day." With a filter on (the badge isn't 0): "No employees match these filters." and a **Clear filters** link. | |

### States

| # | Rule | Why |
|---|---|---|
| R29 | Loading: shimmer in the roster. Error: "Couldn't load shifts." with Retry. Pull to refresh reloads the calendar page and the roster. | App standard. |
| R30 | English and Arabic, RTL in Arabic. Times read left to right in Arabic too. | App standard. |

## 3. Scenarios

**S1. Employee checks the week.** Ahmed opens More → Shifts. The week view shows Sun 29 Nov – Sat 5 Dec: Sunday gold (morning), Monday gold with two dots (morning and evening), Friday dashed (day off). Today is selected, with a red bar. Under it "Today · Sun, 29 Nov" and the morning card with Ahmed first ("You").

**S2. The month.** Ahmed swipes the calendar card down. It opens to November 2026, the days of October and December faded. He swipes the days to the left: December. He swipes the card up: the week of the selected day.

**S3. Next week not assigned.** Ahmed taps the next arrow twice. Those days are grey; he taps one and sees "Not assigned yet".

**S4. Manager checks today.** Sara opens Shifts. The branch is hers, New Cairo. The morning card reads "5 people · 1 missing · 1 late": Sara first, then the missing person, then the late one ("Late 18m"), then the rest. Then the evening and night cards, then "On leave" with "Annual · to 2 Dec". Everyone is in New Cairo.

**S4a. Manager changes the branch.** Sara opens the filter, taps the branch, picks Nasr City, taps Select, then Apply filters. The badge shows 1, and the roster is Nasr City's, without Sara. She taps tomorrow: still Nasr City. She opens the filter, taps Reset, then Apply filters: New Cairo again, with no badge.

**S5. Manager filters.** Sara picks the shift type "Evening" and taps Apply filters. The badge shows 1. The roster shows only the evening card of her branch, and "On leave". Her calendar and the branch don't change. There is nowhere to pick people.

**S6. Nothing matches.** On a day where nobody in the branch works evening or is on leave, the roster reads "No employees match these filters." Sara taps Clear filters: the full roster of her own branch comes back.

**S7. From the Home calendar (not built).** Ahmed taps Thursday's shift event on Home. Shifts opens with Thursday selected and its roster shown.
