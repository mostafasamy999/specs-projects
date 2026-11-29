# 006 Attendance violations: Changelog

## Latest status (2026-11-29)

| | |
|---|---|
| Spec version | **v0.1** |
| Latest entry | **CL-1**: first spec, written from the built code (bulk decisions included) |
| App code | branch `feature/shift-break-violation`, committed. UI on the fake repository. API and notification not built |
| QA | 18 unit tests pass (`violations_cubits_test.dart`). Rendered headless (EN / AR). Nothing checked on a device. No Maestro flows |

Newest first, using the same entry template as 001.

---

## CL-1 · 2026-11-29 — v0.1 — First spec, written from the built code

- **Change:** new spec for the Home card, #ViolationsScreen and #ViolationDetailsScreen, including what the product owner asked for on 2026-11-29:
  - the screens' accent is primary, not black (R31);
  - the Home card is its own widget; Home only calls `reload()` (R8);
  - a manager on My team can **pick several** violations and Approve, Reject or Update them at once (R22 – R30).
- **Reason:** the feature was built without a spec; the specs README says the spec comes first, so this records the rules as built and the open questions.
- **Affected area:** all of 006.
- **QA impact:** 18 unit tests, 8 of them for select mode. No device check.
- **Decisions (bulk, proposed to the product owner, not confirmed yet):**
  - only remarked team violations can be picked (R23);
  - one note for all (R27);
  - bulk Update: the same minutes on each, up to the shortest picked one; off when one has no minutes (R28, Q5);
  - all or nothing (R29, Q6);
  - a chip that hides a pick drops it (R25).
- The API shape in tech §2 is a **proposal**, not agreed with backend. Code review findings and Q1 – Q11 are in [next-tasks-open-questions.md](next-tasks-open-questions.md).
