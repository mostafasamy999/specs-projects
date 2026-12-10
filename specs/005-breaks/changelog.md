# 005 Breaks: Changelog

## Latest status (2026-12-09)

| | |
|---|---|
| Spec version | **v0.7** |
| Latest entry | **CL-9**: no team list in the full details sheet |
| App code | branch `feature/shift-break-violation`, CL-6 and CL-7 committed (`de79e7bc`), CL-8 and CL-9 not committed. UI on the fake repository. API and punch not built |
| QA | 65 tests: 64 pass; `break_cubit_test.dart` "the fixed break, then the flexible one later" fails on the date (expects tomorrow 13:30, gets today), also without CL-6. Nothing checked on a device. No Maestro flows |

Newest first, using the same entry template as 001.

---

## CL-9 · 2026-12-10 — v0.7 — No team list in the full details sheet

- **Change:** the full details sheet no longer shows "TEAM BREAK STATUS", its "2 of 5 · 1 late" pill and the team rows. A manager still has "Open team page ›", which opens the team screen with the list. The half sheet's Team break status row and the mini card's are unchanged.
- **Reason:** user request, 2026-12-10: the list repeats what "Open team page" just below it shows.
- **Affected area:** layout, R11. `break_menu_sheet_widget.dart` (`_buildTeam` removed). No string or API change.
- **QA impact:** `break_menu_sheet_test.dart` "full" now expects no "TEAM BREAK STATUS" and one "Open team page". Not checked on a device.
- **Decisions:**
  - The team count pill went with the list; the count is still on the half sheet's row and in the mini card.

---

## CL-8 · 2026-12-10 — v0.7 — The timeline comes from the timeline API

- **Change:** "Today's timeline" in the details sheet no longer reads Home's check in / check out. A timeline API (check in, each break's start and end, check out) answers it, and `HomeBreakWidget` takes no parameters. The timeline loads with the break, after each Start / End, and after a check in / check out on Home.
- **Reason:** user request, 2026-12-10: the widget must not depend on Home's check in / out; a timeline API will return check in, check out and the breaks.
- **Affected area:** R2, R11b, tech §0, §1, §3, Q10, new Q11. New `remote_break_timeline_response.dart` (`RemoteDayStep`), `get_break_timeline_use_case.dart`, `BreaksRepository.getTimeline()`, `BreakState.timeline`; `FakeBreaksRepository` answers it from its `checkIn` / `checkOut` fields; `showBreakMenuSheet` and `HomeBreakWidget` lose `checkInTime` / `checkOutTime`; `check_in_out_widget.dart`, `home_screen.dart` (reload after a punch), DI. No string change. The API shape is a proposal.
- **QA impact:** `home_break_timeline_test.dart` now changes the fake's check in / out and reloads, and checks the bar's own time is not used; 2 new mapping tests. Not checked on a device.
- **Decisions:**
  - The app keeps the API's order; `DayStep.timelineOf` stays only for the fake to order its answer.
  - Times go through `DayStep.parseTime`, so ISO, "9:59 AM" and "17:16:21" all work until Q10 is answered.
  - A failed timeline load keeps the last one; it shows no error.
  - Built as its own call, not a field of today's breaks (Q11).
  - The fake checks in at 09:00 by default, so the sample sheet has a timeline.

---

## CL-7 · 2026-12-09 — v0.6 — Button, mini card and details sheet follow break2

- **Change:**
  - **Button:** 106 wide, the break2 colours; grey with the next opening time under "Break"; amber ring on break; new red "End · +12" with a red ring once late.
  - **Mini card:** pills "Open now" (blue) and "Late back" (red), line "Open now · until 13:30" / "was due 13:30", the Team break status row, "Checking Location, Wi-Fi, Face…" while starting.
  - **Details sheet:** replaces the three-row menu. It has a handle and two heights; at full it adds the punch, "Today's breaks" (a card per break) and the team list. "See details" opens it at full height.
  - **Toasts:** "Break started · 13:05 · back by 13:30"; "Break ended · 13:42 · 12 min late" when late.
  - The team pill says "1 late" instead of "1 overrun".
