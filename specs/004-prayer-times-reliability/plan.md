# 004 Prayer Times Reliability: Technical Plan

**Spec:** [spec.md](spec.md) v1.0  
**Related code:** `lib/features/prayer_times/`, `lib/core/utils/location_helper.dart`, legacy `lib/features/ziker/.../PrayerTime*`.

---

## 1. Architecture & Target Files

```
lib/core/time/
└── time_sync_service.dart                  # Computes & caches clockOffset = serverUtc - deviceUtc; exposes trustedNowUtc, driftDuration, isClockDrifted

lib/features/prayer_times/
├── data/
│   ├── datasources/
│   │   ├── prayer_times_remote_datasource.dart   # Aladhan /v1/calendar/{year}/{month}?iso8601=true + HTTP Date header capture
│   │   ├── prayer_times_local_datasource.dart    # Monthly JSON cache + last coordinates/place/timezone + PrayerSettings prefs
│   │   └── prayer_times_offline_calculator.dart  # Offline adhan fallback (if Q2 = Hybrid) using IANA TZDB
│   ├── models/
│   │   ├── daily_prayer_times_model.dart         # Parses ISO-8601 timestamps -> utcTime + locationOffset + ianaTimezone
│   │   └── prayer_settings_model.dart            # JSON serialization for DST mode, method, madhab, per-prayer tune
│   └── repositories/
│       └── location_prayer_times_repository_impl.dart
├── domain/
│   ├── entities/
│   │   ├── daily_prayer_times.dart               # PrayerSlot(utcTime, locationOffset), nextPrayer(trustedNowUtc, tomorrowTimes)
│   │   └── prayer_settings.dart                  # DstMode (auto, summerPlus1, winterMinus1), CalculationMethod, AsrMadhab, Map<String, int> tuneMinutes
│   ├── repositories/
│   │   └── location_prayer_times_repository.dart
│   └── usecases/
│       ├── get_today_prayer_times_usecase.dart   # Returns today + tomorrow DailyPrayerTimes + clock drift info
│       ├── get_prayer_settings_usecase.dart
│       └── save_prayer_settings_usecase.dart
└── presentation/
    ├── bloc/
    │   ├── prayer_times_screen_cubit.dart        # Manages load, refresh, settings update, app-resume resync
    │   └── prayer_times_screen_state.dart
    ├── pages/
    │   └── prayer_times_screen.dart              # Clock-drift banner, location wall-clock times, UTC countdown, settings trigger
    └── widgets/
        ├── next_prayer_card.dart
        ├── prayer_row.dart
        ├── clock_drift_banner.dart
        └── prayer_settings_sheet.dart            # DST override, method, Asr madhab, per-prayer ±minutes
```

---

## 2. Core Technical Mechanics

