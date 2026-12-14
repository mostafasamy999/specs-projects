# 006 New UI Redesign: Tasks

Derived from [plan.md](plan.md). Tick a box only after its **Verify** step passes. Every task = one commit on `feature/new-ui`.

---

## Prerequisite Decisions

- [ ] **T0.1** Confirm Q1–Q3 in [open-questions.md](open-questions.md) (defaults are usable — work can start without answers).

## WP0: Safety

- [ ] **T0.2** Create branch `feature/new-ui` from `c76f333` and tag `pre-new-ui`; confirm `*.jks` / `*.pem` are git-ignored.
  **Verify:** `git tag -l pre-new-ui` prints the tag; `git check-ignore azkar-keystore.jks` matches.

## WP1: AI Rules

- [ ] **T1.1** Write `/Users/mostafasamy/work/ai config/claude/CLAUDE.md` (sections 1–10 in plan §2), merging old `lib/AI_RULES.md` + `CLAUDE-Mistakes.md`, with no talentlink paths.
  **Verify:** `grep -i talentlink CLAUDE.md` → nothing; checklist section present.
- [ ] **T1.2** Write project `Azkar-Flutter/CLAUDE.md` (≤ 60 lines) linking global rules, skill, and specs; delete `lib/AI_RULES.md`.
  **Verify:** file exists, `lib/AI_RULES.md` gone, links resolve.

## WP2: flutter-ui Skill

- [ ] **T2.1** Create `skills/flutter-ui/SKILL.md` with frontmatter + 7-step workflow (plan §3).
  **Verify:** frontmatter has `name`, `description`; symlink `~/.claude/skills/flutter-ui` resolves.
- [ ] **T2.2** Create `references/design-tokens.md` (spec §5), `screen-recipe.md` (template code for Screen / ContentWidget / test), `checklist.md`.
  **Verify:** token values match spec §5.1 table exactly.
- [ ] **T2.3** Create `references/components.md` skeleton (filled as WP5 progresses).
  **Verify:** every component in plan §6 listed with file path.

## WP3: Remove Old UI

- [ ] **T3.1** Delete files listed in plan §4 (pages, widgets, core/widgets, old theme/colors, FontSize, legacy PrayerTime* in ziker, notification_daily_test).
  **Verify:** `find lib -path '*presentation/pages*'` → empty.
- [ ] **T3.2** Replace `main.dart` home with temporary `PlaceholderScreen`; fix imports in blocs/DI.
  **Verify:** `flutter analyze` clean; `flutter build apk --debug` succeeds.

## WP4: Foundation

- [ ] **T4.1** Add Cairo TTFs to `fonts/`, register in `pubspec.yaml`; keep Amiri + Scheherazade; remove `typesetting`, `alfont`.
  **Verify:** `flutter pub get`; test screen renders Cairo + Amiri.
- [ ] **T4.2** Implement `core/theme/*` (AppColors ThemeExtension light/dark, AppTypography with reading/quran scale, AppTheme, spacing, radius, context_ext).
  **Verify:** unit test: light/dark tokens equal spec §5.1; `AppTypography.reading(ReadingScale.lg).fontSize == 23`.
- [ ] **T4.3** Set up l10n (`l10n.yaml`: `output-class: S`, `output-dir: lib/generated`, `arb-dir: lib/l10n`), `app_ar.arb`, locale `ar` forced.
  **Verify:** `flutter gen-l10n` generates `lib/generated/l10n.dart`; `S.of(context).appTitle` renders.
- [ ] **T4.4** Migrate `Setting`: `FontSize` → `ReadingScale` (same stored values), add `themeMode`; update `SettingBloc` events with "when user triggers" comments.
  **Verify:** unit test: old stored value `Median` loads as `ReadingScale.md`.
- [ ] **T4.5** `AppRoutes` + `route_args.dart` + `onGenerateRoute`; `feature_flags.dart`.
  **Verify:** unknown route → error screen; flags default `false`.
- [ ] **T4.6** `HomeShellScreen` + `AppBottomNav` (IndexedStack, 5 tabs, calendar filtered by flag) with placeholder tabs; wire `main.dart` (theme/darkTheme/themeMode from `SettingBloc`, RTL).
  **Verify:** widget test: 4 tabs visible with flag off, 5 with flag on; tab switch keeps state.

