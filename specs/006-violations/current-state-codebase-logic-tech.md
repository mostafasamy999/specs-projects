# 006 Attendance violations — Current state: codebase, logic, tech (LOW-LEVEL)

> **Doc v0.9 · 2026-12-01 · synced to changelog CL-9**
> Code in `~/StudioProjects/talentlink`, branch `feature/shift-break-violation`, 2026-11-29 (committed).
> Audience: an AI or dev working on this feature cold. Rules (R1–R33): [user-scenarios-rules.md](user-scenarios-rules.md).

All paths are relative to `lib/src/`.

## 0. What is built

| Piece | Path | Notes |
|---|---|---|
| Entities | `domain/entities/violations/attendance_violation.dart` | `AttendanceViolation` (`isClosed`, `hasMinutes`, `needsMyRemark`, `needsMyDecision`, `canDecide`, `canEditRemark`, `copyWith`), `ViolationEvent` (timeline step), `ViolationType`, `ViolationStatus`, `ViolationDecision` |
| Repository + use cases | `domain/repositories/violations/violations_repository.dart`; `domain/usecase/violations/`: `get_violations_use_case.dart`, `get_violation_use_case.dart`, `send_violation_remark_use_case.dart`, `decide_violation_use_case.dart`, `decide_violations_use_case.dart` (bulk) | |
| Sample data | `data/repositories/violations/fake_violations_repository.dart` | **Lazy singleton** in `di/repository_injector.dart`, so a remark or a decision stays while the app runs. 5 own (one per status) and 6 team violations (4 remarked: t1, t4, t5, t6; t5 has no minutes). Lists are newest first. `decideMany` is all or nothing |
| Cubits | `presentation/blocs/violations/`: `violations_summary_cubit.dart` (Home card), `violations_cubit.dart` + `violations_state.dart` (list + select mode), `violation_details_cubit.dart` + `violation_details_state.dart` | §1 |
| Home | `presentation/screens/home/widgets/home_violations_card_widget.dart` (`HomeViolationsCardWidget`: load, tap, reload on return), `violations_card_widget.dart` (draws the card) | `home_content_widget.dart` passes it to `CalenderWidget` as `belowCalendar`; `CalenderHomeContentWidget` draws it between the calendar and the selected day's header |
| List screen | `presentation/screens/violations/violations_screen.dart`, `violations_args.dart` | Listener, navigation, bulk sheet, snack bars, back in select mode |
| Details screen | `presentation/screens/violations/violation_details_screen.dart` | Pops with `true` when something was saved |
| Widgets | `presentation/screens/violations/widgets/` | `violations_content_widget.dart`, `violation_card_widget.dart` (check box in select mode), `violations_filter_widgets.dart` (scope toggle, chips), `violations_select_widgets.dart` (select row, bottom bar, bulk sheet), `violation_details_content_widget.dart`, `violation_info_card_widget.dart`, `violation_remark_widgets.dart` (remark card / form, banners, text field, buttons), `violation_manager_widgets.dart` (decision bar, update form), `violation_timeline_widget.dart`, `violation_status_pill_widget.dart`, `violations_message_widgets.dart` (loading / error / empty), `violation_ui.dart` (labels, icons, colours, dates) |
| Provider | `bottom_navigation_bar_screen.dart` | `ViolationsSummaryCubit` with the Home tab |
| Routes | `config/routes/routes_manager.dart`: `Routes.violations` (`ViolationsArgs(scope)`), `Routes.violationDetails` (`ViolationDetailsArgs(id)`) | |
| More entry | `presentation/screens/more/widgets/more_items_widget.dart` | After Shifts |
| Strings | `lib/l10n/intl_en.arb`, `intl_ar.arb` | `vio*` keys (bulk ones with plurals) |
| Tests | `test/presentation/blocs/violations/violations_cubits_test.dart` (37); `test/presentation/screens/violations/`: `violation_details_screen_test.dart` (24), `violations_screen_test.dart` (6), `open_violations_test.dart` (5: Home card and notification taps) | Cubits: list, select mode (8), details, Home card. Screens: minutes and buttons (R20), select mode bar and sheet (R26, R28) |

**Stand-ins to remove:**
- `canSeeTeam: true` in `violations_screen.dart` and `home_violations_card_widget.dart` (Q2).
- The notification `view` code in `request_reference_config.dart` (`attendanceViolation`, assumed, Q1).

## 1. How it works

**ViolationsSummaryCubit (Home card)**
- `init({canSeeTeam})` runs **once** (`_isStarted`): the card is in Home's scroll list and can be built again.
- `reload()` loads mine and (manager) the team's, and counts `needsMyRemark` / `needsMyDecision`. On a failure the card keeps its numbers.
- Home calls `reload()` in `updateHomeData()` (tab tapped again, app resumed); the card calls it after the list closes.

**ViolationsCubit (list)** — each function is commented with when it is called

