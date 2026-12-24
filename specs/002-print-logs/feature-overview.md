# 002 Print Logs — Feature overview (HIGH-LEVEL)

> **Doc v1.3 · 2026-12-24 · spec v1.3 · synced to changelog CL-20**

## What it is

Every `printLog(...)` the app makes is also saved to files on the device, not only shown in the console and sent to Crashlytics. Prints are collected in a small file, **Buffer.txt** (100 prints). Each time it fills, they move into the big file, **PrintLogsFile.txt** (trimmed to its newest half when it passes 10 MB), and the buffer starts again empty. Each saved print starts with a sequential transaction ID (`TX-000042`). Every app lifecycle change (foreground, background, closing) prints an obvious `[LIFECYCLE]` entry.

A masked copy of `PrintLogsFile.txt` is uploaded to the backend (`SaveErrorLog`) in four cases (exact conditions: [user-scenarios-rules.md](user-scenarios-rules.md) §1.1). Each upload's title starts with a tag that says where it came from:

| When | Tag | Clears the files? | Waits? |
|---|---|---|---|
| The user sends a report from the report issue screen | `[Manual_Uploaded_when_reporting_issue]` | Yes, after a successful send | Yes |
| Every 2nd password or biometric login that ends, success or failure | `[Auto_Uploaded_when_login_2_times]` | No | No, runs in the background |
| Every 2nd error dialog shown (error keyword in Arabic or English, or a failure result dialog) | `[Auto_Uploaded_when_error_dialog_2_times]` | No | No, runs in the background |
| Home data finishes loading and the last upload of this kind is 3 days old or more | `[Auto_Uploaded_every_3_days]` | No | No, runs in the background |

A fifth caller, `LogUploader`, sends saved API and app errors as JSON without the log file. It is **off** on `testflight` since 2026-12-21 (R35).

## Why

- Console output is gone once the app closes, and Crashlytics only keeps a short log and only for errors. Support and QA need the full history of what the app did before a problem happened.
- A small buffer keeps writes cheap. The big file keeps the history.
- The transaction ID gives every line an order and a reference ("see TX-001204") that survives app restarts.
- Lifecycle entries show when the user left, came back or closed the app, right between the other prints.
- Uploading on login and on error dialogs gives support the logs of a failure without waiting for the user to report it. The tag and the dialog text say what the user saw.

## Scope

**In scope**
- Two files per app install: `Buffer.txt` and `PrintLogsFile.txt`, in `<app documents>/print_logs/`
- Moving the buffer into the big file every 100 prints, and before every upload
- Trimming the big file to its newest half when a move takes it over 10 MB, or when writing to it fails
- No print lost or reordered while the files are being moved or trimmed
- Sequential transaction ID on every saved print, continuing after a restart
- The same secret hiding as Crashlytics (`LogSanitizer`) when saving, and `LogPrivacyMasker` on the uploaded copy (passwords, OTPs, keys, salary and amount values). Tokens and JWTs are **not** hidden ([Q6](next-tasks-open-questions.md))
- An obvious, searchable `[LIFECYCLE]` print on every app lifecycle change and at start (not on web)
- Uploading the masked copy on report-issue send, on every 2nd login, on every 2nd error dialog and every 3 days, with a tag in the title
- Web: the same file logic in memory, for the open tab only

**Out of scope (for now)**
- Error messages shown in a screen's own `AlertDialog`, a SnackBar or a toast (not uploaded; the screens are listed in [user-scenarios-rules.md](user-scenarios-rules.md) §4)
- Changing what Crashlytics or the API log store (`ApiLogStore` / `LogUploader`) records

## Status

**All four uploads are committed on `testflight` @ `0b9ed818`. Last recorded test run (2026-12-08, `1f90b19f`): 29 of 32 logging unit tests pass; the 3 lifecycle tests fail because the test no longer captures prints (not a code bug, see tech §5). The automatic uploads have unit tests since then, but have not been checked on a device. Three known problems in the uploads are listed in [next tasks](next-tasks-open-questions.md) #1–#3.**

`SaveErrorLog` is described in [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md) §7. There is no separate `api-contracts.md`. As agreed, there are no Maestro flows: the files and the uploads aren't visible on screen.

## Where to look next

| Need | File |
|---|---|
| Every rule and what the user / developer sees | [user-scenarios-rules.md](user-scenarios-rules.md) |
| Change code: files, classes, flow, design | [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md) |
| History of the requirement and why each step was taken | [changelog.md](changelog.md) |
| What's left, open questions | [next-tasks-open-questions.md](next-tasks-open-questions.md) |
