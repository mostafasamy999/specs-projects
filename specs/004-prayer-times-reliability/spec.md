# Feature Specification: Prayer Times Reliability (Clock Drift & Summer Time / DST)

**Product:** Sahih Azkar (صحيح الأذكار)  
**Module:** Prayer Times (`مواقيت الصلاة`) — Hardening & Common-Practice Time Handling  
**Document Type:** Functional & Technical Specification  
**Version:** 1.0 — Draft  
**Status:** Drafted on 2026-12-08 against current `features/prayer_times/` (`c76f333`). Open questions Q1–Q5 in [open-questions.md](open-questions.md).  
**Work docs:** [open-questions.md](open-questions.md) · [plan.md](plan.md) · [tasks.md](tasks.md)

---

## 1. Purpose & Problem Statement

The current `PrayerTimesScreen` implementation (`features/prayer_times/`) fails silently in several real-world scenarios common in Islamic apps (especially in Egypt, Levant, and traveling users):

1. **Wrong Local Device Time:** The app uses `DateTime.now()` directly to request today's timings, determine the next prayer, and run the countdown timer. If a user's phone clock is ahead/behind (manual clock, dead battery reset, disabled auto-time), the countdown is wrong or negative and the wrong prayer is highlighted.
2. **Summer Time (DST) & Timezone Mismatches:** `DailyPrayerTimesModel._parseTime()` parses `"HH:mm"` and builds a naive local `DateTime(day.year, day.month, day.day, h, m)`, discarding timezone/DST metadata. When:
   - a country toggles Summer Time (DST) on short notice or an older phone has an outdated OS TZ database (frequent in Egypt, Lebanon, Palestine, Morocco, Jordan), OR
   - the phone's OS timezone differs from the GPS coordinates' timezone (traveling / manual timezone),
   displayed prayer times can be off by **1 hour** (or more).
3. **Post-Isha Tomorrow's Fajr:** After Isha, `DailyPrayerTimes.nextPrayer()` approximates tomorrow's Fajr by adding 24h to today's Fajr instead of using tomorrow's actual Fajr time (which shifts by 1–2 minutes daily, and by 60 minutes on DST transition nights!).
4. **1-Day-Only Cache & No Offline Calculation:** Going offline the next day fails completely because only a single day's JSON is cached.
5. **Duplicate Legacy Module:** An unused `PrayerTimesDataSource` / `PrayerTimeRepositoryImpl` / `PrayerTimesCubit` still sits in `features/ziker/`.

---

## 2. Common-Practice Architecture (Industry Standard Approach)

All major Islamic prayer apps solve wrong local time and summer time using **four layered defenses**:

