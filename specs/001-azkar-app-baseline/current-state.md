# 001 Sahih Azkar: Current State in Code

**Snapshot:** 2026-12-08, branch `feature/prayer-times-category` @ `c76f333` (main @ `69cfd32`)  
**Repo:** `~/StudioProjects/Azkar-Flutter` (paths below are relative to `lib/`)  
**Package:** `sahih_azkar` (Flutter SDK `>=3.9.0 <4.0.0`, FVM note in `main.dart`: `3.38.0`)

This document summarizes the current implementation of the Sahih Azkar Flutter application so upcoming features (Books, Book Search, Reliable Prayer Times, Hijri/Milady Calendar) build cleanly on existing patterns without accidental rewrites or regressions.

---

## 1. App Entry, Navigation & Global Setup

- **Entrypoint:** `main.dart` wraps the app in RTL `Directionality`, initializes `NotificationHelper.init()` and GetIt DI (`injection_container.dart`), and provides two app-wide BLoCs:
  - `AzkarBloc` (immediately fires `GetAllAzkarTitlesEvent`)
  - `SettingBloc` (immediately fires `GetOldSettingEvent`)
- **Launch flow:** `SplashScreen` (3-second timer) → `CategoryScreen` (2-column home grid + navigation `DrawerWidget` + AppBar search button).
- **Routing:** Direct `Navigator.push(MaterialPageRoute(...))` throughout (no centralized named route table yet).
- **Theme & Colors:** `core/app_theme.dart` + `core/colors.dart` — light theme, Dark Teal primary (`#00695C`), Teal light (`#009688`), Warm Orange secondary (`#FFB74D`), Light Gray background (`#F5F5F5`).
- **Bundled Fonts (`pubspec.yaml`):**
  - `scheherazade` & `scheherazade-medium` — primary Arabic religious/hadith/Quran text (supports Unicode Islamic ligatures `\uFD41..\uFDFD`)
  - `amiri` — bundled serif font
  - `typesetting` — decorative calligraphy in `DrawerWidget` header (`"ۛ ּڝــحۡــۑْۧــحۡ اﻷذڪــٰٱڕ"`)
  - `alfont` — display headings (`SplashScreen`, `AboutScreen`, `MyWillScreen`)

---

## 2. Modules Overview

### 2.1 Home Grid (`CategoryScreen`)

`CategoryScreen` displays a 2-column grid of 6 cards plus a search action in the AppBar and a side drawer:

| # | Card Title | Route / Screen | Type ID | Backing Module |
|---|---|---|---|---|
| 1 | الأذكار اليومية (Daily Azkar) | `MainScreen(type: 1)` | `1` | `features/ziker` |
| 2 | القراءة في الصلوات (Salawat Readings) | `MainScreen(type: 2)` | `2` | `features/ziker` |
| 3 | دليل الحج (Elhaj Guide) | `MainScreen(type: 3)` | `3` | `features/ziker` |
| 4 | دليل العمرة (Omra Guide) | `MainScreen(type: 4)` | `4` | `features/ziker` |
| 5 | المسبحة (Mesbaha / Electronic Tasbeeh) | `TasbeehScreen` | — | `features/ziker` |
| 6 | مواقيت الصلاة (Prayer Times) | `PrayerTimesScreen` | — | `features/prayer_times` |

### 2.2 Azkar, Salawat, Elhaj & Omra (`features/ziker`)