- **Reason:** user request, 2026-12-09: follow `preview-talentlink/feature/break2.html`, and keep to its button design.
- **Affected area:** layout, R3, R11, R11c, new R11d, toasts. `break_button_widget.dart`, `break_mini_card_widget.dart`, `break_menu_sheet_widget.dart` (rewritten), `break_menu_header_widget.dart`, `home_break_widget.dart`, `break_ui.dart`, `break_cubit.dart` / `break_state.dart` (`lateMinutes`), `team_break_row_widget.dart` (the pill wraps with large text instead of overflowing). 18 new strings in English and Arabic; `breakStarted` gets a `due` placeholder. No API change.
- **QA impact:** `break_menu_sheet_test.dart`'s sheet tests rewritten for the new sheet (5); 2 new mini card tests (team row, grey button with the time, late). Rendered headless (EN): button, card open / late, sheet full. Not checked on a device or in Arabic.
- **Decisions:**
  - The button keeps the bar's 50 px height (break2 is 60 px with taller Check in / out); its content scales down to fit.
  - The green "Taken" button stays for a day with every break taken; break2 has no such state.
  - A break whose time passed without a start is "Missed" (grey) in "Today's breaks" (Q7 still open).
  - The timeline keeps its current look; break2's is plainer.
  - The removed debug `print`s in `break_button_widget.dart` are not put back.

---

## CL-6 · 2026-12-09 — v0.5 — The Break mini card (design A6c)

- **Change:** a tap on the Break button opens a small card just above it instead of the menu: the current break's header (no punch), one button (Start break / End break / grey Start break / spinner) and "See details", which opens the menu as before. Start / End close the card; the button shows "Starting…" / "Ending…" and a toast tells how it went.
- **Reason:** user request, 2026-12-09: design A6c "Mini card + details" picked from the shortlist in `preview-talentlink/feature/break.html`.
- **Affected area:** R3, new R11c, layout. New `break_mini_card_widget.dart`; `home_break_widget.dart` (tap → card, a `GlobalKey` on the button); `break_menu_header_widget.dart` (`showPunch`, default on); new string `breakSeeDetails` (English and Arabic). Cubit, repository and menu unchanged. No API change.
- **QA impact:** 6 new tests (`break_mini_card_test.dart`); `home_break_timeline_test.dart` now opens the menu through "See details". Not checked on a device: check the card's place and arrow in English and Arabic, and on a small phone.
- **Decisions:**
  - A grey Start still closes the card and calls `start()`, which shows the reason toast, so the reason isn't hidden behind the card.
  - End is red once past the due time (design "late"); there is no "Late back" pill yet.
  - The punch chips stay in the menu only, as in the design.

---

## CL-5 · 2026-12-01 — v0.4 — Sample breaks at set times

- **Change:** the sample breaks are a fixed one 10:00 – 10:15 and a flexible 15 min one within 14:00 – 16:00. They used to follow the clock of when the app started. No rule changes.
- **Reason:** user request, 2026-12-01.
- **Affected area:** `fake_breaks_repository.dart`; tech §1.
- **QA impact:** 1 new test (what is open at each edge, and when each is due back); `home_break_timeline_test.dart` has its own break, open all day. To try Start on a device, use the app in those times.

---

## CL-4 · 2026-12-01 — v0.4 — The timeline is check in, breaks and check out

