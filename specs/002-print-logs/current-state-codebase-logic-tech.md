# 002 Print Logs — Current state: codebase, logic, tech (LOW-LEVEL)

> **Doc v1.3 · 2026-12-24 · synced to changelog CL-20**
> Upload triggers (§2, §3.10, §3.12, §7) read from `~/StudioProjects/talentlink`, branch `testflight` @ `0b9ed818`. Test results (§5) are from `1f90b19f`.
> Audience: an AI or dev changing this feature cold. Rules (R1–R35): [user-scenarios-rules.md](user-scenarios-rules.md).

All paths are relative to `lib/src/` unless they start with `test/`.

## 1. File map

| Piece | Path | Status |
|---|---|---|
| Entry point (unchanged API) | `core/utils/logging/app_log_manager.dart`: `printLog()`, `printLogAndSendToCrashlytics()` | unchanged |
| Logger | `core/utils/logging/app_logger.dart`: `AppLogger` | changed |
| File contract | `core/utils/logging/print_logs/log_file.dart`: `LogFile` | new |
| Device files | `core/utils/logging/print_logs/log_file_io.dart`: `IoLogFile`, `createLogFile()` | new |
| Web / tests | `core/utils/logging/print_logs/log_file_stub.dart`: `MemoryLogFile`, `createLogFile()` | new |
| Transaction IDs | `core/utils/logging/print_logs/log_sequence.dart`: `LogSequence` | new |
| Buffer + archive logic | `core/utils/logging/print_logs/print_log_store.dart`: `PrintLogStore` | new |
| Lifecycle prints | `core/utils/logging/app_lifecycle_logger.dart`: `AppLifecycleLogger` | new |
| App start | `lib/init_app.dart`: `AppLifecycleLogger.instance.start()` right after `installErrorHandlers()` | changed |
| Report issue submit | `presentation/blocs/report_issue/report_issue_cubit.dart`: `submit()` (flush, send, clear on success) | changed |
| Report draft + tag | `domain/entities/report_issue/report_issue_draft.dart`: `ReportIssueDraft` (`tag`, `taggedTitle`) | changed |
| Report default tag | `presentation/blocs/report_issue/report_issue_state.dart`: default draft `tag: 'Manual_Uploaded_when_reporting_issue'` | changed |
| Upload (shared by triggers 1–4) | `domain/usecase/report_issue/send_report_issue_use_case.dart` → `data/repositories/report_issue/report_issue_repository_implementation.dart`: `sendReport()`, `_maskedPrintLogs()` | changed |
| API | `data/sources/remote/talent_link_hr/report_issue/report_issue_api_service.dart`: `saveErrorLog` (`APIKeys.saveErrorLog`) | existing |
| Masking the upload | `core/utils/logging/print_logs/log_privacy_masker.dart`: `LogPrivacyMasker` | existing |
| Login upload | `presentation/blocs/login/login_bloc.dart`: `_uploadLoginLogs()`, called in 2 `finally` blocks | changed |
| Shared automatic upload | `core/utils/logging/periodic_log_upload_service.dart`: `PeriodicLogUploadService` (`instance`, `login`, `errorDialog`) | new |
| When to upload | `core/utils/logging/upload_policy.dart`: `IntervalUploadPolicy`, `CallCountUploadPolicy` | new |
| 3-day upload call | `presentation/blocs/home/home_bloc.dart`: end of `_onGetHomeDataEvent` | changed |
| API and app error upload (off) | `core/utils/network/api_logs/log_uploader.dart`: `LogUploader`; start commented out in `lib/init_app.dart` | existing |
| Error-dialog upload | `core/utils/logging/error_dialog_log_upload.dart`: `errorDialogKeys`, `matchErrorDialogKey()`, `uploadLogsForErrorDialog()` | new |
| Dialog hooks | `core/utils/show_massage_dialog_widget.dart`, `core/utils/show_action_dialog_v2_widget.dart`, `presentation/widgets/result_dialog/result_dialog_widget.dart` (failure only) | changed |
| DI | `di/bloc_injector.dart`: `ReportIssueCubit(injector(), PrintLogStore.instance)` · `di/use_case_injector.dart`: `SendReportIssueUseCase` (factory) | changed |
| Tests: store | `test/core/print_log_store_test.dart` (9 tests) | new |
| Tests: submit | `test/core/report_issue_submit_test.dart` (4 tests) | new |
| Tests: masker | `test/core/log_privacy_masker_test.dart` (11 tests) | existing |
| Tests: lifecycle | `test/core/app_lifecycle_logger_test.dart` (4 tests) | new |

