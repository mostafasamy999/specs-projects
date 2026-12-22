# 002 Print Logs — User scenarios and rules

> **Doc v1.2 · 2026-12-08 · spec v1.2 · synced to changelog CL-8**
> What the feature must do. How the code does it: [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md).

## 1. Rules

| # | Rule | Why |
|---|---|---|
| R1 | Every `printLog` / `AppLogger.log` call is saved as one entry, including errors from `printLogAndSendToCrashlytics`. | One place with the full app history. |
| R2 | The saved text is the same as what Crashlytics gets: `[tag] message` after `LogSanitizer.redact`, which hides `password`, `old_password`, `new_password`, `cookie`, `set-cookie`, `api_key`, `apikey`, `secret` and `otp` values. **Tokens (`Bearer …`, `token`, `authorization`) are kept in full** since app commit `382bfe96`, so a request can be debugged or replayed ([Q6](next-tasks-open-questions.md)). | Passwords and OTPs must never be written to disk. |
| R3 | Entry format: `TX-<id> <ISO-8601 local time> [tag] message`, ending with a new line. Example: `TX-000042 2026-10-29T14:54:48.054500 [DIO] ╟ strict-transport-security: [max-age=31536000; includeSubDomains]` | Readable, sortable, and easy to reference. |
| R4 | The transaction ID goes up by 1 for each entry, in the order entries are saved. It is padded to 6 digits and keeps growing past `TX-999999`. | Shows the exact order and gives each line a reference. |
| R5 | The ID continues after an app restart. It picks up from the last ID in `Buffer.txt`, or, if the buffer is empty, from the end of `PrintLogsFile.txt`. Lines saved before the IDs existed have none, so numbering starts at `TX-000001` once. | The numbering must not restart every launch. |
| R6 | A print with several lines (like a stack trace) is one entry, and only its first line has the ID. | It is a single print. |
| R7 | New entries go to `Buffer.txt`. When it holds **100** entries, all of it is appended to `PrintLogsFile.txt`, then `Buffer.txt` is cleared and starts again. | Writing to the small file is cheap. The big file keeps everything. |
| R8 | When a move takes `PrintLogsFile.txt` over **10 MB**, its oldest half is deleted (cut at a line start). | Keep a long history without filling the phone. |
| R9 | If appending to `PrintLogsFile.txt` fails (for example a full disk), delete its **oldest 50%** (cut at a line start), then try once more. | Make room without losing the new prints. |
| R10 | If that second try also fails, `Buffer.txt` is kept as it is. It is moved together with the next batch. | No print is lost. |
| R11 | Prints made while the buffer is being moved or the big file is being trimmed wait their turn, then are saved in order. | "No print missing", even during the move. |
| R12 | On the first print of a session, prints left in `Buffer.txt` by the previous session are moved first. | They aren't counted, so the buffer would otherwise go over 100. |
| R13 | Before every upload (R21–R33), `Buffer.txt` is moved into `PrintLogsFile.txt`, even with fewer than 100 entries. | The uploaded file is complete up to that moment. |
| R14 | On the report issue screen, nothing moves and nothing is sent when the report can't be sent (title or description empty, or it's already sending). | Same condition as the send button. |
| R15 | A failure in file logging never crashes the app and never creates a log about itself. | Avoid a crash or an endless loop of logs. |
| R16 | Web has no file system: the same rules apply to memory and are lost when the tab closes. | Same behavior where possible. |
| R17 | Every app lifecycle change (`resumed`, `inactive`, `hidden`, `paused`, `detached`) prints one entry with the tag **`[LIFECYCLE]`**, saved like any other print (R1–R16). | Shows when the user left, came back or closed the app, between the other prints. |
| R18 | Format: `══════ APP LIFECYCLE: <from> → <to> · <meaning> ══════`. The `═` bars make it stand out when scrolling, and `[LIFECYCLE]` / `APP LIFECYCLE` are the search keys. | Must be obvious and easy to search and fetch. |
| R19 | When the app starts (`initApp`), one entry prints the first state, with `start` as `<from>`, for example `start → resumed`. If the platform hasn't reported a state yet, it prints `start → unknown · not reported yet`, and the next change starts `from unknown`. | Every session's lifecycle history starts with a known state. |
| R20 | Meanings: `resumed` → `in the foreground` · `inactive` → `visible but not focused` (call, app switcher, system dialog) · `hidden` → `not visible` · `paused` → `in the background` · `detached` → `engine detached, app closing`. The same state twice in a row prints nothing. | Readers don't need to know Flutter's state names. |

