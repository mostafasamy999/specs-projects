# 005 Breaks: Changelog

## Latest status (2026-11-29)

| | |
|---|---|
| Spec version | **v0.1** |
| Latest entry | **CL-1**: first spec, written from the built code |
| App code | branch `feature/shift-break-violation`, committed. UI on the fake repository. API and punch not built |
| QA | 11 unit tests pass (`break_cubit_test.dart`). Rendered headless. Nothing checked on a device. No Maestro flows |

Newest first, using the same entry template as 001.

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