Before this feature, `app_log_manager.dart` and `AppLogger` didn't save prints anywhere. They went only to the console and Crashlytics. There was no "keep the last 100 prints" logic in the code.

## 2. Flow

```
printLog(msg, tag)                       app_log_manager.dart
 └─ AppLogger.log
     ├─ print(msg)                        console, raw
     ├─ _format → LogSanitizer.redact     "[tag] msg"
     ├─ Crashlytics.log(text)
     └─ PrintLogStore.write("<ISO time> [tag] msg")     not awaited
          └─ _queue (one step at a time)
              ├─ _recover()   once per session: LogSequence.resumeAfter(buffer, or archive tail 64 KB), then _flush()
              ├─ buffer.append("TX-000123 <entry>\n")
              └─ ++count >= 100 → _flush()
                   ├─ pending = buffer.read()
                   ├─ archive.append(pending)
                   │    fails → archive.dropOldestHalf(), archive.append(pending)
                   │    fails again → keep buffer, return
                   ├─ buffer.clear()
                   └─ archive over 10 MB → archive.dropOldestHalf()

AppLifecycleLogger                       started in initApp
 ├─ start(): printLog("══════ APP LIFECYCLE: start → <state> · <meaning> ══════", tag: LIFECYCLE)
 └─ didChangeAppLifecycleState(s): same state → nothing; else printLog("… <last> → <s> …")
      └─ goes through AppLogger.log like any print → console, Crashlytics, PrintLogStore

ReportIssueCubit.submit()                (send button)
 ├─ canSubmit? no → return               (R14)
 ├─ emit submitting
 ├─ await PrintLogStore.flush()           queued after earlier prints: _recover(), _flush()
 ├─ _send(draft)                          → upload, see §7
 └─ sent → PrintLogStore.clear(), emit sent · failed → keep files, emit failure

LoginBloc._uploadLoginLogs(method)       not awaited, once per attempt (R26–R29)
 └─ PeriodicLogUploadService.login.uploadIfDue(title: "Login <method>")

HomeBloc._onGetHomeDataEvent (end)       not awaited (R34)
 └─ PeriodicLogUploadService.instance.uploadIfDue()

PeriodicLogUploadService.uploadIfDue()   shared by login, error dialog and 3 days
 ├─ already uploading → return           not counted
 ├─ policy.shouldUpload()? no → return   2nd call, or 3 days
 ├─ PrintLogStore.flush() → SendReportIssueUseCase → SaveErrorLog
 ├─ sent → policy.onUploaded()           counter back to 0, or date saved
 └─ any error → printLog, ignored        never clears the files

showMassageDialogWidget / showActionDialogV2Widget / ResultDialogWidget.show(failure)
 └─ uploadLogsForErrorDialog(source, screen, text, always)    not awaited (R30–R33)
     ├─ key = always ? "failure result" : matchErrorDialogKey(text); null → return
     └─ unawaited: PeriodicLogUploadService.errorDialog.uploadIfDue(…) → flush → SendReportIssueUseCase(tag: Auto_Uploaded_when_error_dialog_2_times)
                   → printLog result · skipped while its own upload is running
```

## 3. Classes

### 3.1 `LogFile` (interface)
`append(text)`, `read()` (empty string if missing), `readTail(maxBytes)`, `clear()`, `dropOldestHalf()`. `PrintLogStore` only knows this interface.

### 3.2 `IoLogFile`
- Location: `getApplicationDocumentsDirectory()/print_logs/<name>`. The directory function can be injected (`root:`) for tests.
- The `File` is resolved lazily and cached **only on success**, so a print made before the Flutter binding is ready doesn't disable file logging for the whole session.
- `append`: `writeAsString(mode: append, flush: true)`.
- `read`: bytes → `utf8.decode(allowMalformed: true)`, so a line cut by a crash doesn't block the move.
- `readTail`: `RandomAccessFile`, reads only the last `maxBytes`.
- `dropOldestHalf`: done **in place**. It finds the first line start after the middle, copies the rest to the beginning in 64 KB chunks, then truncates. It needs no temporary copy, so it still works on a full disk. It cuts at lines, not entries, so the first kept entry of a multi-line print may be partial.

### 3.3 `MemoryLogFile`
A `StringBuffer` version of the same contract. Used on web through the conditional import, and in tests.

