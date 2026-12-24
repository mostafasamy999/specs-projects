# 002 Print Logs: Changelog

## Latest status (2026-12-24)

| | |
|---|---|
| Spec version | **v1.3** |
| Latest entry | **CL-20**: when `SaveErrorLog` is called |
| App code | `testflight` @ `0b9ed818`. The code of CL-9 to CL-19 is committed there; its "Not committed yet" notes are from the day they were written |
| QA | Last recorded run 2026-12-08: 29 of 32 logging unit tests pass. Tests were not run for CL-20. No Maestro flows. Uploads not checked on a device. 3 known upload problems: next tasks #1–#3 |

Newest first, using the same entry template as 001.

---

## CL-20 · 2026-12-24 — v1.3 — When `SaveErrorLog` is called

- **Change:** documentation only, no app change. New table with every trigger of `SaveErrorLog`, when it is and is not called and what it sends (user-scenarios-rules §1.1). New R35 for `LogUploader` (API and app errors), which is off on `testflight` since app commit `5a70ec71`.
- **Reason:** the request was to document when the save error logs API is called.
- **Affected area:** user-scenarios-rules §1.1, R14, R21, R24, R34, R35, S6, S7, S10, S11 · tech §1, §2, §3.10, §3.12, §5, §6, §7 · overview · next tasks Q2, Q6–Q9
- **QA impact:** none. No tests were run.
- **Corrected to match the code:**
  - The login tag is `Auto_Uploaded_when_login_2_times`, not `Auto_Uploaded_when_login`.
  - The 3-day upload runs when the Home data finishes loading, not on the splash screen, and has no saved-user check.
  - A report needs only a title; the description is optional (app commit `0b9ed818`).
  - S6, S7 and the tech flow still described the old login upload on every login, with the login waiting for it.

## CL-19 · 2026-12-22 — The encrypted log file is sent as Base64 text

- **Change:** `_protect()` now returns the encrypted file as Base64 text, about 33% larger. The encryption (`TLE1`) is the same. The first 100 characters are printed before the upload. `tool/decrypt_log.dart` opens Base64 and older raw files. Not committed yet.
- **Reason:** `SaveErrorLog` rejected the CL-18 file: "File content does not match the .txt extension. The file may be corrupted or renamed."
- **Affected area:** user-scenarios-rules R21, tech §7
- **QA impact:** `test/core/report_issue_log_file_test.dart` checks that the file is text. Not checked against the backend yet.

## CL-18 · 2026-12-22 — The encrypted log file is sent as `.txt`

- **Change:** the uploaded file is now named `PrintLogsFile-encrypted.txt` instead of `PrintLogsFile.txt.gz.enc`. Only the name changed: the content is still gzipped and encrypted (`TLE1`), so it is not readable as text. Dio now sends the part as `text/plain`. `tool/decrypt_log.dart` accepts both names. Not committed yet.
- **Reason:** the request was to send the encrypted log as a `.txt` file.
- **Affected area:** user-scenarios-rules R21, tech §6, §7
- **QA impact:** name checked in `test/core/report_issue_log_file_test.dart`. Not checked on a device or against the backend. This replaces the `.enc` request in CL-17: the backend must accept `.txt` and store its bytes unchanged.

## CL-17 · 2026-12-22 — The uploaded log file is encrypted

- **Change:** new `core/utils/logging/print_logs/log_file_encryptor.dart` (`LogFileEncryptor`), used after gzip for every upload. The file is now `PrintLogsFile.txt.gz.enc`. New `tool/decrypt_log.dart` opens it with the private key. New package `pointycastle`. If encryption fails, the upload goes out without the log file. Reading and decoding the log now also run in the isolate. Not committed yet.
- **Reason:** the request was that nobody can open an uploaded log without the secret key.
- **Affected area:** user-scenarios-rules R21, R23, tech §7
- **QA impact:** unit tests in `test/core/report_issue_log_file_test.dart`. Not checked on a device or against the backend. **The backend must accept `.enc` files.** The title, description, picked attachments and the log on the phone are not encrypted.

## CL-16 · 2026-12-22 — The uploaded log file is gzipped

- **Change:** `_maskedPrintLogs()` compresses the masked text with `gzip` in the same isolate and uploads it as `PrintLogsFile.txt.gz`. This applies to every upload (report issue, login, error dialog, 3 days). Picked attachments and the file on the phone are not changed. Not committed yet.
- **Reason:** smaller uploads, and less data to encrypt if encryption is added later.
- **Affected area:** user-scenarios-rules R21, tech §7
- **QA impact:** unit test in `test/core/report_issue_log_file_test.dart`. Not checked on a device or against the backend. **The backend must accept `.gz` files**, and support must unzip them before reading.