### 1.1 Uploading the logs

| # | Rule | Why |
|---|---|---|
| R21 | Every upload is one `SaveErrorLog` call with a **masked, gzipped and encrypted copy** of `PrintLogsFile.txt`, sent as Base64 text named `PrintLogsFile-encrypted.txt` (tech §7). Only the owner of the private key can open it. The file on the phone is never changed by the upload. | Logs can leave the phone without passwords or salaries. |
| R22 | The copy is masked with `LogPrivacyMasker`: values of keys containing `pass`, `pwd`, `secret`, `cookie`, `salary`, `allowance` or `amount`, keys that are exactly `otp`, `apikey`, `api_key` or `tripcashadvancedpayment`, and payslip `value`s become `******`, also when a value is split over several lines. Tokens and JWTs stay in full. | Same reason as R2. |
| R23 | If the masked, encrypted copy can't be made, the upload goes out **without** the log file rather than with it unmasked or not encrypted. | Never send an unmasked file. |
| R24 | The upload's title is `[<tag>] <title>`. The tags are `Manual_Uploaded_when_reporting_issue`, `Auto_Uploaded_when_login`, `Auto_Uploaded_when_error_dialog_2_times` and `Auto_Uploaded_every_3_days`. | The backend and support can tell where each upload came from. |
| R25 | **Report issue (manual):** tapping send moves the buffer (R13), then uploads the user's title, description, picked files and the masked copy. After a **successful** send both files are cleared; after a failed send they are kept for a retry. | The next report starts from new prints, and a failed send loses nothing. |
| R26 | **Login (automatic):** every **2nd** login result (password and biometric, success and failure, counted together) moves the buffer and uploads the masked copy when the login attempt ends. The count is saved on the phone and goes back to 0 after a successful upload; a failed upload is tried again on the next login result. Results that come while a login upload is running are not counted. The files are **not** cleared. | Support gets login logs with fewer uploads. The file keeps earlier entries, so a skipped login is normally in the next upload. |
| R27 | These login results are counted (R26). Password login: company key answer with a bad base URL (`invalid base URL`), company key API failure, login success, login failure (including 429). Biometric login: no saved biometric login (`no saved biometric login`), success, failure (including 429), unexpected error. Not when a field is empty or invalid, because no API was called. | Every result the user can see after an API call. |
| R28 | The login upload title is `Login <password \| biometric>` and the description is `Automatic log upload`. The result is in the file: each login prints `[LOGIN_RESULT] <password \| biometric> <success \| fail>`, with the server message or the reason in R27. | Short and searchable. |
| R29 | The upload runs in the background; the login never waits for it. A failed upload never changes the login result. On success the upload is made after the user's data is saved, so it carries the new user's IDs; on failure it carries the IDs saved by the previous login, or 0. | The user asked for the upload before the result. |
| R30 | **Error dialog (automatic):** when `showMassageDialogWidget` or `showActionDialogV2Widget` shows a text that contains a keyword from R31, or `ResultDialogWidget.show` shows a **failure** result (no keyword needed), the dialog is counted. On every **2nd** counted dialog the buffer is moved and the masked copy is uploaded. The files are **not** cleared. | Support gets the logs behind the error the user saw. |
| R31 | Keywords, matched ignoring case and Arabic diacritics (`تعذّر` = `تعذر`). English: `error`, `exception`, `wrong`, `fail`, `expired`, `session`, `format`, `unexpected`, `timeout`, `timed out`, `unauthorized`, `server`, `bad request`, `not found`, `unavailable`, `conflict`, `not allowed`, `not acceptable`, `not implemented`, `unable to`, `couldn't`, `could not`. Arabic: `خطأ`, `خطا`, `استثناء`, `فشل`, `تعذر`, `انتهت`, `الجلسة`, `تنسيق`, `صيغة`, `غير متوقع`, `مهلة`, `غير مصرح`, `الخادم`, `السيرفر`. Also the login message that asks for one password login before biometric: `before using biometric`, `قبل استخدام البصمة`. No-internet messages and "try again" are not keywords on purpose. | Covers error, exception, session expired and format errors in both languages. |
| R32 | The error-dialog upload title is `Auto upload: <MessageDialog \| ActionDialog \| ResultDialog> on <screen route> matched "<keyword>"` (`"failure result"` for result dialogs). The description is the exact text the user saw: the message; for action dialogs the title, a new line, then the text; for result dialogs the title, a new line, then the message. | Says what the user saw, where, and why it was uploaded. |
| R33 | The error-dialog upload runs **in the background**: the dialog never waits for it. While one is running, new error dialogs don't start another and are not counted. The count is kept after an app restart. A failed upload is tried again on the next error dialog, shows nothing and never creates a dialog. Dialogs that `showMassageDialogWidget` already skips (empty text, `the connection error:`, messages suppressed after a session expiry, a covered route) are not checked. | No lag, no upload loop, and no flood of uploads. |
| R34 | **Every 3 days (automatic):** when the user opens the app, after the splash API calls finish, the masked copy is uploaded if the last successful upload of this kind is 3 days old or more, or never happened. It runs in the background. Nothing is uploaded when no user is saved (user id missing, 0 or less, e.g. after logout). The date is saved only after a successful upload; a failed one is tried again on the next open. The files are **not** cleared. | Support gets regular logs without slowing the app start. |

