# 004 Prayer Times Reliability: Open Questions

---

### Q1 — Trusted Time Source (HTTP Date Header vs NTP)
- **Option A (Recommended — zero extra deps):** Extract UTC from the HTTP `Date` header + Aladhan `data.date.timestamp` on every API response (plus a lightweight HEAD/GET fallback if needed).
- **Option B:** Add an `ntp` Dart package (`time.google.com` / `pool.ntp.org` UDP 123) for sub-second sync even when Aladhan isn't called. *(Note: some corporate/mobile networks block UDP 123.)*
- Should we use Option A alone, or Option B with Option A as fallback?

### Q2 — Offline Engine: Local `adhan` Math vs Monthly Aladhan Cache (or Both)
- **Option A (Recommended — Both / Hybrid):** Use Aladhan `/v1/calendar/{year}/{month}?iso8601=true` for online accuracy + monthly cache, **and** add `adhan` (`adhan_dart`) offline calculation as fallback when the cached month expires offline or when the user changes calculation method/Asr madhab offline.
- **Option B (Monthly Aladhan cache only):** Simpler (no new astronomical package), works offline for ~30 days after last sync, requires network to switch calculation method or after month rollover.

### Q3 — Manual City Selection (When GPS Permission Denied or Indoors)
Currently `PrayerTimesScreen` requires GPS (`geolocator`). Should we also allow picking a city manually (or reusing last saved coordinates) when GPS permission is denied?

### Q4 — Prayer Time Notifications & Adhan Alerts
`SettingWidget.dart` currently has `_notifyPraysSetting` commented out, and `NotificationHelper.dart` uses `tz.local` (`NotificationHelper.init()`).
- Should prayer-time notifications (reminding for post-prayer Azkar or Adhan at prayer times) be re-enabled in this spec or tracked in a follow-up spec `006-prayer-notifications`?

### Q5 — Default Calculation Authority Fallback
When offline without a previous Aladhan response, should the fallback default calculation method be **Egyptian General Authority of Survey** (matching the app's primary Egyptian audience) with automatic country mapping for KSA (Umm Al-Qura), Gulf, etc.?