All four content categories share the same presentation flow:
1. `MainScreen(type)` selects the matching list from `LoadedAzkarState` (`azkarWithoutPray`, `pryaAzkar`, `haijAzkar`, `omraAzkar`) and renders `AzkarListWidget` (`TitlesListPageWidget.dart`).
2. Items flagged `isEmportant == true` (key Hajj/Omra rites: IDs 47, 49, 52, 53, 54, 61, 62, 64) are visually highlighted with `AppColors.drawerBg5` background and centered text.
3. Tapping a title navigates to `ZikerScreen(zikerTitle, type, initialPage)` → `ZikerPageWidget`:
   - Horizontal `PageView.builder` over `ziker.arr` (`List<Hadith>`).
   - Tapping anywhere on the page or the bottom circular counter increments `hadith.state` toward `hadith.no_repeat`, with optional click sound (`audioplayers` + `assets/audio/light_button.mp3`), vibration pattern on completion (`vibration`), auto-advance to next page (`setting.transfer`), and completion popup (`CustomPopUp`) on the last hadith.
   - When `ziker.hasCounter == false` (ID 6 "من جوامع الدعاء من الصحيحين" and all 11 Salawat items IDs 25–35), the bottom counter row is hidden.
   - When `hadith.hasQuranReference == true`, a **"قراءة الآيات في القرآن"** button opens `NewPartQuranScreen`.

### 2.3 Mesbaha / Tasbeeh (`TasbeehScreen`)

- Files: `pages/TasbeehScreen.dart`, `bloc/tasbeeh/{TasbeehCubit,TasbeehState}.dart`, `widgets/TasbeehPageWidget/{TasbeehContent,TasbeehCounterButton}.dart`.
- Full-screen tap target increments an in-memory integer counter (`TasbeehCubit`) with `HapticFeedback.lightImpact()`.
- AppBar refresh icon resets count to `0`.
- **Note:** Count is not persisted across screen exits or app restarts.

### 2.4 Prayer Times (`features/prayer_times` + legacy `features/ziker`)

