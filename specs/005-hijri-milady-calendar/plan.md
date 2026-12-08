# 005 Hijri & Milady Calendar: Technical Plan

**Spec:** [spec.md](spec.md) v1.0  
**Related:** Shares `hijriOffsetDays` setting with [004-prayer-times-reliability](../004-prayer-times-reliability/spec.md).

---

## 1. Architecture & File Layout

```
lib/features/calendar/
├── data/
│   ├── datasources/
│   │   └── calendar_settings_local_datasource.dart  # SharedPreferences: hijri_offset_days (-2..+2), primary_mode (hijri|milady)
│   └── repositories/
│       └── calendar_repository_impl.dart
├── domain/
│   ├── entities/
│   │   ├── calendar_day.dart                        # gregorianDate, hijriYear/Month/Day, isToday, isCurrentMonth, occasions
│   │   ├── hijri_date.dart                          # Pure Dart immutable HijriDate (year, month, day, monthNameAr, formattedAr)
│   │   ├── islamic_occasion.dart                    # titleAr, type (eid, fasting, occasion, hajj), optional linkedZikerType
│   │   └── calendar_mode.dart                       # enum CalendarPrimaryMode { hijri, gregorian }
│   ├── services/
│   │   ├── hijri_date_service.dart                  # Offline Umm al-Qura conversion + offset application + month grid generator
│   │   └── islamic_occasions_service.dart           # Pure Dart occasion & Sunnah fasting resolver with fiqh exclusion rules
│   └── repositories/
│       └── calendar_repository.dart
└── presentation/
    ├── bloc/
    │   ├── calendar_cubit.dart                      # Focused month, selected day, primary mode, hijri offset, converter state
    │   └── calendar_state.dart
    ├── pages/
    │   └── calendar_screen.dart                     # Today header, mode toggle, month grid, selected day card, actions (offset, converter)
    └── widgets/
        ├── calendar_today_header.dart
        ├── calendar_month_grid.dart
        ├── calendar_day_cell.dart
        ├── selected_day_details_card.dart
        ├── hijri_adjustment_sheet.dart
        └── date_converter_sheet.dart
```

---

## 2. Package Choice & Arabic Formatting

- **Hijri engine:** `hijri` (Umm al-Qura lookup table, pure Dart, zero native deps, supports `HijriCalendar.fromDate(DateTime)` and `hijriToGregorian(y, m, d)`, plus Arabic month names).
- Wrap the `hijri` package behind our own `HijriDateService` interface so the rest of the app depends only on our immutable `HijriDate` entity (easy to test or swap engines later).
- **Arabic month names (static constants — zero `intl` locale init issues):**
  - Hijri: `محرم`, `صفر`, `ربيع الأول`, `ربيع الآخر`, `جمادى الأولى`, `جمادى الآخرة`, `رجب`, `شعبان`, `رمضان`, `شوال`, `ذو القعدة`, `ذو الحجة`.
  - Milady: `يناير`, `فبراير`, `مارس`, `أبريل`, `مايو`, `يونيو`, `يوليو`, `أغسطس`, `سبتمبر`, `أكتوبر`, `نوفمبر`, `ديسمبر`.
  - Weekdays: `السبت`, `الأحد`, `الإثنين`, `الثلاثاء`, `الأربعاء`, `الخميس`, `الجمعة`.
- **Offset rule:** Applying `hijriOffsetDays` (`-2..+2`) shifts the input Gregorian date by `Duration(days: hijriOffsetDays)` before calling `fromDate` (and subtracts `hijriOffsetDays` after `hijriToGregorian`), ensuring consistent round-trip conversion across month/year boundaries!

---

## 3. Integration with Existing Screens

1. **`CategoryScreen`:** Add **"التقويم"** card (`Icons.calendar_month`) navigating to `CalendarScreen`.
2. **`PrayerTimesScreen`:** Inject `HijriDateService` + `CalendarRepository.getHijriOffset()` so the Hijri date shown in `_NextPrayerCard` applies the user's saved Hijri adjustment consistently (even offline when Aladhan isn't called).
3. **Contextual link to Hajj/Omra:** When an occasion has `linkedZikerType` (e.g., `8–13 Dhul-Hijjah` → `type: 3` دليل الحج), `SelectedDayDetailsCard` offers a subtle button opening `MainScreen(type: 3)`.

---

## 4. Work Packages

- **WP1 — Domain Entities & Pure Services (`HijriDateService`, `IslamicOccasionsService`):**
  - Add `hijri` dependency, build `HijriDate`, `CalendarDay`, `IslamicOccasion`, `HijriDateService`, and `IslamicOccasionsService`.
  - Comprehensive unit tests for conversion, offset round-trip, month grid generation (both Hijri-primary and Milady-primary), and fiqh occasion rules.
- **WP2 — Persistence & `CalendarCubit`:**
  - Persist `hijriOffsetDays` and `CalendarPrimaryMode` in `SharedPreferences`.
  - Register in `lib/injection_container.dart`.
  - Build `CalendarCubit` with month navigation, mode toggle, day selection, jump-to-today, and offset update.
- **WP3 — Calendar UI, Adjustment Sheet & Converter Sheet:**
  - Build `CalendarScreen` and modular widgets (`CalendarTodayHeader`, `CalendarMonthGrid`, `CalendarDayCell`, `SelectedDayDetailsCard`, `HijriAdjustmentSheet`, `DateConverterSheet`).
  - Wire **"التقويم"** card in `CategoryScreen`.
- **WP4 — Sync with `PrayerTimesScreen` & Tests:**
  - Sync `PrayerTimesScreen` Hijri header with `HijriDateService` + shared offset.
  - Add Cubit & widget tests.