## WP5: Shared Components

- [ ] **T5.1** Containers & chrome: `AppCard`, `AppSoftCard`, `AppTopBar`, `AppIconButton`, `SectionHeader`, `QuickAccessTile`, `AppBottomSheet`.
- [ ] **T5.2** Inputs & indicators: `AppSegmentedTabs`, `AppChip` variants, `ProgressRing`, `LinearProgress`, `CounterButton` (haptic pulse, reduce-motion aware).
- [ ] **T5.3** Text: `ReadingText` (spans, footnote chips, scale), `FootnoteChip`, `HighlightedArabicText`.
- [ ] **T5.4** State views: `LoadingView`, `EmptyView`, `ErrorView(retry)`, `OfflineBanner`.
  **Verify (T5.1–T5.4):** each component has a widget test rendering in light & dark; `components.md` updated; `flutter analyze` clean.

## WP6: Core Screens

- [ ] **T6.1** `ZikerProgressLocalDataSource` + `ZikerProgressCubit` (day-scoped persistence, cap at repeat).
  **Verify:** unit tests: increment cap, day rollover reset, persistence across instances.
- [ ] **T6.2** `DueWirdResolver` (prayer-based windows + clock fallback).
  **Verify:** unit tests for Fajr→Asr=1, Asr→Isha=2, Isha→Fajr=3 (incl. after midnight), and null-prayer fallback.
- [ ] **T6.3** Home screen (top bar, next-prayer hero + states, due-wird card with inline counting, quick access row; flagged slots hidden).
  **Verify:** widget tests: hero loading/success/error; tapping inline hadith increments and updates `completed/total`.
- [ ] **T6.4** Library screen (4 groups, progress ring, important-rite highlight).
  **Verify:** widget test: switching groups shows correct counts; ids 47/49/… highlighted.
- [ ] **T6.5** Ziker detail (pager, counter, reader mode for `hasCounter == false`, footnote sheet, Quran-ref button, share/copy, auto-advance, reset).
  **Verify:** widget test: counting to `no_repeat` triggers check + auto-advance; reader mode hides counter for id 6; footnote chip opens sheet.

## WP7: Search, Mesbaha, Prayer

- [ ] **T7.1** Search screen (debounce, scope chips, grouped results, highlight, states, deep link to detail).
  **Verify:** widget test: query "اية الكرسي" (no tashkeel) finds result with highlight; scope chip filters.
- [ ] **T7.2** Mesbaha: extend `TasbeehCubit` (phrase, target, rounds, blind mode) + `TasbeehLocalDataSource`; move to `features/tasbeeh/`; screen with pulse.
  **Verify:** unit test persistence + target rollover; widget test blind mode counts on full-surface tap.
- [ ] **T7.3** Prayer screen (6 times, next highlighted, countdown, permission/offline states, reserved reliability slot).
  **Verify:** widget tests for success, permission-denied, offline-cached.

## WP8: Remaining Screens

- [ ] **T8.1** Journey (Hajj/Omra tabs, timeline of rites → detail).
- [ ] **T8.2** Settings sheet (reading scale + preview, sound, vibration, auto-advance, reminders, theme mode).
- [ ] **T8.3** Will & About screens; Quran reader sheet (fixes G2); rebuilt new-version dialog.
- [ ] **T8.4** Splash (≤ 1 s, waits for DI + settings) and route to shell.
  **Verify (T8.1–T8.4):** widget test per screen; changing reading scale in settings updates detail, Quran sheet, Will immediately.

## WP9: QA & Release

- [ ] **T9.1** `test/helpers/build_app.dart`; all tests green.
  **Verify:** `flutter test` passes.
- [ ] **T9.2** Manual matrix (Android/iOS × light/dark × sm/md/lg × text scale 1.3 × offline) + a11y (semantics, 48 dp, contrast).
  **Verify:** checklist in PR description fully ticked.
- [ ] **T9.3** Remove unused assets/fonts from `pubspec.yaml`; bump `2.0.0+11`; update README and `001/current-state.md`; merge `feature/new-ui` → `main`.
  **Verify:** `flutter build appbundle` + `flutter build ipa` succeed.
