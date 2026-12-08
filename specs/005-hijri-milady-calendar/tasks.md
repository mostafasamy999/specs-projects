# 005 Hijri & Milady Calendar: Tasks

Derived from [plan.md](plan.md). Tick a box only after its **Verify** step passes.

---

## Prerequisite Decisions

- [ ] **T0.1** Confirm Q1–Q4 in [open-questions.md](open-questions.md) (defaults: Umm al-Qura `hijri`, week starts Saturday, visual occasions only in v1.0, midnight rollover).

## WP1: Offline Hijri Engine & Occasions Service

- [ ] **T1.1** Add `hijri` package to `pubspec.yaml` and create domain entities (`HijriDate`, `CalendarDay`, `IslamicOccasion`, `CalendarPrimaryMode`) under `lib/features/calendar/domain/entities/`.
  **Verify:** `flutter pub get` and `flutter analyze` pass.
- [ ] **T1.2** Implement `HijriDateService` supporting:
  - `fromGregorian(DateTime, {int offsetDays})`
  - `toGregorian(int hYear, int hMonth, int hDay, {int offsetDays})`
  - `buildGregorianMonthGrid(int year, int month, {int offsetDays})`
  - `buildHijriMonthGrid(int hYear, int hMonth, {int offsetDays})`
  - Arabic Hijri & Milady month/weekday formatters.
  **Verify:** Unit tests cover known reference dates (e.g. Ramadan 1, Arafah, leap years), `±2` day offset round-trips across month/year boundaries, and 29-day vs 30-day Hijri months.
- [ ] **T1.3** Implement `IslamicOccasionsService` mapping each `(gregorianDate, hijriDate)` to applicable Islamic occasions and Sunnah fasting days.
  **Verify:** Unit tests verify:
  - White Days (`13, 14, 15`) are flagged every month **except** `13 Dhul-Hijjah`
  - Mondays & Thursdays are **not** flagged as fasting on Eid al-Fitr (`1 Shawwal`), Eid al-Adha (`10 Dhul-Hijjah`), or Tashreeq days (`11–13 Dhul-Hijjah`)
  - Ramadan, Arafah, Ashura, and Hajj days return expected Arabic labels

## WP2: Persistence, DI & Cubit

- [ ] **T2.1** Implement `CalendarSettingsLocalDataSource` & `CalendarRepositoryImpl` persisting `hijriOffsetDays` (`-2..+2`) and `CalendarPrimaryMode` in `SharedPreferences`; register in `lib/injection_container.dart`.
  **Verify:** Unit test covers default values (`0`, `hijri`) and read/write persistence.
- [ ] **T2.2** Implement `CalendarCubit` & `CalendarState` supporting `load()`, `togglePrimaryMode()`, `nextMonth()`, `previousMonth()`, `jumpToToday()`, `selectDay(CalendarDay)`, and `setHijriOffset(int)`.
  **Verify:** Cubit tests verify month navigation in both Hijri and Milady modes, jump-to-today, and immediate grid recomputation on offset change.

## WP3: Calendar UI & Date Converter

- [ ] **T3.1** Build `CalendarScreen` with `CalendarTodayHeader`, mode segmented control (`هجري` / `ميلادي`), `CalendarMonthGrid`, `CalendarDayCell` (primary + secondary day numbers + occasion dot), and `SelectedDayDetailsCard` (including optional Hajj guide shortcut on Dhul-Hijjah days).
  **Verify:** Widget test renders both Hijri-primary and Milady-primary grids in RTL and verifies tapping a day updates `SelectedDayDetailsCard`.
- [ ] **T3.2** Build `HijriAdjustmentSheet` (`-2`, `-1`, `0`, `+1`, `+2` days with live preview of Today's Hijri date) and `DateConverterSheet` (Milady → Hijri and Hijri → Milady with valid day-count clamping per month).
  **Verify:** Widget test converts a known date both ways and verifies changing offset updates the preview immediately.
- [ ] **T3.3** Add the **"التقويم"** card to `CategoryScreen` grid navigating to `CalendarScreen`.
  **Verify:** Manual run opens `CalendarScreen` from home grid cleanly in RTL.

## WP4: Cross-Module Sync & Close-out

- [ ] **T4.1** Wire `PrayerTimesScreen` to format Today's Hijri date using `HijriDateService` + the shared `hijriOffsetDays` setting so Calendar and Prayer Times always agree.
  **Verify:** Changing Hijri offset in Calendar reflects on `PrayerTimesScreen`.
- [ ] **T4.2** Run `flutter analyze` and `flutter test` — all pass.
- [ ] **T4.3** Update [001/current-state.md](../001-azkar-app-baseline/current-state.md) and [001/NEXT.md](../001-azkar-app-baseline/NEXT.md).
