# 008 Home: Changelog

## Latest status (2026-12-10)

| | |
|---|---|
| Spec version | **v1.0** |
| Latest entry | **CL-1**: baseline of Home before the refactor |
| App code | branch `feature/shift-break-violation`. Refactor not started |
| QA | Nothing checked on a device. No tests written for Home. No Maestro flows |

Newest first, using the same entry template as 001.

---

## CL-1 · 2026-12-10 — v1.0 — Baseline of Home before the refactor

- **Change:** first version. 57 rules (R1–R54, with R34a–R34c), the refresh table and 43 test scenarios (S1–S43) that describe what Home does today.
- **Reason:** Home will be refactored; the same scenarios must pass before and after.
- **Affected area:** new folder `specs/008-home/`. No app code changed.
- **QA impact:** S1–S43 must be run once on a device before the refactor to confirm the baseline.
- **Decisions:**
  - Behaviour only, no reference to the code.
  - Wrong-looking behaviour is kept as **(Known problem)** with the pass that will change it, not corrected in the spec.
  - Home will reload when the internet comes back (Q1).
  - Home stops loading the quick-access list, the language flag and the last requests (Q2).