## CL-15 · 2026-12-22 — The "sign in before biometric" message counts as an error dialog

- **Change:** `errorDialogKeys` has two new phrases, `before using biometric` and `قبل استخدام البصمة`, so the login screen's "Please sign in at least once…" message counts for the every-2nd-dialog upload (CL-14). Not committed yet.
- **Reason:** the request was to upload the logs for this message with the 2-times error dialog rule.
- **Affected area:** user-scenarios-rules R31
- **QA impact:** unit test for both languages in `test/core/periodic_log_upload_service_test.dart`. Not checked on a device.

## CL-14 · 2026-12-22 — Error dialogs upload the logs every 2nd time

- **Change:** `PeriodicLogUploadService.errorDialog` now uses `CallCountUploadPolicy(2)` with its own saved counter, `errorDialogLogUploadCalls`. `AlwaysUploadPolicy` from CL-13 is removed. The tag is now `Auto_Uploaded_when_error_dialog_2_times`; titles and descriptions are the same. Not committed yet.
- **Reason:** the request was to use the 2-times policy for error dialogs, as for login.
- **Affected area:** user-scenarios-rules R24, R30, R33, S8
- **QA impact:** unit test updated in `test/core/periodic_log_upload_service_test.dart`. Not checked on a device.

## CL-13 · 2026-12-22 — Error dialogs upload through the shared service

- **Change:** `uploadLogsForErrorDialog()` now calls `PeriodicLogUploadService.errorDialog`, which uses the new `AlwaysUploadPolicy` (upload on every call). Its own flush, send and "already running" code is removed. The keywords, tag, titles and descriptions are the same. Not committed yet.
- **Reason:** the request was to use the shared upload service for error dialogs.
- **Affected area:** none of the user rules change (R30–R33).
- **QA impact:** new unit test in `test/core/periodic_log_upload_service_test.dart`. Not checked on a device.

## CL-12 · 2026-12-22 — One login upload call, results printed

- **Change:** the 8 `_uploadLoginLogs()` calls in `LoginBloc` are now `printLog` lines tagged `LOGIN_RESULT`. The upload is called once when a password or biometric login attempt ends (`finally`). The title no longer says success or fail. The empty-field check moved into `_onLoginApiEvent`, so those taps are still not counted. An unexpected password login error is now counted too. Not committed yet.
- **Reason:** the request was to use `printLog` instead of calling the upload in 8 places.
- **Affected area:** user-scenarios-rules R26, R28, R29 (R29 also corrected: the app already did not wait for the upload)
- **QA impact:** no unit test for the bloc's upload calls. Not checked on a device.

## CL-11 · 2026-12-22 — Login uploads the logs every 2nd time

- **Change:** `LoginBloc._uploadLoginLogs()` now calls `PeriodicLogUploadService.login`, which uses `CallCountUploadPolicy(2)`. The tag, titles and descriptions are the same. `uploadIfDue()` takes an optional `title` and `description`, and the service has `requiresUser` (false for login, so failed first logins count). Not committed yet.
- **Reason:** the request was to upload at login on every 2nd call instead of every login.
- **Affected area:** user-scenarios-rules R26, R27
- **QA impact:** unit test for the login rule in `test/core/periodic_log_upload_service_test.dart`. Not checked on a device.

## CL-10 · 2026-12-22 — The rule for when to upload is configurable

- **Change:** new `core/utils/logging/upload_policy.dart` with `UploadPolicy`, `IntervalUploadPolicy` (time since the last upload) and `CallCountUploadPolicy` (every N calls). `PeriodicLogUploadService` now takes a `tag` and a `policy`. `PeriodicLogUploadService.instance` keeps the 3-day rule, tag and saved date (R34). The upload description is now `Automatic log upload`; it no longer has the last upload date. Not committed yet.
- **Reason:** the request was to let each caller choose when to upload, e.g. every 5 calls or every 3 days.
- **Affected area:** none of the user rules change. No caller uses the call-count rule yet.
- **QA impact:** 14 unit tests pass in `test/core/periodic_log_upload_service_test.dart`. Not checked on a device.
- **Note:** the app calls the service from `HomeBloc` after the home data loads, not from the splash screen as CL-9 and R34 say.

## CL-9 · 2026-12-21 — Upload the logs every 3 days

- **Change:** new `core/utils/logging/periodic_log_upload_service.dart`, called by the splash screen after its API calls. Tag `Auto_Uploaded_every_3_days` (R24, R34). Not committed yet.
- **Reason:** the request was to upload the log file at most once every 3 days, without slowing the app start and without awaiting it.
- **Affected area:** user-scenarios-rules R24, R34
- **QA impact:** unit tests in `test/core/periodic_log_upload_service_test.dart`. Not checked on a device.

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