### 3.4 `LogSequence`
- `next()` → `TX-` + `++last` padded to 6 digits.
- `resumeAfter(text)`: last match of `^TX-(\d+) ` (multi-line), so continuation lines of a multi-line print are skipped.

### 3.5 `PrintLogStore`
- Constructor: `buffer`, `archive`, optional `sequence`, `capacity = 100`, `maxArchiveBytes = 10 MB`. After a successful move, `_trimArchive()` drops the oldest half when the archive is over `maxArchiveBytes` (R8).
- Other operations, all queued: `flush()` (move now, R13), `clear()` (empty both files, used after a successful report send), `snapshot()` (read both files without moving, used by the debug save), `archivePath()` (path of `PrintLogsFile.txt` once queued prints are saved, used by the upload). `PrintLogStore.instance` uses `createLogFile('Buffer.txt')` and `createLogFile('PrintLogsFile.txt')`.
- Platform: `import 'log_file_stub.dart' if (dart.library.io) 'log_file_io.dart' as storage;`, the same pattern as `ApiLogStore`.
- `_queue`: a `Future` chain. `write()` and `flush()` add to it and return the step's future. That is how R11 (no loss, no reordering) works without locks.
- `_count` counts entries written this session, not lines, so multi-line prints count once. It is reset at every `_flush()`, even a failed one (R10: the kept buffer goes with the next 100).
- Every step catches all errors (R15). `_recover()` catches ID-resume errors separately, so a read failure only restarts numbering and doesn't block the move.

### 3.6 `AppLogger`
`AppLogger._(this._printLogs)`, `instance = AppLogger._(PrintLogStore.instance)`. `log()` adds `_printLogs.write('${DateTime.now().toIso8601String()} $log')` after `Crashlytics.log`. The write isn't awaited, so `log()` stays synchronous.

### 3.7 `ReportIssueCubit.submit()`
`ReportIssueCubit(SendReportIssueUseCase, PrintLogStore)`. After `emit(submitting)`, it runs `await _printLogs.flush(); if (isClosed) return;`, then sends. If the result is `DataSuccess` it awaits `_printLogs.clear()` (both files). It emits `sent` or `failure`. The screen shows a `ResultDialogWidget` for both; the failure one also triggers §3.11.

### 3.8 `AppLifecycleLogger`
- `with WidgetsBindingObserver`, with `start()` / `stop()`, like `RuntimeDiagnostics` and `LogUploader`. `instance` is the app's single instance. `start()` runs once, and calling it again does nothing.
- The print function is injected (`log:`, default `printLog`), so it doesn't depend on `AppLogger` directly and tests capture the text.
- It keeps `_last` (initially `WidgetsBinding.instance.lifecycleState`, which may be `null` → `unknown`). It skips a state that equals `_last`.
- `describe(from, to)` is static and builds the R18 text. The meanings come from an exhaustive `switch` on `AppLifecycleState?`, so a new Flutter state fails to compile instead of printing nothing.
- It doesn't flush the buffer on `paused` / `detached`. Leftover buffer entries are moved on the next launch (R12).
- The injected `log:` function described in v1.1 no longer exists: `start()` and `didChangeAppLifecycleState` call `printLog` directly. That is why the 3 lifecycle tests now fail (§5).

### 3.9 `ReportIssueDraft` and the tag
- Fields: `tag`, `title`, `description`, `attachments`; `copyWith` keeps all four.
- `canSend` checks only the user's `title` and `description`, never the tag.
- `taggedTitle` = `'[$tag] ${title.trim()}'.trim()`. The repository sends `taggedTitle` as `title` (R24). Pass the tag **without** brackets.

### 3.10 `LoginBloc._uploadLoginLogs`
- In `login_bloc.dart`. `method` is `'password'` or `'biometric'`.
- Called once per attempt, not awaited, in the `finally` of `_onLoginApiEvent` and `_onBiometricLoginVerifiedEvent`. On success this is after `_saveData` and `_loadEssPermissionThenFinishLogin`.
- Empty or invalid fields, and a second tap while a login is running, return before the `try`, so they are not counted.
- The result is printed as `[LOGIN_RESULT] …` before the upload starts, so it is in the file.

