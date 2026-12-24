# 004 Shifts — User scenarios and rules

> **Doc v0.17 · 2026-12-24 · spec v0.17 · synced to changelog CL-27**
> **"Branch" is now "company"** (CL-21): the API's `branchId` is a company id. The scenarios below that say "branch" mean the company, and those with "missing" / "late" wait for B7.
> **v0.9 follows the shifts API** ([api-contracts.md](api-contracts.md)): where the API can't support a rule, the rule changed (product owner, 2026-12-14).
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
     each day: number + icon; a flag in the corner = I work on a holiday
     legend ( the API's `styles`: icon + name )
4- day title ( "Today · Sun, 29 Nov" or "Mon, 30 Nov" ), under it the holiday's name ( R11a )
5- roster of the selected day
     one card per shift ( sticky header: colour, name, 07:00 – 15:00, "6 people · 1 missing · 1 late" )
       person row ( initials, name, "You" tag, pill, position · branch, change reason )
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
| R4 | The rest of the team is in the roster when GetMyShiftSchedule returns them, with the user, in one answer. The app has no permission check. | Backend decides who the user can see. CL-21. |
| R5 | The roster is **everyone** the API returns, whatever their company; the filter can narrow it to one (R23a). | User request, 2026-12-24 (CL-26). |

### Calendar

| # | Rule | Why |
|---|---|---|
| R6 | The screen opens on the **week view** with **today** selected (or the Home calendar event's day, R2). | The current week first. |
| R7 | Weeks run **Sunday – Saturday**, as on the Home calendar. The month view shows whole weeks, from the Sunday before the 1st to the Saturday after the last day. | Same as Home. |
| R8 | Week / Month changes with the switch, or by **swiping the calendar card down (month) or up (week)**, animated, as on the Home calendar. The new view shows the week or month of the **selected day**. | Product owner, 2026-11-29. |
| R9 | The arrows and a **sideways swipe** on the days move one week or one month. Towards the start of the line (left in English, right in Arabic) is the next page. A swipe slower than 250 px/s is ignored. The new page slides in from its side. | Product owner, 2026-11-29. |
| R10 | The arrows and a sideways swipe **select the first day of the new page**, and its roster loads: the **Sunday** of the week, or the **1st of the month** (not the faded days of the month before). Example: week 1 – 7 with the 3rd selected → next → the 8th. Month November with 14 Nov selected → next → 1 Dec. A **Week / Month change keeps** the selected day (R8). | Product owner, 2026-12-14 (Q11). |
| R11 | Each cell has the **colours and icon the API sends** (CL-22): on a working day those of the user's **own** shift, else those of the day (`style`: **leave**, **official holiday**, **day off**, also dashed, **no shift**). A day off is also a rest day, accumulated rest or standby **(Assumed, B4)**. The legend is the API's `styles`, with its names. When a server sends none, the old fixed colours show: gold morning, red evening, grey night (from the category, else the start time: morning from 05:00, evening from 12:00, night from 19:00), green leave, dashed day off, grey not assigned. One shift a day (R18): no dots. | User request, 2026-12-24 (CL-22): the company picks the look on the server. |
| R11a | An **official holiday** off is a holiday, not a day off. **Someone who works on a holiday keeps their shift**: the shift's look, a small red flag in the cell, and their row in the roster. The holiday's name shows under the day's title. | The API draws both as a holiday; the user must see that they work. CL-22. |
| R12 | Today has a red bar under its number. The selected day has a red outline. In the month view the days of the month before and after are faded and can't be tapped. | Design. |
| R13 | The calendar is the user's own shifts only. **The filter does not change it.** | CL-14 decision. |
| R14 | Each time the page changes (first shown, arrows, swipe, Week / Month) the days of that page are loaded, for the user **and** the team. | One call gives the calendar and every roster of the page (CL-21). |

### Selected day and roster

| # | Rule | Why |
|---|---|---|
| R15 | Tapping a day selects it and shows its roster **at once, with no call**. The title above the roster reads "Today · Sun, 29 Nov" for today, else "Mon, 30 Nov". | User request, 2026-12-22 (CL-21). |
| R16 | The roster is grouped **by shift** (morning, evening, night), then **"On leave"** (approved full-day leave). Only groups with people show. | Design. |
| R17 | A shift card's header stays at the top while its people scroll under it: icon on its colour, shift name, start – end, and "6 people · 1 missing · 1 late" (missing and late only when > 0). The times are 12 or 24-hour by the API's `timeFormat`. | Design. |
| R18 | Everyone has **at most one shift a day**, so a person is in one group only. A split shift is one shift: it reads from its first start to its last end. People with **no shift** that day, or a **day off**, are **not listed** (no "Day off" group). | Backend, 2026-12-14: never two shifts in a day. |
| R19 | Inside a group: **the user first**, then **missing**, then **late**, then everyone else; the API order is kept inside each of those. | Product owner. |
| R20 | **Missing and Late are not shown for now (B7):** GetMyShiftSchedule has no check in, and GetMyTeamAttendance is no longer called (user request, 2026-12-22). When there is one: a row is an initials avatar, name, then a pill. **Today only:** **Missing** (red) when the shift started with no check in, **Late 18m** (amber) when the check in is after the start (no grace period, **(Assumed, B3)**; the phone's time is taken as company time, **(Assumed, B2)**). Other days, someone checked in on time or not started yet, and someone the API has no attendance for, have no pill. In the On leave group: the leave type's name as saved ("Annual leave", green), no dates. Under the name: **position** · branch of that day, then **why the shift was changed** (amber, the text of the API), only on a changed day (CL-22). **Someone who works outside their own branch that day** (`isMyBranch` false) has an amber "Other branch" pill, and the branch's name in amber (CL-23); a missing, late or leave pill comes first. | Design. The API has attendance for today only and no leave dates (CL-18). |
| R21 | The user's own row is tinted, its avatar has a red ring, and its name has a "You" tag. | Design. |
| R22 | Rows are read only, no tap action. **(Assumed, Q6)** | Activities and requests were removed (CL-15). |
| R23 | A day with **no shift assigned to the user** shows a "Not assigned yet" banner in place of the roster, for a manager too. A day off has a shift and is not "not assigned". | Must not look like a day off. The API has no "week not assigned" value (CL-18). |

### Company

| # | Rule | Why |
|---|---|---|
| R23a | **Every company is shown at first** ("All companies"), so the user always sees themself and the "Other branch" pill (R20) says who works outside their own branch. The filter sheet can pick **one** company, not on the screen. The list is GetCompaniesAndEmployeesList, plus the **current company** (saved on the phone) when it is missing. The roster doesn't wait for the list. | User request, 2026-12-24 (CL-26): with one company, the user's own row could be missing. |
| R23b | The user can **change** it in "Filter shifts", one choice ("All companies" is first), applied on **Apply filters**. Picking one loads the shifts (R24) again. Closing the picker, or Select with it unticked, keeps the choice. With only one company the field is **locked** on "All companies". After a failure, opening the screen again (or Retry on the error card) tries the list again. | User request, 2026-12-22 (CL-21); CL-26. |
| R23c | Changing it keeps the day. It stays when the day or the page changes, and on Retry. **Reset and Clear filters go back to every company.** | A Reset that skips a field of its sheet looks broken. |
| R23d | With a company picked, a person is in the roster of the company **of their shift that day**; someone on leave, of their own company. **The same goes for the user**, whose calendar still shows all their shifts. **(Assumed, Q15)** | A row must not be under another company. |
| R23e | Removed (CL-26): with every company shown, the user is always in the roster. | |

### Filter

| # | Rule | Why |
|---|---|---|
| R24 | The filter icon opens "Filter shifts": the **company** (R23b) and the **shifts** of GetShifts as chips with their icon (several at once, tap again to clear); no chips when they can't load. **Nobody can filter by employee or department**. Header **Reset** clears the filter at once and closes the sheet (CL-24), then **Apply filters**. Nothing on the screen changes until one of them. | User request, 2026-12-22 (CL-21): it replaces Morning / Evening / Night. |
| R25 | **No date range.** The calendar picks the day. | Product owner, 2026-11-29 (CL-15): the date range in the filter repeated the calendar. |
| R26 | The picked shifts keep only those groups in the roster; **"On leave" always stays**. The app filters, with no call. | CL-21. |
| R27 | The badge counts one per shift, plus one for a **company**. Reset brings it to 0. | The company isn't on the screen: the badge says it is narrowed. |
| R28 | When the roster is empty: "No one works on this day." With a filter on (the badge isn't 0): "No employees match these filters." and a **Clear filters** link. | |

### States

| # | Rule | Why |
|---|---|---|
| R29 | Loading: shimmer in the roster. Error: "Couldn't load shifts." with Retry. Retry reloads the page's days, the shifts and the companies. **No pull to refresh** (CL-25). | App standard. |
| R30 | English and Arabic, RTL in Arabic. Times read left to right in Arabic too. | App standard. |

## 3. Scenarios

**S1. Employee checks the week.** Ahmed opens More → Shifts. The week view shows Sun 29 Nov – Sat 5 Dec: Sunday gold (morning), Monday red (evening), Friday dashed (day off). Today is selected, with a red bar. Under it "Today · Sun, 29 Nov" and the morning card with Ahmed first ("You").

**S2. The month.** Ahmed swipes the calendar card down. It opens to November 2026, the days of October and December faded. He swipes the days to the left: December, with 1 Dec selected. He swipes the card up: the week of the selected day.

**S3. Next week not assigned.** Ahmed taps the next arrow twice. Those days are grey; he taps one and sees "Not assigned yet".

**S4. Manager checks today.** Sara opens Shifts. The list is everyone, from every branch. The morning card reads "5 people · 1 missing · 1 late": Sara first, then the missing person, then the late one ("Late 18m"), then the rest. Then the evening and night cards, then "On leave" with "Annual leave". Someone who works outside their own branch has the "Other branch" pill.

**S4a. Manager changes the branch.** Sara opens the filter, taps the branch, picks Nasr City, taps Select, then Apply filters. The badge shows 1, and the roster is Nasr City's, without Sara. She taps tomorrow: still Nasr City. She opens the filter and taps Reset: the sheet closes, everyone again, with no badge.

**S5. Manager filters.** Sara picks the shift type "Evening" and taps Apply filters. The badge shows 1. The roster shows only the evening card of her branch, and "On leave". Her calendar and the branch don't change. There is nowhere to pick people.

**S6. Nothing matches.** On a day where nobody in the branch works evening or is on leave, the roster reads "No employees match these filters." Sara taps Clear filters: the full roster of her own branch comes back.

**S7. From the Home calendar (not built).** Ahmed taps Thursday's shift event on Home. Shifts opens with Thursday selected and its roster shown.