### 2.1 Layer 1 — Store & Compare All Instants in UTC, Render in Location Timezone
- **Never store prayer times as naive local `DateTime(y, m, d, h, m)` without an explicit UTC offset.**
- Every `PrayerSlot` stores:
  - `utcTime: DateTime` (exact UTC instant)
  - `locationOffset: Duration` (the UTC offset of the **user's GPS location** on that specific calendar day, e.g., `+02:00` winter / `+03:00` Egypt summer time)
- **Display time** is computed from `utcTime.add(locationOffset)` (the wall clock time at the location, unaffected by a wrong OS timezone!).
- **Countdown & next-prayer comparison** always compares `slot.utcTime` against `trustedNowUtc` (pure UTC subtraction — completely immune to timezone or DST jumps!).
- **Aladhan API upgrade:** Request Aladhan with `iso8601=true` (e.g. `/v1/timings/{dd-MM-yyyy}?latitude=...&longitude=...&iso8601=true` or monthly `/v1/calendar/{year}/{month}?...&iso8601=true`). Aladhan then returns full ISO-8601 timestamps with explicit offsets (e.g. `2026-07-01T04:12:00+03:00`) plus `meta.timezone` (IANA TZ name, e.g. `Africa/Cairo`).

### 2.2 Layer 2 — Trusted UTC Clock Offset (Wrong Local Time Protection)
- Maintain a lightweight `TimeSyncService` that computes `clockOffset = serverUtc - deviceUtc`:
  - **Zero-extra-dependency primary source:** Read the HTTP `Date` response header (RFC 1123 UTC) and/or Aladhan's `data.date.timestamp` whenever any prayer-times HTTP request succeeds.
  - **Optional secondary source (see Q1):** SNTP / NTP query on startup/resume if HTTP sync hasn't run recently.
- Compute `trustedNowUtc = DateTime.now().toUtc().add(clockOffset)`.
- Detect **clock drift**:
  - If `clockOffset.abs() >= 2 minutes`:
    - Automatically use `trustedNowUtc` for choosing "today", selecting the next prayer, and driving the live countdown (so countdown is accurate even if the phone clock is wrong!).
    - Show a non-blocking Arabic warning banner at the top of `PrayerTimesScreen`:
      > `توقيت جهازك غير مضبوط بفارق [X دقيقة/ساعة] — تم تصحيح العدّ التنازلي تلقائياً`
- Re-check clock offset on app resume (`AppLifecycleState.resumed`) or manual refresh, and detect sudden device-time jumps using a monotonic `Stopwatch` anchored to the last sync.

### 2.3 Layer 3 — Offline Astronomical Calculation + Monthly Caching
- **Offline-first calculation (`adhan` / `adhan_dart`) OR monthly Aladhan cache:**
  - Persist the user's last known coordinates `(lat, lng)`, `placeName`, `ianaTimezone`, and resolved calculation method.
  - Cache the **entire month** of prayer times (and prefetch the next month in the last 3 days of the month) OR compute locally via `adhan` using the saved coordinates, calculation authority (auto-selected by country/region, e.g., Egyptian General Authority of Survey for Egypt, Umm Al-Qura for KSA, MWL/ISNA/Karachi/etc.), and IANA TZ rules (`timezone` package, already in the project!).
  - **Tomorrow's Fajr:** Always read actual `tomorrow.fajr` (from the monthly cache or offline calculator) once today's Isha has passed — including handling DST transition nights accurately.

### 2.4 Layer 4 — Manual Summer Time (DST) & Per-Prayer Overrides (The Essential Safeguard)
Because governments occasionally enact or cancel DST with little notice (outdating OS/library TZ databases), users **must** have explicit, persistent controls in Prayer Times Settings:
1. **Summer Time / DST Mode (`التوقيت الصيفي`):**
   - `تلقائي` (Auto — default, follows location IANA timezone / Aladhan offset)
   - `توقيت صيفي (+١ ساعة)` (+60 min)
   - `توقيت شتوي (-١ ساعة)` (-60 min)
2. **Calculation Method (`طريقة الحساب`):** Auto by location (default) or manual selection (Egyptian General Authority, Umm Al-Qura, Muslim World League, ISNA, University of Islamic Sciences Karachi, etc.).
3. **Asr Juristic Method (`مذهب العصر`):** الجمهور (الشافعي / المالكي / الحنبلي — default) vs الحنفي.
4. **Per-Prayer Fine Tuning (`تعديل الدقائق`):** Optional `-30` to `+30` minute offset per slot (`Fajr`, `Sunrise`, `Dhuhr`, `Asr`, `Maghrib`, `Isha`) to match a user's local mosque.
5. **Active Override Indicator:** Whenever a manual DST or minute adjustment is active, display a subtle badge on `PrayerTimesScreen` (e.g., `التوقيت الصيفي: +١ ساعة (يدوي)`) so the user never forgets an override is turned on!

---

## 3. UI & UX Behavior

- **AppBar actions on `PrayerTimesScreen`:**
  - Refresh location button (`Icons.my_location`)
  - Prayer Settings button (`Icons.tune` / `Icons.settings`) opening `PrayerSettingsSheet` / `PrayerSettingsScreen`
- **Banners (shown only when applicable):**
  - Clock-drift banner when `|clockOffset| >= 2 min`
  - Offline / cached-data banner when showing offline-computed or cached times
  - Manual DST / timezone mismatch info pill when location TZ != device TZ or manual DST is enabled
- **Time formatting:**
  - Display prayer times in the **location's wall-clock time** (`12-hour` with `ص` / `م`, respecting Arabic numerals or consistent formatting), plus optional note if the phone's timezone differs from the GPS location's timezone.
  - Countdown never displays negative values (`00:00:00` immediately advances to the next prayer).
- **Hijri Date consistency:**
  - Uses the shared Hijri date + user Hijri offset (`±2 days`) defined in [005-hijri-milady-calendar](../005-hijri-milady-calendar/spec.md).

---

## 4. Legacy Cleanup

- Remove or migrate the unused `features/ziker/data/datasources/PrayerTimesDataSource.dart`, `PrayerTimeResponse.dart`, `PrayerTimeRepositoryImpl.dart`, `PrayerTime.dart`, `PrayerTimeRepository.dart`, `GetPrayerTimesUsecase.dart`, `PrayerTimeCubit.dart`, and `PrayerTimeState.dart` so there is **one** single source of truth for prayer times (`features/prayer_times/`).

---

## 5. Acceptance Criteria

1. Setting the phone's local clock wrong by +3 hours or -45 minutes still displays the correct prayer times, highlights the true next prayer, shows an accurate non-negative countdown, and displays the clock-drift warning banner.
2. On a DST / summer-time transition day (e.g., Egypt last Friday of April or last Thursday of October), prayer times and the post-Isha → tomorrow-Fajr countdown reflect the exact DST shift without off-by-one-hour errors.
3. Setting manual Summer Time (`+1 ساعة` or `-1 ساعة`) immediately shifts all displayed prayer times and recalculates the next-prayer countdown and persists across restarts.
4. Turning off internet after initial location sync still renders accurate prayer times for today, tomorrow, and subsequent days without error.
5. After Isha, the countdown targets **actual tomorrow's Fajr** (not `today.fajr + 24h`).
6. Legacy duplicate `PrayerTime*` files in `features/ziker/` are retired cleanly with zero broken imports.
7. Unit tests cover clock-drift offset calculation, ISO-8601 UTC parsing, DST transition nights, manual DST & minute tuning, post-Isha tomorrow Fajr, and offline fallback.