## 2. Scenarios

**S1. Normal use.** The app prints 250 times. `PrintLogsFile.txt` holds entries `TX-000001`–`TX-000200`, and `Buffer.txt` holds `TX-000201`–`TX-000250`.

**S2. Restart.** The user closes the app with 30 entries in the buffer (last ID `TX-000230`) and opens it again. On the first print those 30 entries move to the big file, and the new print is `TX-000231`, in an otherwise empty buffer.

**S3. Report an issue.** The user fills the title and description and taps send. The buffer (any size) moves into the big file, and then the report is sent. Prints made during the move are saved right after it, in the buffer.

**S4. Full disk.** Appending to the big file fails. The oldest half of the big file is deleted and the append is tried again. If it works, the buffer is cleared. If not, the buffer keeps its entries until the next batch.

**S5. User leaves and comes back.** The user presses home, then opens the app again. The file shows, in order and between the other prints:
```
TX-000310 2026-10-29T15:02:11.104000 [LIFECYCLE] ══════ APP LIFECYCLE: resumed → inactive · visible but not focused ══════
TX-000311 2026-10-29T15:02:11.230000 [LIFECYCLE] ══════ APP LIFECYCLE: inactive → hidden · not visible ══════
TX-000312 2026-10-29T15:02:11.231000 [LIFECYCLE] ══════ APP LIFECYCLE: hidden → paused · in the background ══════
TX-000313 2026-10-29T15:04:40.877000 [LIFECYCLE] ══════ APP LIFECYCLE: paused → hidden · not visible ══════
TX-000314 2026-10-29T15:04:40.878000 [LIFECYCLE] ══════ APP LIFECYCLE: hidden → inactive · visible but not focused ══════
TX-000315 2026-10-29T15:04:40.901000 [LIFECYCLE] ══════ APP LIFECYCLE: inactive → resumed · in the foreground ══════
```

