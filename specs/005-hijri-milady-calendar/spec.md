# Feature Specification: Hijri & Milady Calendar (التقويم الهجري والميلادي)

**Product:** Sahih Azkar (صحيح الأذكار)  
**Module:** Calendar — Dual Hijri (هجري) & Milady / Gregorian (ميلادي) Calendar  
**Document Type:** Functional & Technical Specification  
**Version:** 1.0 — Draft  
**Status:** Drafted on 2026-12-08. Open questions Q1–Q4 in [open-questions.md](open-questions.md).  
**Work docs:** [open-questions.md](open-questions.md) · [plan.md](plan.md) · [tasks.md](tasks.md)

---

## 1. Purpose

Provide an offline-first Arabic calendar module displaying both **Hijri (هجري)** and **Milady / Gregorian (ميلادي)** dates together, allowing users to switch primary calendar views, adjust the Hijri date by `±2` days for local moon-sighting (`رؤية الهلال`), convert between Hijri and Milady dates, and see key Islamic occasions and Sunnah fasting days.

---

## 2. Scope

### In scope
- Home grid entry card **"التقويم"** (Calendar) on `CategoryScreen`.
- **Today Summary Header:**
  - Current weekday in Arabic (e.g. `الثلاثاء`)
  - Full Hijri date (e.g. `٢٨ جمادى الآخرة ١٤٤٨ هـ`)
  - Full Milady date in Arabic (e.g. `٨ ديسمبر ٢٠٢٦ م`)
  - Quick **"اليوم"** (Jump to Today) button whenever browsing another month/year
- **Dual Monthly Calendar Grid (RTL, Week starting Saturday or Sunday — see Q2):**
  - Mode toggle: **هجري** (Hijri-primary month grid, each cell shows big Hijri day + small Milady day) vs **ميلادي** (Milady-primary month grid, each cell shows big Milady day + small Hijri day).
  - Month header shows the primary month/year plus the corresponding overlapping secondary month(s) (e.g. `رمضان ١٤٤٨ هـ` with subtitle `فبراير – مارس ٢٠٢٧ م`).
  - Previous / Next month arrows + swipe navigation + quick Month/Year picker dialog.
  - Visual distinction for:
    - **Today** (filled `AppColors.primary` circle)
    - **Selected day** (outlined `AppColors.secondary` highlight)
    - **Islamic occasions & Sunnah days** (subtle colored dot indicator)
- **Selected Day Details Card (below the grid):**
  - Full Arabic Hijri date & full Arabic Milady date for the tapped day.
  - Lists any **Islamic occasion** or **Sunnah fasting day** on that date (e.g., `الأيام البيض`, `الإثنين / الخميس`, `بداية رمضان`, `يوم عرفة`, `عيد الفطر`, `عيد الأضحى`, `عاشوراء`).
  - Optional contextual shortcut buttons into existing Azkar modules when relevant (e.g., tapping a Dhul-Hijjah day shows a quick shortcut to **دليل الحج**).
- **Hijri Adjustment (`تعديل التاريخ الهجري`: `-2`, `-1`, `0`, `+1`, `+2` days):**
  - Persisted in `SharedPreferences`.
  - Shared single source of truth with `PrayerTimesScreen` so the Hijri date never disagrees across screens!
- **Hijri ↔ Milady Date Converter (Tab or Bottom Sheet):**
  - Convert any Milady date → Hijri date (with weekday) and any Hijri date → Milady date, fully offline.
- **100% Offline Operation:**
  - Uses Umm al-Qura calendar calculation locally — zero network calls required.
  - Uses `TimeSyncService.trustedNowUtc` (from Spec 004 when available, falling back to `DateTime.now()`) for determining "Today".

### Out of scope (for v1.0)
- Syncing with Google Calendar / Apple Calendar personal events.
- User-created custom calendar events or alarms (occasion reminder notifications tracked in Q3).

---

## 3. Islamic Occasions & Sunnah Days Catalog

Highlighted automatically on the calendar grid (based on adjusted Hijri date):

| Hijri Date | Arabic Label | Type |
|---|---|---|
| `1 Muharram` | رأس السنة الهجرية | Occasion |
| `9–10 Muharram` | تاسوعاء وعاشوراء | Sunnah Fasting |
| `1 Ramadan` | غرة شهر رمضان المبارك | Occasion |
| `21, 23, 25, 27, 29 Ramadan` | الليالي الوترية من العشر الأواخر | Occasion |
| `1 Shawwal` | عيد الفطر المبارك | Eid |
| `1–9 Dhul-Hijjah` | العشر الأوائل من ذي الحجة | Occasion |
| `8 Dhul-Hijjah` | يوم التروية | Hajj / Occasion |
| `9 Dhul-Hijjah` | يوم عرفة | Sunnah Fasting / Hajj |
| `10 Dhul-Hijjah` | عيد الأضحى المبارك | Eid |
| `11–13 Dhul-Hijjah` | أيام التشريق | Occasion |
| `13, 14, 15` (every month except 13 Dhul-Hijjah) | الأيام البيض | Sunnah Fasting |
| Every Monday & Thursday (except Eid & Tashreeq days) | صيام الإثنين والخميس | Sunnah Fasting |

*(Note: 13 Dhul-Hijjah is excluded from White Days fasting, and Eid al-Fitr / Eid al-Adha / Tashreeq days are excluded from Monday/Thursday fasting per authentic fiqh rules!)*

---

## 4. Acceptance Criteria

1. Calendar opens instantly offline and highlights Today with accurate Hijri and Milady dates.
2. Toggling between **هجري** and **ميلادي** primary modes re-renders the month grid cleanly in RTL with both day numbers visible in every cell.
3. Changing the Hijri offset (`-2` to `+2`) immediately shifts all Hijri dates on the grid, header, converter, and `PrayerTimesScreen`, and persists across app restarts.
4. Date Converter accurately converts dates in both directions (Hijri → Milady and Milady → Hijri) and handles invalid dates (e.g., 30th of a 29-day Hijri month or Feb 29 on non-leap years) gracefully without crashing.
5. White Days (`13, 14, 15` excluding `13 Dhul-Hijjah`), Mondays/Thursdays (excluding Eid & Tashreeq days), Ramadan, Arafah, Eids, and Ashura are accurately highlighted.
6. All numbers use consistent Arabic formatting and respect RTL directionality.
7. Unit tests cover Hijri↔Milady conversions, ±2 day adjustment, month length boundaries (29 vs 30 days), and Islamic occasions / fiqh exclusion rules.
