# 004 Prayer Times Reliability: Tasks

Derived from [plan.md](plan.md). Tick a box only after its **Verify** step passes.  
Legend: 🔒 blocked on an open question in [open-questions.md](open-questions.md).

---

## Prerequisite Decisions

- [ ] **T0.1** Confirm Q1–Q5 in [open-questions.md](open-questions.md) (WP1 and core WP2 can proceed immediately with the recommended defaults: HTTP `Date` header + monthly Aladhan `iso8601=true` cache).

## WP1: Trusted Clock & UTC Domain Model

- [ ] **T1.1** Create `lib/core/time/time_sync_service.dart` capturing server UTC from HTTP `Date` header, anchoring a monotonic `Stopwatch`, computing `clockOffset`, `trustedNowUtc`, and `isClockDrifted` (`>= 2 min`).
  **Verify:** Unit tests cover normal clock, +3h ahead clock, -45m behind clock, and mid-session device clock jump.
- [ ] **T1.2** Refactor `PrayerSlot` and `DailyPrayerTimes` to store `utcTime`, `locationOffset`, and `ianaTimezone`; add `displayTime` (wall-clock in location TZ + manual DST shift) and `nextPrayer(DateTime trustedNowUtc, {DailyPrayerTimes? tomorrow})`.
  **Verify:** Unit tests verify:
  - Countdown works identically regardless of device timezone
  - Manual DST `+1h` / `-1h` shifts displayed wall-clock time without breaking UTC countdown
  - Per-prayer minute tuning shifts both `utcTime` and display time
  - After Isha, `nextPrayer` returns `tomorrow.fajr` (including across a DST change night where Fajr is 23h or 25h away)
- [ ] **T1.3** Create `PrayerSettings` entity & `PrayerSettingsModel` (`DstMode`, calculation method, Asr madhab, per-prayer `tuneMinutes`).
  **Verify:** JSON serialization round-trip unit test passes with defaults and custom overrides.

## WP2: Monthly Aladhan ISO-8601 Data Layer & Offline Fallback

- [ ] **T2.1** Update `DailyPrayerTimesModel` to parse Aladhan `iso8601=true` timestamps, extracting both `utcTime` and the exact `+HH:MM`/`-HH:MM` `locationOffset` and `meta.timezone`.
  **Verify:** Unit tests parse Egypt winter (`+02:00`), Egypt summer (`+03:00`), negative offset (`-05:00`), and `"HH:mm (EET)"` fallback strings.
- [ ] **T2.2** Update remote datasource to call Aladhan `/v1/calendar/{year}/{month}?iso8601=true&latitude=...&longitude=...` (passing optional `method` and `school` when user overrides Auto), feeding the HTTP `Date` header into `TimeSyncService`.
  **Verify:** Mocked HTTP client test verifies URL params, `Date` header sync, and 15s timeout handling.
- [ ] **T2.3** Upgrade local datasource to cache the full month JSON + last known coordinates/place + `PrayerSettings`, and prefetch the next month during the last 3 days of the current month.
  **Verify:** Unit test verifies offline retrieval for today AND tomorrow from cached monthly JSON without network calls.
- [ ] **T2.4** 🔒 (If Q2 = Hybrid) Add `adhan` offline calculation fallback when offline beyond the cached month, using `timezone` IANA TZDB + saved coordinates & settings.
  **Verify:** Unit test compares offline `adhan` Egypt calculation against known Cairo timings within ±1 minute.

## WP3: Hardened UI & Prayer Settings Sheet

- [ ] **T3.1** Refactor `PrayerTimesScreenCubit` & state to expose `today`, `tomorrow`, `settings`, `clockDrift`, `fromCache`, and `updateSettings(PrayerSettings)`.
  **Verify:** Cubit tests verify load, refresh, immediate recalculation on DST/tune setting change, and offline cache fallback.
- [ ] **T3.2** Update `PrayerTimesScreen` to drive the 1-second timer from `TimeSyncService.trustedNowUtc`, prevent negative countdowns, show `ClockDriftBanner` when drifted, show active manual DST pill, and re-sync on `AppLifecycleState.resumed`.
  **Verify:** Widget test renders `ClockDriftBanner` when offset is 3 hours and verifies countdown stays positive and advances cleanly past a prayer boundary.
- [ ] **T3.3** Build `PrayerSettingsSheet` (Summer Time Auto / +1h / -1h, Calculation Method, Asr Madhab, Per-Prayer ±Minutes, Reset to Defaults) wired to `PrayerTimesScreenCubit`.
  **Verify:** Widget/manual test changes DST override and confirms prayer rows update immediately and persist after app restart.

## WP4: Legacy Cleanup & Verification

- [ ] **T4.1** Remove legacy unused `features/ziker/.../PrayerTime*` files (`PrayerTimesDataSource`, `PrayerTimeResponse`, `PrayerTimeRepositoryImpl`, `PrayerTime`, `PrayerTimeRepository`, `GetPrayerTimesUsecase`, `PrayerTimeCubit`, `PrayerTimeState`) and clean dead registrations in `injection_container.dart`.
  **Verify:** `flutter analyze` and `flutter test` pass with zero broken imports.
- [ ] **T4.2** Update [001/current-state.md](../001-azkar-app-baseline/current-state.md) and [001/NEXT.md](../001-azkar-app-baseline/NEXT.md).