| Function | Called | Does |
|---|---|---|
| `init({scope, canSeeTeam})` | screen opens | scope (mine without the permission), loads |
| `setScope(scope)` | My violations / My team | new state (chip All, select mode off), loads |
| `setFilter(status?)` | a chip | filters; drops picks the chip hides |
| `reload()` | pull to refresh, Retry, back from a changed violation | loads; drops picks no longer decidable. A counter drops an old answer |
| `startSelecting([id])` | "Select", long press | team scope only; the long-pressed one picked when decidable |
| `toggle(id)` | card tap in select mode | only decidable ones |
| `toggleAll()` | Select all / Clear all | the shown decidable cards |
| `stopSelecting()` | Cancel, back | clears |
| `decideSelected(decision, {note})` | confirm in the bulk sheet | approve or reject only (an update is refused, R28), calls `decideMany`, merges the answers into the list, notice with the count; on failure keeps the picks and reloads |

State getters: `visible`, `countOf`, `selectable`, `canSelect`, `isAllSelected`, `isSaving` (`saving` holds the decision being saved, so only its button spins).

**ViolationDetailsCubit (details):** `load(id)`, `startEditRemark()`, `addAttachment(name, path)`, `removeAttachment(path)`, `cancel()`, `submitRemark(text)` (empty refused; sends `draftAttachments`), `decide(decision, {note, minutesText})` (update minutes 0 – original). `hasChanged` makes the screen pop with `true`. `maxNoteLength = 500`. The typed minutes live in `ViolationDecisionWidget` (kept alive in the lazy list), which picks the buttons (R20).

**Can decide or must decide (R18):** `canDecide` = an open team violation: the details decision, saving it, `selectable`, the long press and `decideMany`. `needsMyDecision` = remarked only: Home counts, the card's line, `whereWaiting`. Don't swap them, or every new team violation counts on Home.

**Closed meanwhile (R16c):** `FakeViolationsRepository.sendRemark` fails unless the remark is needed or can be edited. After any failed save, `ViolationDetailsCubit._onSaveFailed` loads the violation again: closed → it shows, mode view, no draft files, `ViolationNotice.alreadyClosed`, `hasChanged`; else `failed` and the form stays. The same goes for a manager's failed decision, but the sample `decide` doesn't refuse a closed violation yet.

**Timeline (R17a):** `ViolationDetailsState.showsTimeline` = not `showsRemarkForm` and not `showsDecision`.

**Which tab opens (R7, R33):** one rule, `ViolationsScope.whereWaiting(needsMyRemark, needsMyDecision)`. The Home card uses it on its numbers. A notification opens `ViolationsArgs.whereWaiting()` (scope null), so `init(scope: null)` sets `_picksScope` and `reload()` loads both lists and picks, until one load works. No args (More) is My violations. Push: `bottom_navigation_bar_screen.dart` (`_openViolations`: Home tab, the list, then `updateHomeData()`). List: `notifications_content_widget.dart`; Home reloads the card when the user comes back from it. `attendanceViolation` is not a request: both handlers catch it before the request details.

**Remark files:** `AttachmentFile` (the activity details entity) on `AttendanceViolation.attachments` and, while the form is open, `ViolationDetailsState.draftAttachments`. **id 0 = new, on the device, to upload; an id = already sent, kept.** `sendRemark` takes the whole final list (required, so a caller can't drop files by accident). `ActivityAttachment` has no id (activity edit loses its files, 001); here it is only used to draw `AttachmentsFieldWidget`, inside its own transparent `Material` (its button is an `Ink`). The card uses `ActivityDetailsAttachmentsWidget`. The screen is a `BaseState` for the loading while a file is copied, and picks with `showImgCameraBottomSheet`. Preview: `Routes.filePreview` (device path or URL). Sample files: t1 (two public test URLs).

**Notices:** both list and details use `notice` + `noticeCount` with `listenWhen`, shown as snack bars.

## 2. API (proposed, TBD with backend)

No endpoint exists. What the screens need:

- **List** (`team: bool`): violations, newest first. Per violation: `id`, `isMine`, `employeeName` (team), `type`, `date`, `shiftName`, `shiftTime`, `expected`, `actual` (as text: "08:00", "1.2 km away"), `minutes`, `adjustedMinutes`, `status`, `remark`, `timeline[]`.
- **Timeline step:** `status`, `by` (name), `isSystem`, `isMe`, `at`, `note`, `isEdited`.
- **One violation** by id (details).
- **Send remark** (must be **refused by the server, changing nothing, once any manager has decided**, R16c) (`id`, `remark`, the new files as `file` parts, the ids of the sent files to keep): first or edited (Q12). Violations also return `attachments[]` (`id`, `documentFileName`, `documentFilePath` as a URL); answers with the violation.
- **Decide** (`id`, `decision`: approve / reject / update, `note`, `minutes` for update): answers with the violation.
- **Decide many** (`ids[]`, `decision`: approve / reject, `note`): all or nothing (Q6); answers with the changed violations, or an error naming why.
- Counts for the Home card can come from the lists, or from a small summary endpoint (Q7).

## 3. Constraints

- Follow the app structure (screen → cubit → use case → repository → Retrofit service).
- The screen listens to the cubit and handles navigation and sheets; content widgets only draw. The Home card is the exception asked for by the product owner: `HomeViolationsCardWidget` holds its own tap and reload; Home only calls `reload()`.
- Every public cubit function gets a comment saying when it's called.
- Run the full build_runner, never `--build-filter`.