### 2.1 Parsing ISO-8601 & Preserving Location Wall-Clock Time
- Request Aladhan with `iso8601=true`:
  - Example value: `"2026-07-01T04:12:00+03:00"` (or with trailing `" (EEST)"` stripped).
  - Parse offset suffix (`+03:00` → `Duration(hours: 3)`) **before** `DateTime.parse(...)` (because Dart's `DateTime.parse` converts offset timestamps to UTC and drops the original offset!).
  - Store `utcTime = DateTime.parse(cleanIso).toUtc()` and `locationOffset = parsedOffset`.
  - Apply user overrides cleanly on top of raw values:
    - `effectiveOffset = locationOffset + dstOverrideDuration` (`+1h` / `-1h` / `0`)
    - `effectiveUtcTime = utcTime + Duration(minutes: tuneMinutes[slot.key] ?? 0)` (Wait — verify carefully! Does manual DST change the physical solar instant or only the wall-clock display label?
      - **CRITICAL INSIGHT:** Solar noon / Fajr happens at the **same physical UTC instant** regardless of DST; DST changes the **clock label** (`+1h` on display) AND if the user's phone clock is on DST while the TZDB isn't, shifting the wall-clock offset by `+1h` aligns display time with the wall clock without breaking UTC countdown! Conversely, if Aladhan itself returned the wrong offset by 1h because its TZDB was stale and the user sees prayer times off by 1h vs their mosque, we must clarify whether manual DST shifts `locationOffset` (display) or both — let's handle it cleanly:
      - If Aladhan calculated solar time correctly in UTC (astronomical time is always right in UTC!) and only the **timezone offset** was wrong by 1h (DST mismatch), shifting `locationOffset += dstOverride` fixes the displayed wall-clock time while `utcTime` remains astronomically exact AND `trustedNowUtc` countdown remains exact!
      - Minute tuning (`tuneMinutes`) shifts `utcTime` directly because local mosques adjust the actual Adhan instant by ±1–5 minutes (e.g. Ihtiyat / caution minutes).
      - Document this distinction clearly in code comments and unit tests!)

### 2.2 Trusted Clock Sync (`TimeSyncService`)
- On HTTP response:
  - Capture `final serverUtc = HttpDate.parse(response.headers['date']!)` (from `dart:io`, zero dependencies!) — fallback to `DateTime.fromMillisecondsSinceEpoch(timestamp * 1000, isUtc: true)` if header missing.
  - Capture `final localUtc = DateTime.now().toUtc()`.
  - `clockOffset = serverUtc.difference(localUtc)`.
  - Also store `syncedServerUtc` + a running `Stopwatch` so even if the user changes their device clock *while the app is open*, `trustedNowUtc = syncedServerUtc + stopwatch.elapsed` stays immune until the next sync!
- `isClockDrifted = clockOffset.abs() >= const Duration(minutes: 2)`.

### 2.3 Post-Isha Tomorrow Fajr
- Repository returns a pair `(today: DailyPrayerTimes, tomorrow: DailyPrayerTimes?)`.
- `today.nextPrayer(trustedNowUtc, tomorrow: tomorrow)`:
  - Scans `today.slots` where `slot.isPrayer && slot.utcTime.isAfter(trustedNowUtc)`.
  - If none remain (after Isha), returns `tomorrow.fajrSlot` when available, falling back to `today.fajrSlot + 24h` only if tomorrow isn't cached.

---

## 3. Work Packages

- **WP1 — `TimeSyncService` & UTC Prayer Domain Model:**
  - Build `TimeSyncService` (HTTP `Date` header parsing + monotonic `Stopwatch` + drift detection).
  - Upgrade `PrayerSlot`, `DailyPrayerTimes`, and `PrayerSettings` to UTC + `locationOffset` + `DstMode` + `tuneMinutes` + actual tomorrow's Fajr.
- **WP2 — Monthly Aladhan ISO-8601 Cache & Offline Calculator:**
  - Upgrade `PrayerTimesRemoteDataSource` to `/v1/calendar/{year}/{month}?iso8601=true` (capturing `Date` header into `TimeSyncService`).
  - Upgrade `PrayerTimesLocalDataSource` to cache full-month JSON per `(year, month, lat, lng, method, school)` + persist `PrayerSettings`.
  - Add offline `adhan` calculator fallback (if Q2 = Hybrid).
- **WP3 — Prayer Settings UI & Hardened `PrayerTimesScreen`:**
  - Split `PrayerTimesScreen` widgets cleanly (one widget per file).
  - Drive timer from `TimeSyncService.trustedNowUtc`, add `ClockDriftBanner`, manual DST override badge, and `PrayerSettingsSheet`.
  - Handle `AppLifecycleState.resumed` to refresh day rollover / clock drift.
- **WP4 — Legacy Cleanup & Full Test Suite:**
  - Delete duplicate `features/ziker/.../PrayerTime*` files and clean `injection_container.dart` + dead references in `SettingWidget.dart` / `NotificationHelper.dart`.
  - Add comprehensive unit + Cubit tests.