### 3.11 `uploadLogsForErrorDialog`
- In `core/utils/logging/error_dialog_log_upload.dart`. Top-level function, not a class, so the three dialog helpers can call it in one line.
- `matchErrorDialogKey(text)`: lower-cases, removes Arabic diacritics `U+064B–U+0652`, returns the first key that `text` **contains** (plain substring, see known problem in §6).
- Uploads with `PeriodicLogUploadService.errorDialog` (`CallCountUploadPolicy(2)`, counter `errorDialogLogUploadCalls`), which skips a call while its own upload is running. That only guards error-dialog uploads, not login or report-issue ones.
- Called after each helper's own `printLog('… shown on $screen …', tag: 'Dialog')`, so the dialog's own print is in the uploaded file. `showMassageDialogWidget` calls it after its skip checks (R33).

### 3.12 `PeriodicLogUploadService` and `UploadPolicy`
| Instance | Policy | Saved key (`SharedPreferenceKeys`) | Tag |
|---|---|---|---|
| `login` | `CallCountUploadPolicy(2)` | `loginLogUploadCalls` | `Auto_Uploaded_when_login_2_times` |
| `errorDialog` | `CallCountUploadPolicy(2)` | `errorDialogLogUploadCalls` | `Auto_Uploaded_when_error_dialog_2_times` |
| `instance` | `IntervalUploadPolicy(3 days)` | `lastPeriodicLogUpload` | `Auto_Uploaded_every_3_days` |

- `CallCountUploadPolicy` adds 1 on every call and uploads when the count is 2 **or more**, so after a failed upload every next call tries again until one succeeds.
- `_isUploading` is per instance: two different triggers can still upload at the same time (§6).
- There is no saved-user check. The `requiresUser` in the doc comment of `uploadIfDue` no longer exists as a parameter.

## 4. Design (OOP / SOLID)

| Principle | Where |
|---|---|
| Single responsibility | `LogFile` = storage. `LogSequence` = numbering. `PrintLogStore` = buffer/archive policy. `AppLogger` = formatting and fan-out. `AppLifecycleLogger` = turning lifecycle events into prints. |
| Open/closed | New storage (encrypted, remote) = a new `LogFile`, with no change to the store. |
| Liskov | `IoLogFile` and `MemoryLogFile` are used the same way, and the tests swap one for the other. |
| Interface segregation | `LogFile` has only the 5 operations the store needs. |
| Dependency inversion | The store gets its files and sequence through the constructor, `AppLogger` gets the store, `ReportIssueCubit` gets it through DI, and `AppLifecycleLogger` gets its print function. |

## 5. Tests

| Test | Rule |
|---|---|
| buffer moves to archive every time it is full | R4, R7 |
| archive failure drops oldest half then appends | R9 |
| buffer is kept when archive keeps failing | R10 |
| prints left from previous session are archived first | R12 |
| flush moves a partial buffer and keeps later prints | R11, R13 |
| ids continue after restart from the buffer (with a multi-line entry) | R5, R6 |
| ids continue after restart from the archive | R5 |
| io file reads only the tail it is asked for | `readTail` |
| io file drops oldest half in place keeping whole lines (10,000 lines, real file) | R9 |
| flush drops oldest half only when archive exceeds the limit | R8 |
| archive limit defaults to 10 MB | R8 |
| snapshot reads both files and leaves the buffer as it is | debug save |
| a failed snapshot does not stop later prints | R15 |
| submit moves the buffer into the print file before sending | R13 |
| submit clears both log files once the report is sent | R25 |
| submit keeps the logs when sending fails | R25 |
| submit does not touch the logs when the form is incomplete | R14 |
| `log_privacy_masker_test.dart` (11 tests) | R22 |
| start prints the first state | R17–R19 |
| every change prints from → to with its meaning, in order | R17, R18, R20 |
| detached and an unknown first state are described | R19, R20 |
| start twice prints once, and stop ends the prints | R19 |

Run:

```bash
flutter test test/core/print_log_store_test.dart test/core/report_issue_submit_test.dart test/core/app_lifecycle_logger_test.dart test/core/log_privacy_masker_test.dart
```

Last run 2026-12-08 on `1f90b19f`: **29 passed, 3 failed**. The 3 failures are the lifecycle tests (`start prints the first state`, `every change prints from → to with its meaning, in order`, `start twice prints once, and stop ends the prints`): app commit `229a3af8` removed the `log:` capture from the test, so `printed` stays empty. The logger itself still prints.

`test/core/periodic_log_upload_service_test.dart` covers the 3-day, login and error-dialog rules, and `test/core/report_issue_log_file_test.dart` the uploaded file (not run for this update). No unit test covers the calls from `LoginBloc` and `HomeBloc`. The keyword matching was checked once with a scratch script on 16 real messages (all matched as in R31 / S9). `flutter analyze` on the changed files shows only issues that were there before.

