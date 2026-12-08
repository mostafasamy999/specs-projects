# 002 Print Logs: Changelog

## Latest status (2026-12-08)

| | |
|---|---|
| Spec version | **v1.2** |
| Latest entry | **CL-8**: upload the logs when an error dialog shows |
| App code | `testflight` @ `1f90b19f`, all committed. 29 of 32 logging unit tests pass (3 lifecycle tests broken by a test change, tech §5). No tests for the login and dialog uploads |
| QA | Unit tests only. No Maestro flows. Uploads not checked on a device. 3 known upload problems: next tasks #1–#3 |

Newest first, using the same entry template as 001.

---

## CL-8 · 2026-12-08 — v1.2 — Upload the logs when an error dialog shows

- **Change:** new `core/utils/logging/error_dialog_log_upload.dart` with `errorDialogKeys`, `matchErrorDialogKey()` and `uploadLogsForErrorDialog()`. `showMassageDialogWidget` and `showActionDialogV2Widget` call it with their text, and upload when it contains an Arabic or English error keyword. `ResultDialogWidget.show` calls it for every failure result. Tag `Auto_Uploaded_when_error_dialog`; title names the dialog, the screen route and the keyword; description is the dialog text (R30–R33, S8, S9, §4). App commit `1f90b19f`.
- **Reason:** the request was to send the logs, like the report issue screen but without clearing, whenever the user sees an error, exception, session-expired or request-format message in Arabic or English, without making the app lag.
- **Affected area:** user-scenarios-rules R30–R33, S8–S10, §4 · tech §1, §2, §3.11, §6 · overview · next tasks #1–#4, #8
- **QA impact:** no unit tests yet (next tasks #4). Keyword matching checked once with a scratch script on 16 real messages.
- **Decisions:**
  - Hooked in the three shared dialog helpers, not in each screen: `showMassageDialogWidget` alone is used by 36 files.
  - Screens' own `AlertDialog`s are ignored (asked). SnackBars and toasts are not dialogs and are listed for later.
  - Keyword check for message and action dialogs (asked); every failure result dialog uploads (asked).
  - Not awaited, and only one error-dialog upload at a time, so the dialog never waits and repeated errors don't flood the backend.
  - No-internet messages and "try again" are not keywords: offline uploads fail anyway, and Arabic `failed` is "حاول مرة أخرى", which would make Arabic upload where English doesn't.
  - The code was first put in `show_massage_dialog_widget.dart`, then moved to its own file under `core/utils/logging/` (asked).
  - Known problems found in review, not fixed yet: shared temporary file, double uploads, substring keyword matches (next tasks #1–#3).

## CL-7 · 2026-12-08 — v1.2 — Upload the logs on every login result, and tag every upload

- **Change:** `LoginBloc._uploadLoginLogs()` moves the buffer and uploads the masked copy through `SendReportIssueUseCase`, awaited, right before every password and biometric login result, success or failure, without clearing the files (R26–R29, S6, S7). `ReportIssueDraft` gets a `tag` field and `taggedTitle` (`[tag] title`), which the repository now sends as the title. Tags: `Auto_Uploaded_when_login` for login, `Manual_Uploaded_when_reporting_issue` as the report screen's default (R24). App commits `1703dcf3`, `0ba2a68f`.
- **Reason:** the request was to send the logs, like the report issue screen but without clearing, before a login shows success or failure, for both the login button and biometrics, and to tag each upload with a clear name.
- **Affected area:** user-scenarios-rules R24, R26–R29, S6, S7 · tech §1, §2, §3.9, §3.10, §7 · overview
- **QA impact:** no unit tests for the login upload. `report_issue_submit_test.dart` still passes.
- **Decisions:**
  - Reuse the existing report-issue use case as it is, called from the bloc. A first version added new repository and use case methods; it was reverted as more change than needed.
  - The tag is its own field on the draft. A first version added it into `title` in the constructor, which lost the tag on `copyWith`, made an empty title pass `canSend` and added spaces; fixed before commit.
  - Login waits for the upload, as asked ("before success or fail"). The cost on slow networks is in tech §6 and Q8.
  - On success the upload runs after the user's data is saved, so it carries the new user's IDs.

## CL-6 · 2026-12-08 — v1.2 — Catch-up: report-issue upload, 10 MB cap, token masking

- **Change:** documented what the code does since v1.1 that this spec didn't record. The report issue send now uploads to `SaveErrorLog` with a masked copy of `PrintLogsFile.txt` (`LogPrivacyMasker`, run in an isolate) and clears both files after a successful send (R21–R23, R25, tech §7). `PrintLogStore` trims the archive to its newest half over 10 MB (R8) and has `clear()`, `snapshot()` and `archivePath()`. Since `382bfe96`, `LogSanitizer` and `LogPrivacyMasker` no longer hide tokens (R2, R22). The voice note is no longer part of the report cubit (R14). The More screen's debug section can save and share the files for the debug user (Q1).
- **Reason:** the spec said the report API was a stub and the file was unlimited, which was no longer true, and the new uploads build on the report-issue upload.
- **Affected area:** user-scenarios-rules R2, R8, R13, R14, R21–R23, R25 · tech §1, §2, §3.5, §3.7, §5, §7 · next tasks Q1–Q3, Q6
- **QA impact:** the test table now lists the 13 store tests, 4 submit tests and 11 masker tests. The 3 lifecycle tests fail since `229a3af8` (tech §5, next tasks #5).
- **Decisions:** none new. These changes were made in the app without a spec entry; Q3 (size cap) and Q6 (tokens in uploads) record what still needs a decision.

## CL-5 · 2026-10-29 — v1.1 — Obvious print on every app lifecycle change

- **Change:** new `AppLifecycleLogger`, started in `initApp`, prints `[LIFECYCLE] ══════ APP LIFECYCLE: <from> → <to> · <meaning> ══════` at start and on every change (R17–R20). The entries go through `printLog`, so they land in the console, Crashlytics and the print files with a transaction ID.
- **Reason:** the request was an obvious print on app lifecycle changes that can be searched and fetched. It shows when the user left, came back or closed the app between the other prints.
- **Affected area:** user-scenarios-rules R17–R20, S5, §3 (search command) · tech §1, §2, §3.8, §4, §5 · overview
- **QA impact:** new `test/core/app_lifecycle_logger_test.dart` (4 tests). No Maestro flows.
- **Decisions:**
  - It uses a separate observer class instead of adding to `RuntimeDiagnostics`, because that class writes to `ApiLogStore` and has a different job.
  - The tag `LIFECYCLE`, the `APP LIFECYCLE` text and the `═` bars are the search keys and the visual marker.
  - It doesn't flush the buffer when the app goes to the background (not asked). The next launch moves it (R12).
  - Not on web, because the web entry points don't call `initApp`.

## CL-4 · 2026-10-29 — v1.0 — Sequential transaction ID on every print

- **Change:** every saved entry now starts with `TX-<6-digit id>`, which goes up by 1 and continues after a restart (R4–R6). New `LogSequence`. `LogFile` gets `readTail(maxBytes)`.
- **Reason:** each line needs a stable order and a reference that survives restarts. The request was "add a transaction ID to each print in the file and make it sequential".
- **Affected area:** user-scenarios-rules R3–R6 · tech §3.1, §3.4, §3.5
- **QA impact:** updated the expected lines in all store tests. New tests: resume from buffer, resume from archive, `readTail`.
- **Decisions:**
  - The store gives out the IDs, not `AppLogger`, so the order matches the order entries are saved.
  - The ID is resumed from the files instead of a separate counter file, so there's no third file to keep in sync. Only the last 64 KB of the archive is read.
  - Padded to 6 digits so lines line up. Multi-line prints get one ID.

## CL-3 · 2026-10-29 — v1.0 — Move the buffer on report-issue send

- **Change:** `PrintLogStore.flush()` added. `ReportIssueCubit.submit()` awaits it before sending (R13, R14). `ReportIssueCubit` gets the store through its constructor and DI.
- **Reason:** when a user reports a problem, the big file must hold every print up to that moment, ready to attach to the report once the report API exists.
- **Affected area:** rules R13, R14 · tech §2, §3.7
- **QA impact:** new `test/core/report_issue_submit_test.dart` (2 tests), and a store test for `flush()`.
- **Decisions:** the flush runs after the voice note is stopped and the state is `submitting`, and before `_send`. Nothing moves if `canSubmit` is false.

## CL-2 · 2026-10-29 — v1.0 — How to read the files on a device

- **Change:** documented the file locations per flavor and how to read them with Android Studio Device Explorer and `adb exec-out run-as` (user-scenarios-rules §3).
- **Reason:** the first `adb` pull saved only `No such file or directory`, because the command ran before the first 100 prints. Pulling again worked (1,102 lines). Only debug builds can be read.
- **Affected area:** user-scenarios-rules §3
- **QA impact:** none.
- **Decisions:** none.

## CL-1 · 2026-10-29 — v1.0 — Buffer + unlimited print file

- **Change:** prints are saved to `Buffer.txt` (100 entries). When it's full, it's appended to `PrintLogsFile.txt` (unlimited) and cleared. If the append fails, the oldest 50% of the big file is deleted and the append is tried again. Prints are queued during the move so none are lost (R1, R2, R7–R12, R15, R16).
- **Reason:** the request was to keep the full app print history on the device in two files, with no print lost while moving, following OOP/SOLID. The code had no file logging before this: `app_log_manager.dart` only sent prints to the console and Crashlytics.
- **Affected area:** all files (new feature)
- **QA impact:** new `test/core/print_log_store_test.dart`.
- **Decisions:**
  - `LogFile` interface with `IoLogFile` (device) and `MemoryLogFile` (web/tests), using the same conditional-import pattern as `ApiLogStore`.
  - One `Future` queue instead of locks, for ordering and no loss.
  - The trim is done in place, so it works on a full disk.
  - The saved text is sanitized like Crashlytics.
  - Leftover buffer entries from the last session are moved on the first print.
  - If the retry fails, the buffer is kept rather than dropped.