There are currently **two** prayer-times implementations in the repo:
1. **Active feature (`features/prayer_times/`, added in commit `c76f333`):**
   - `LocationUtils.getCurrentPosition()` (`geolocator`) + `LocationUtils.getPlaceName()` (`geocoding`).
   - Calls Aladhan `GET https://api.aladhan.com/v1/timings/{dd-MM-yyyy}?latitude=...&longitude=...` (no `method` param — relies on Aladhan's auto-selected authority and timezone from coordinates).
   - Caches raw JSON + day key + place name for **one day only** in `SharedPreferences` (`prayer_times_cache_json`, `prayer_times_cache_day`, `prayer_times_cache_place`).
   - `DailyPrayerTimesModel` parses 6 slots (`Fajr`, `Sunrise`, `Dhuhr`, `Asr`, `Maghrib`, `Isha`), `hijriDate`, `gregorianDate`, and `methodName`.
   - `PrayerTimesScreen` runs a 1-second `Timer.periodic` against `DateTime.now()` to display next-prayer countdown and highlight the upcoming prayer.
   - **Limitations (addressed in Spec 004):** Relies solely on device `DateTime.now()` (breaks if local device clock is wrong), strips timezone info when parsing `"HH:mm"` into local `DateTime(...)` (vulnerable to DST / summer time and timezone mismatches), approximates post-Isha Fajr from today's Fajr, caches only 1 day, and has no offline astronomical fallback or manual DST/minute adjustment.
2. **Legacy feature (`features/ziker/.../PrayerTime*`):**
   - Calls `http://api.aladhan.com/v1/timingsByCity?city=...&country=...`.
   - Used only by commented-out prayer-notification sections in `SettingWidget.dart` and `NotificationHelper.updatePrayersTime()`.

### 2.5 Drawer & Supporting Screens

- **Settings (`SettingScreen` / `SettingWidget` / `SettingBloc`):** Font size (`Small` 20, `Median` 22, `Large` 24), counter behavior (`transfer`, `vibrate`, `noisy`), daily notification toggles & time pickers (Wake up, Sleep, Morning, Evening; prayer-time notifications currently commented out in `SettingWidget`). Persisted as JSON in `SharedPreferences` key `CACHED_SETTING`.
- **About (`AboutScreen`):** Attribution to Sheikh Dr. Waleed Al-Rifaee + Facebook link (`url_launcher`).
- **My Will (`MyWillScreen`):** Full static Arabic Islamic will template (`هذه وصيتي`) scaled by `SettingBloc` font size.
- **Web Portal (`lib/web/` + `assets/data/project_data.json`):** Separate web entrypoint (`lib/web/main_web.dart`) displaying the Sheikh's author profile, 10 books (`BookEntity` with `coverImage` and external Telegram/Alukah `downloadUrl`), 2 apps, 6 articles, and 4 social links. Not wired into the mobile app navigation.

---

## 3. Data Module Approach

### 3.1 Architecture & DI

Clean Architecture per feature (`data` / `domain` / `presentation`) wired via `GetIt` in `lib/injection_container.dart`:

| Feature | Datasource | Repository | Result Wrapper | State Management |
|---|---|---|---|---|
| Azkar / Salawat / Hajj / Omra | `ZikerLocalDataSourceImpl` (in-memory Dart list) | `Zikerrepositoryimpl` | `dartz` `Either<Failure, List<Ziker>>` | `AzkarBloc` (`Bloc`) |
| Settings | `SettingDataSourceImpl` (`SharedPreferences` JSON) | `SettingRepositoryImpl` | `Either<Failure, Setting/Unit>` | `SettingBloc` (`Bloc`) |
| Search | Consumes `LoadedAzkarState` directly | None | Direct `SearchState` | `SearchCubit` (`Cubit`) |
| Tasbeeh | In-memory | None | Direct `TasbeehState` | `TasbeehCubit` (`Cubit`) |
| Prayer Times (active) | `PrayerTimesByLocationDataSourceImpl` (`http` + `SharedPreferences`) | `LocationPrayerTimesRepositoryImpl` | `NetworkState<DailyPrayerTimes>` | `PrayerTimesScreenCubit` (`Cubit`) |
| Prayer Times (legacy) | `PrayerTimesRemoteDataSourceImpl` (`http`) | `PrayerTimeRepositoryImpl` | `NetworkState<PrayerTime>` | `PrayerTimesCubit` (`Cubit`) |

### 3.2 Hardcoded Ziker Catalog & Index Partitioning

All 72 Azkar topics live in a single Dart method `ZikerLocalDataSourceImpl._getZikerList()` (`ZikerLocalDataSource.dart`, 2,414 lines). Modules are constructed by filtering this master list with static ID arrays:

| Module | ID Ranges / Composition | Count |
|---|---|---|
| Daily Azkar (`azkarIndexList`, type 1) | `1..24`, `36..46` (start travel), `65..72` (end travel) | 43 |
| Salawat Readings (`prayIndexList`, type 2) | `25..35` (all `hasCounter: false`) | 11 |
| Omra Guide (`omraIndexList`, type 4) | `36..46` + `48..60` + `65..72` | 32 |
| Hajj Guide (`haijIndexList`, type 3) | `47` + `omraIndexList` + `61..64` | 37 |

**Key design detail:** Travel azkar (`36..46` and `65..72`) are intentionally shared across Daily Azkar, Omra, and Hajj without duplicating text; `SearchCubit` deduplicates them by `ziker.id` so each appears once in search results.

### 3.3 Core Entities

- **`Ziker` (`domain/entities/Ziker.dart`):** `id`, `name`, `arr` (`List<Hadith>`), `isEmportant` (`bool`), `hasCounter` (`bool`, default `true`).
- **`Hadith` (`domain/entities/Hadith.dart`):** `id`, `matn`, `isnad`, `no_repeat`, mutable `state` (current tap count), `hasTitle` (`bool`), `quranReferences` (`List<QuranReference>?`).
- **`QuranReference` (`domain/entities/Hadith.dart`):** `surahNumber`, `startAyah`, `endAyah`. Currently 47 hadiths carry Quran references, and 37 hadiths set `hasTitle: true`.

---

## 4. String Handling at UI (References & Moshaf Display)

### 4.1 Footnote / Reference Superscripts (`SpansTextWidget`)

- **File:** `features/ziker/presentation/widgets/ZikerPageWidget/SpansTextWidget.dart`
- **Mechanism:** Runs `RegExp(r'\((\d+)\)')` across the input string (used for Ziker titles, Hadith titles, and Hadith matn):
  - Plain segments are converted with `.replaceArabicNumbers()` and added as `TextSpan`.
  - Matched `(n)` tokens become inline `WidgetSpan` superscripts shifted upward (`Transform.translate(offset: Offset(0, -5))`), sized at `style.fontSize! * 0.6`, tinted with `referenceColor ?? Colors.blue` (white inside the teal title banner, blue inside hadith body).
  - These `(1)`, `(2)` markers correspond to numbered footnotes in `hadith.isnad` below the dashed divider (`DashedLinePainter`).
- **Stripping in lists & search:** `String.removeNumberInParentheses()` (`core/utils/Utils.dart`) strips `r'\(\d+\)'` before displaying titles in `TitlesListPageWidget` and before indexing text in `SearchCubit`, so footnote numbers don't clutter titles or pollute search snippets.

### 4.2 Arabic Numerals, Repetition Words & Hadith Title Splitting

- **`ArabicNumberReplacement.replaceArabicNumbers()` (`core/utils/Utils.dart`):** Converts ASCII digits `0–9` to Eastern Arabic numerals `٠–٩` and replaces `AM`/`PM` with `صباحاً`/`مسائاً` (note typo `مسائاً` vs standard `مساءً`).
- **`ReplaceArabicString.replaceArabicString()` (`core/utils/Utils.dart`):** Maps integer `no_repeat` values (`1, 2, 3, 7, 10, 33, 34, 100`) to Arabic phrases (`مرة واحدة`, `مرتان`, `ثلاث مرات`, ..., `مئة مرة`).
- **Hadith Title Splitting (`Hadith.dart`):** When `hasTitle == true`, `matn` encodes both title and body separated by `\n`:
  - `hadith.title` → `matn.split('\n').first` (rendered centered & bold in `scheherazade`)
  - `hadith.content` → remaining lines joined by `\n` (rendered in `scheherazade-medium`)

### 4.3 Moshaf / Targeted Quran Display (`NewPartQuranScreen`)

- **File:** `features/quran/presentation/pages/NewPartQuranScreen.dart`
- **Trigger:** Shown via **"قراءة الآيات في القرآن"** button in `ZikerPageWidget` whenever `hadith.hasQuranReference` is true.
- **Data source:** `package:quran` (`^1.4.1`) — offline bundled Quran text (`quran.getVerse(surah, ayah)`, `quran.getSurahNameArabic(surah)`).
- **Focused rendering:** Displays only the exact referenced `startAyah..endAyah` ranges (supporting multiple `QuranReference` entries in one hadith, e.g. Al-Ikhlas + Al-Falaq + An-Nas in Morning Azkar), rather than forcing the user to browse a full Mushaf page.
- **Basmala handling:** `package:quran` concatenates Basmala (`quran.getVerse(1, 1)`) onto the beginning of Ayah 1 for every surah except Al-Fatiha (1) and At-Tawbah (9). `NewPartQuranScreen` strips `_bismillahPrefix` from Ayah 1 and renders it separately in a centered `_BismillahHeader` when `startAyah == 1 && surahNumber != 1 && surahNumber != 9`.
- **Ayah-end ornament (`_AyahEndMarker`):** Because `scheherazade-medium` lacks glyph shaping to nest numerals inside `۝`, `_AyahEndMarker` uses a `Stack` placing the Eastern Arabic ayah number (`fontSize * 0.4`, bold) centered on top of the `۝` ornament (`fontSize * 1.3`).

---

## 5. Searching (`SearchCubit` & `SearchScreen`)

- **Files:** `core/utils/ArabicNormalizer.dart`, `features/ziker/presentation/bloc/search/{SearchCubit,SearchState}.dart`, `features/ziker/presentation/pages/SearchScreen.dart`.
- **Arabic Normalization (`ArabicNormalizer.normalizeWithMap`):**
  - Strips: Harakat/tashkeel (`U+064B..U+065F`), superscript alef (`U+0670`), tatweel (`U+0640`), Quranic annotation marks (`U+06D6..U+06ED`), and zero-width/directional marks (`U+200B..U+200F`).
  - Normalizes letter variants: `أ / إ / آ / ٱ → ا`, `ى / ئ → ي`, `ؤ → و`, `ة → ه`.
  - Collapses repeated whitespace and trims edges.
  - Maintains `List<int> originalIndex` mapping every normalized character index back to its exact index in the original vocalized text.
- **Index Construction (`SearchCubit.buildIndex`):**
  - Built once when `SearchScreen` opens from `LoadedAzkarState` across types `1..4`.
  - Deduplicates Zikers by `ziker.id` (first type wins).
  - Strips `(n)` reference markers before normalizing and indexing three field types: `zikerTitle`, `hadithTitle` (when `hasTitle`), and `hadithContent`. (`isnad` is currently not indexed.)
- **Query Execution & Ranking:**
  - Debounced by `300ms`; minimum `2` normalized characters (`SearchQueryTooShortState`).
  - Substring match (`indexOf`) scanned in strict priority order: `zikerTitle` → `hadithTitle` → `hadithContent`.
  - Per-hadith deduplication (`'${ziker.id}-$hadithIndex'`): if a hadith matches in both its title and content, only the higher-priority title match is shown.
  - **Tashkeel-safe highlight:** Maps `matchStart` and `matchEnd` back to original indices via `originalIndex`, then extends `matchEnd` across any trailing ignored diacritics so the highlight never cuts off a letter's harakah.
- **UI Presentation (`SearchScreen`):**
  - Grouped sections with counts in Eastern Arabic digits, colored field badge chip, category label (`getTitle(result.type)`), highlighted match (`AppColors.secondary`), and smart snippet windowing (`40` chars before, `100` chars after, snapped to word boundaries) for `hadithContent`.
  - Tapping a result dismisses the keyboard and opens `ZikerScreen(zikerTitle, type, initialPage: result.hadithIndex)`.

---

## 6. Known Gaps & Technical Debt Observed in Code

| # | Area | Finding | Location |
|---|---|---|---|
| G1 | Home UI | `CategoryScreen` swaps the Hajj and Omra card images: `getTitle(3)` (دليل الحج) uses `omra.jpg` and `getTitle(4)` (دليل العمرة) uses `haij.jpg`. | `CategoryScreen.dart:112-139` |
| G2 | Moshaf Font Size | `NewPartQuranScreen` hardcodes `FontSize.Median` instead of reading the user's selected font size from `SettingBloc`. | `NewPartQuranScreen.dart:25` |
| G3 | Entity Mutability | `Hadith.state` is a mutable field mutated directly inside `ZikerPageWidget._increaseCounter()`, breaking `Equatable` immutability and persisting counts in memory across visits until reload. | `Hadith.dart:23`, `ZikerPageWidget.dart:227` |
| G4 | Legacy Prayer Code | Unused `PrayerTime*` datasource/repo/cubit remain in `features/ziker/` alongside the new `features/prayer_times/` module; notification prayer sync in `SettingWidget` is commented out. | `features/ziker/.../PrayerTime*`, `SettingWidget.dart:72` |
| G5 | Prayer Times Reliability | Active `PrayerTimesScreen` trusts device `DateTime.now()`, discards timezone/DST metadata when parsing `"HH:mm"`, caches only 1 day, and approximates tomorrow's Fajr after Isha. | `DailyPrayerTimesModel.dart:44`, `PrayerTimesScreen.dart:137` |
| G6 | Arabic Typo | `replaceArabicNumbers()` maps `"PM"` to `"مسائاً"` instead of `"مساءً"`. | `core/utils/Utils.dart:55` |
| G7 | Automated Tests | Only the default starter `test/widget_test.dart` exists; no unit/BLoC/widget tests for `ArabicNormalizer`, `SearchCubit`, `SpansTextWidget`, `ZikerLocalDataSource`, or `PrayerTimes`. | `test/` |
| G8 | Stale AI Rules | `lib/AI_RULES.md` was copied from another project (`talentlink`) and references `lib/src/` paths and packages (`dio`, `drift`, `S.of(context)`) not used in this repo. | `lib/AI_RULES.md` |
