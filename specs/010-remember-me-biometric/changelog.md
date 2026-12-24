# 010 Remember Me and Biometric Login: Changelog

## Latest status (2026-12-24)

| | |
|---|---|
| Spec version | **v1.0** |
| Latest entry | **CL-1**: business rules written from the code |
| App code | `testflight` @ `0b9ed818` (local copy) |
| QA | Not tested on a device. The existing unit tests were not run for this spec |

Newest first, using the same entry template as 001.

---

## CL-1 · 2026-12-24 — v1.0 — Business rules written from the code

- **Change:** first spec for Remember me and biometric login: what each one does, how they work together, and what logout, password change and expiry do to them.
- **Reason:** a user asked why the biometric prompt was not on the splash. The cause was Remember me off after a logout, and no document explained it.
- **Affected area:** all files (new spec). No app code was changed.
- **QA impact:** new checks T1 to T14.
- **Decisions:** none. The rules describe the current code. Q1 to Q6 need an answer.