## 6. Known limits

- If writing to `Buffer.txt` itself fails, that one entry is lost (there is no memory fallback).
- `dropOldestHalf` can leave the first kept multi-line entry partly cut (R9 cuts at a line, not an entry).
- If the archive's last 64 KB contains no ID (one huge print), numbering restarts at 1.
- `TX-` at the start of a line inside a multi-line message could be read as an ID on resume. This is unlikely.
- **Uploads share one temporary file.** Every upload writes its copy to `print_logs/upload/PrintLogsFile-encrypted.txt` and deletes it when done. Two uploads at once (a background error-dialog upload and a login or report-issue send) can overwrite or delete each other's copy, so one sends a mixed file or fails. Next tasks #1.
- **Some failures upload twice.** A login failure uploads from the bloc and again from the error dialog when its message has a keyword; a failed report-issue send uploads again from its failure result dialog. Next tasks #2.
- **Plain substring keywords.** `format` matches "Information" and `server` matches "Online Mode - Sending to server". Next tasks #3.
- **API and app error rows are saved but never sent** while `LogUploader` is off (R35), so `api.jsonl` is not emptied by uploads.

## 7. `SaveErrorLog` (the upload)

When it is called: [user-scenarios-rules.md](user-scenarios-rules.md) §1.1. The table below is for triggers 1–4, through `SendReportIssueUseCase` → `ReportIssueRepositoryImplementation.sendReport(draft)` → `ReportIssueApiService.saveErrorLog`.

| | |
|---|---|
| Endpoint | `POST <company base URL>/Mobile/Auth/SaveErrorLog` (`APIKeys.saveErrorLog`), through the main `Dio` from `injector` |
| Auth | None. `AuthInterceptor` lists `saveErrorLog` as unauthenticated, so no token is sent and it never answers 401 or triggers the session-expired flow. |
| Body | `multipart/form-data` |
| `requestbody` part | JSON of `TalentLinkHrRequest`: `userId`, `subscriberId`, `companyId`, `langId`, `deviceTypeCode`, `deviceToken`, `deviceSerial`, `appVersion`, `oSVersion`, all read from saved preferences, and `data`: a list with one entry |
| `data[0]` | `message`: JSON text `{"kind": "reportIssue", "title": <taggedTitle>, "description": <description>, "attachments": [<picked file names>]}` · `time`: UTC ISO-8601 now · `latitude`: `""` · `longitude`: `""`. Triggers 1–4 all use `kind: "reportIssue"`; only the title tag tells them apart ([Q7](next-tasks-open-questions.md)). |
| `Files` parts | One per picked attachment that still exists, then the masked, gzipped, encrypted copy named `PrintLogsFile-encrypted.txt` (missing if there are no logs or the copy failed, R23) |
| Success | `success == true` and `statusCode == 200` in the response → `DataSuccess`; anything else → `DataFailed(responseMessage)`. Dio and file errors → `DataFailed`. |
| Masked copy | `_maskedPrintLogs()`: waits for queued prints (`archivePath()`), reads `PrintLogsFile.txt` and runs `LogPrivacyMasker.apply`, `gzip.encode`, `LogFileEncryptor.encrypt` and `base64.encode`, all in `Isolate.run`, writes `print_logs/upload/PrintLogsFile-encrypted.txt`, which is deleted in `finally` |
| Encrypted file | `TLE1` (4 bytes) · length of the encrypted keys (2 bytes, big endian) · AES key (32 bytes) + HMAC key (32 bytes), encrypted together with RSA-3072 OAEP, SHA-256 for hash and MGF1 (384 bytes) · IV (16 bytes) · AES-256-CBC data, PKCS7 padding · HMAC-SHA256 of everything before it (32 bytes), checked before decrypting. The data is the gzipped log. All of it is sent as one line of Base64 text (starts with `VExFM`), because the server rejects a `.txt` file with raw bytes. Open it with `tool/decrypt_log.dart` and the private key, which is never in the app or the repo. |
| `LogUploader` (trigger 5, off) | Same endpoint, but its own `Dio` (30 s timeouts) and only the `requestbody` part, no `Files`. `data` has one entry per error row, up to 200 rows or 1 MB, masked with `ApiLogMasker`. Success also needs `result.status == true` and `result.count` not lower than the rows sent. Settings: `LogUploadConfig`. |
| Size limit | Unknown. The file can be up to about 10 MB before gzip ([Q2](next-tasks-open-questions.md)). |
