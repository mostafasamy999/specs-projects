# 005 Breaks: Changelog

## Latest status (2026-12-01)

| | |
|---|---|
| Spec version | **v0.4** |
| Latest entry | **CL-5**: sample breaks at set times |
| App code | branch `feature/shift-break-violation`, committed except CL-5. UI on the fake repository. API and punch not built |
| QA | 55 tests pass (`break_cubit_test.dart` 12, `break_menu_sheet_test.dart` 16, `home_break_timeline_test.dart` 1, `day_step_test.dart` 26). The menu was rendered headless for CL-4 (EN / AR). Nothing checked on a device. No Maestro flows |

Newest first, using the same entry template as 001.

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