**S6. Login fails.** The user enters a wrong password. The login loader stays while the masked log is uploaded with the title `[Auto_Uploaded_when_login] Login password fail` and the server message as description. Then the error dialog shows. If that message contains a keyword, the dialog uploads again (known problem, next tasks #2).

**S7. Biometric login works.** The user passes Face ID. The user's data and token are saved, the log is uploaded as `[Auto_Uploaded_when_login] Login biometric success`, then the ESS permissions load and Home opens. The print files keep all their entries.

**S8. Error dialog.** On a request screen the server fails and `showMassageDialogWidget` shows `حدث خطأ ما`. It is the 2nd error dialog since the last upload (the 1st uploads nothing). The dialog appears at once, and in the background the log is uploaded as `[Auto_Uploaded_when_error_dialog_2_times] Auto upload: MessageDialog on <that screen's route> matched "خطأ"` with `حدث خطأ ما` as description. Another error dialog a moment later uploads nothing, because the first upload is still running.

**S9. Not an error.** A success dialog `Request sent successfully` / `تم إرسال الطلب بنجاح`, a logout confirmation, or `No Internet Connection` / `لا يوجد اتصال بالإنترنت` uploads nothing.

**S10. Report issue.** The user writes `Bug` and a description and taps send. The buffer moves, the report is uploaded as `[Manual_Uploaded_when_reporting_issue] Bug`, and on success both print files are cleared. If sending fails, the files are kept and the failure result dialog uploads the log again (known problem, next tasks #2).

## 3. Where the files are and how to read them

| Platform | Folder |
|---|---|
| Android, prod | `/data/data/com.ilead.talent.link.talent_link/app_flutter/print_logs/` |
| Android, dev | `/data/data/com.ilead.talent.link.talent_link.dev/app_flutter/print_logs/` |
| iOS | `<app container>/Documents/print_logs/` |

**Android Studio:** run a **debug** build, open View → Tool Windows → **Device Explorer**, go to `data/data/<package>/app_flutter/print_logs/`, then double-click a file or right-click → Save As. Right-click → Synchronize to refresh.

**Terminal (debug builds only):**

```bash
adb exec-out run-as com.ilead.talent.link.talent_link.dev cat app_flutter/print_logs/PrintLogsFile.txt > PrintLogsFile.txt
```

**Search lifecycle entries only:**

```bash
adb exec-out run-as com.ilead.talent.link.talent_link.dev cat app_flutter/print_logs/PrintLogsFile.txt app_flutter/print_logs/Buffer.txt | grep "\[LIFECYCLE\]"
```

In Android Studio's Logcat, or in the console, filter by `APP LIFECYCLE`.

Notes:
- Release builds fail with `run-as: package not debuggable`.
- `PrintLogsFile.txt` only appears after the first 100 prints or the first upload. Until then, the saved copy contains the `No such file or directory` error. Also pull `Buffer.txt` for the newest prints.

## 4. Error messages that are not uploaded

Ignored on purpose: screens that build their own `AlertDialog` (the AI request chat screens and debug screens).

Not hooked yet, because they are not dialogs. The number is how many `showSnackBar` / `showToast` calls the file has.

| Kind | Files (paths under `lib/src/`) |
|---|---|
| SnackBar | `presentation/screens/my_business_card/my_business_card_screen.dart` (7) · `presentation/screens/home/home_screen.dart` (3) · `presentation/screens/Register/register_screen.dart` (2) · `presentation/screens/file_preview/file_preview_screen.dart` (2) · `presentation/widgets/biometric_settings_widget.dart` (2) · `features/chat_v2/presentation/chat_v2_screen.dart` (1) · `features/chat_v2/presentation/widgets/chat_linked_text.dart` (1) · `business_card_web/widget/business_card_widget.dart` (1) · `presentation/screens/api_logs/api_logs_screen.dart` (1) · `presentation/screens/more/widgets/more_app_info_widget.dart` (1) · `presentation/screens/more/widgets/more_debug_section_widget.dart` (1) · `presentation/screens/payslip/widgets/drive_document_tile_widget.dart` (1) · `presentation/screens/requests/request_timeline_screen.dart` (1) · `presentation/widgets/attendance_log_card_widget.dart` (1) |
| Toast | `core/utils/network/network_exceptions_interceptor.dart` (1, network errors) · `presentation/screens/activities/activities_screen.dart` (1) · `presentation/screens/files/widget/document_file_card_widget.dart` (2) · `presentation/screens/files/widget/image_slider_widget.dart` (2) |
