# 009 Token Auth: Changelog

## Latest status (2026-12-24)

| | |
|---|---|
| Spec version | **v1.0** |
| Latest entry | **CL-1**: spec written from the code and logs |
| App code | `testflight` @ `0b9ed818` (local copy) |
| QA | Not tested on a device. The existing unit tests were not run for this spec |

Newest first, using the same entry template as 001.

---

## CL-1 · 2026-12-24 — v1.0 — Spec written from the code and logs

- **Change:** first spec for the login token: login and save (password and biometric), refresh, expiry, permission change.
- **Reason:** the team needs one place that says when the token is made, refreshed and lost, and what a 401 means.
- **Affected area:** all files (new spec). No app code was changed.
- **QA impact:** new checks T1 to T8.
- **Decisions:** none. The rules describe the current code. Unconfirmed points are open questions Q1 to Q8.
- **Confirmed from logs:**
  - A token lives 7 days on production and 70 minutes on the test server.
  - An expired token gets 401 from `ESSPermission` and from `RefreshToken`.
  - A permission change returns 401 with `SESSION_PERMISSIONS`, even while the token is valid.