- **Change:** "Today's timeline" lists what happened: check in, each break's start and end, check out. A step that hasn't happened is hidden. It replaces CL-3's one step per break (never committed), so its "Missed" and "Not started" steps are gone.
- **Reason:** user request, 2026-12-01. It answers what "today's timeline" meant in CL-3.
- **Affected area:** R11b, S2b, Q7, new Q10. New `day_step.dart`; `break_menu_timeline_widget.dart`, `break_menu_sheet_widget.dart`, `home_break_widget.dart`, `check_in_out_widget.dart`. CL-3's `BreakToday.timeline`, `BreakUi.timelineStep` and `breakStatusMissed` are removed; new strings `breakStepStarted` and `breakStepEnded` (English and Arabic). No API change: it uses Home's times.
- **QA impact:** 27 new tests in 2 files; CL-3's timeline tests are replaced. Not checked on a device: check real punches, in English and Arabic.
- **Decisions:**
  - The order is by time, not check in first and check out last.
  - Times are HH:mm (R23), although the bar shows the server's "9:59 AM".
  - One check in and one check out: Home has no others (Q10).

---

## CL-3 · 2026-12-01 — v0.3 — Today's timeline in the menu

- **Change:** under its rows, the break menu shows "Today's timeline": each break of today with its status.
- **Reason:** user request, 2026-12-01. The prototype has no timeline in the break menu; it follows the violation details' one.
- **Affected area:** new R11b, S2b, Q7. New `break_menu_timeline_widget.dart`; `BreakToday.timeline`, `BreakUi.timelineStep`, `break_menu_sheet_widget.dart`; 2 strings (`breakTimeline`, `breakStatusMissed`) in English and Arabic. No API change.
- **QA impact:** 13 new tests. Not checked on a device.
- **Decisions:**
  - "Today's timeline" is read as today's **breaks**, not the day's check in / check out.
  - A missed break shows "Missed" in red (assumed, Q7). The button is unchanged.
  - The order is by the actual start, as a flexible break can start after a later one.

---

## CL-2 · 2026-12-01 — v0.2 — The menu's header is back

- **Change:** the break menu has its first header again (app commit `60feba19`, removed in `1fb92071`): icon, title, type and time, status, a line about the break, and the punch checks. It is adapted to several breaks a day.
- **Reason:** user request, 2026-12-01. It replaces the product owner's "only the three actions" (2026-11-29).
- **Affected area:** R3, R11, new R11a, S2a, Q7. New `break_menu_header_widget.dart`; `break_menu_sheet_widget.dart` (scrolls, no half screen limit), `BreakUi`, `BreakAllowance.hasTime`; 9 strings in English and Arabic, generated with `intl_utils`.
- **QA impact:** 12 new tests. Not checked on a device.
- **Decisions:**
  - The header is about the break Start / End act on, else the last one that ended.
  - "Check in first…" is not back: breaks don't depend on check in (R9).
  - A flexible break shows its own window, not "within shift" / "before 15:00".
  - "Taken" uses the button's string (`breakTakenShort`), so in Arabic it is "تمت" and not the old "تم أخذها".
  - The status pill and the punch checks wrap with large text; the first version overflowed.

---

## CL-1 · 2026-11-29 — v0.1 — First spec, written from the built code

- **Change:** new spec for the Break button, its menu, the toasts and Team break status. Written after the code, from the code and the product owner's requests of 2026-11-29:
  - breaks depend on each break's own time, not on check in / check out; Start only inside the time, End only after Start;
  - fake data is a list of break allowances, each fixed or flexible with its times, until the API exists;
  - the menu shows only the three actions, keeping the grey line under each;
  - the listener, button and menu live in `HomeBreakWidget`; Home only calls `reload()`.
- **Reason:** the feature was built without a spec; the specs README says the spec comes first, so this records the rules as built and the open questions.
- **Affected area:** all of 005.
- **QA impact:** 11 unit tests. No device check.
- **Decisions:**
  - Several breaks a day, each fixed or flexible (R5 – R7); windows past midnight (R8).
  - The button follows the clock with a timer (R4).
  - End always works after Start, even late (R14).
  - The API shape in tech §3 is a **proposal**, not agreed with backend.
  - Code review findings and open questions Q1 – Q9 are in [next-tasks-open-questions.md](next-tasks-open-questions.md).
