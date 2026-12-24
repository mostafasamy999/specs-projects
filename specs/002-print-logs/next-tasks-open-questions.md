# 002 Print Logs — Next tasks and open questions (HIGH-LEVEL)

> **Doc v1.3 · 2026-12-24 · synced to changelog CL-20**

## 1. Next tasks

1. **Give each upload its own temporary file.** All uploads write the masked copy to `print_logs/upload/PrintLogsFile.txt`, so two at once can break each other (tech §6). Fix: write to `print_logs/upload/<time>/PrintLogsFile.txt` and delete that folder at the end. The backend still receives `PrintLogsFile.txt`.
2. **Stop the double uploads.** A login failure uploads from `LoginBloc` and again from its error dialog; a failed report-issue send uploads again from its failure result dialog (S6, S10). Suggested fix: skip `uploadLogsForErrorDialog` on the login and report-issue routes, since those flows upload on their own.
3. **Match English keywords at the start of a word.** `format` matches "Information" and `server` matches "Sending to server". Suggested fix: `\bformat`, `\bfail` and so on for English keys only (`\b` doesn't work on Arabic letters). The Arabic keys were checked against all app texts and only matched real errors.
4. **Unit tests for the new uploads.** `matchErrorDialogKey` (both languages, diacritics, no-match cases), the one-at-a-time guard, and that the login and dialog uploads never call `PrintLogStore.clear()`.
5. **Fix the 3 lifecycle tests.** Capture prints again in `test/core/app_lifecycle_logger_test.dart` (app commit `229a3af8` removed the capture), or give `AppLifecycleLogger` back an injectable print function.
6. **Check on a device.** Log in with a wrong password, then a right one, with password and with biometrics; open an error dialog in Arabic and in English; send a report. Confirm with the backend that each upload arrives with the right tag, title, description and a masked `PrintLogsFile.txt`, and that the app doesn't lag.
7. **Check transaction IDs and lifecycle entries on a device** (from v1.1). Pull `PrintLogsFile.txt` and `Buffer.txt` ([user-scenarios-rules.md](user-scenarios-rules.md) §3) and check the IDs have no gaps across a restart and `grep "[LIFECYCLE]"` shows the S5 sequence.
8. **Decide on SnackBars and toasts** ([user-scenarios-rules.md](user-scenarios-rules.md) §4). The toast in `network_exceptions_interceptor.dart` shows network errors and may be worth hooking.

## 2. Open questions

| # | Question | To | Why it matters | Status |
|---|---|---|---|---|
| Q1 | Should testers and users see or share the print file from inside the app? Who may see it? | Product | Release users can't reach the file. | Partly done in code: the More screen's debug section saves and shares the files for the debug user only (`ShowDebugData`). Release users: open. |
| Q2 | What is `SaveErrorLog`'s size limit for a `Files` part? | Backend | The file can be about 10 MB, and every 2nd login uploads it. | Open. The API accepts the file (in use since the report-issue upload). |
| Q3 | Should `PrintLogsFile.txt` have a size cap? | Product | Storage on long-running installs. | Done in code: trimmed to the newest half over 10 MB (R8). The 10 MB value is not confirmed by Product. |
| Q4 | Should the files be cleared on logout, or when another user signs in on the same device? | Product / security | The next user's uploads contain the previous user's prints. | Open |
| Q5 | Should the buffer be moved into `PrintLogsFile.txt` when the app goes to the background? | Product | The newest prints would be in the big file sooner if the app is killed. | Open |
| Q6 | Is it acceptable that uploads contain tokens and JWTs in full? Since app commit `382bfe96`, `LogSanitizer` and `LogPrivacyMasker` keep them, and the login upload is sent on every 2nd login. | Security / backend | Anyone who can read the uploaded logs could reuse a token until it expires. | Open |
| Q7 | Does the backend need a separate `kind` for automatic uploads? All four send `kind: "reportIssue"`; only the `[tag]` in the title tells them apart. | Backend | Filtering and dashboards. | Open |
| Q8 | Is a full upload on every 2nd login acceptable for user data and server storage, or should it be limited more (failures only, once a day, last part of the file)? | Product / backend | Up to about 10 MB before gzip per upload. | Partly answered: every 2nd login instead of every login (CL-11), and login no longer waits. |
| Q9 | Should `LogUploader` (API and app errors, R35) stay off? It is off on `testflight` but still **on** in `feature/shift-break-violation` (`lib/init_app.dart:42`), so a merge can turn it on or off by accident. | Mostafa / backend | When on, `SaveErrorLog` can be called every 3 seconds while there are errors. When off, errors with no dialog never reach the backend on their own. | Open |
