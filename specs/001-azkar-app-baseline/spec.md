# Baseline Specification: Sahih Azkar (صحيح الأذكار)

**Product:** Sahih Azkar (صحيح الأذكار) — Mobile Islamic Companion App  
**Author / Content Source:** Sheikh Dr. Waleed bin Ameen Al-Rifaee  
**Document Type:** Product & Architecture Baseline Specification  
**Version:** 1.0 — Baseline  
**Status:** Captures implemented v1.x behavior as of 2026-12-08 and establishes shared constraints for all upcoming modules (002–005).  
**Related:** [current-state.md](current-state.md) · [NEXT.md](NEXT.md)

---

## 1. Purpose

Sahih Azkar delivers verified Prophetic Azkar, prayer recitations, Hajj and Omra guides, an electronic Tasbeeh counter, accurate prayer times, and Islamic knowledge resources (books and audio/video lessons) in a clean, RTL-first Arabic Flutter app that works reliably offline wherever possible.

---

## 2. Core Modules (Current Baseline)

1. **Daily Azkar (`الأذكار اليومية`):** Morning, evening, waking, sleep, post-prayer, mosque, travel, food, funeral, and supplication azkar with repetition counters, isnad footnotes, and optional Quran verse links.
2. **Salawat Readings (`القراءة في الصلوات`):** Verified Prophetic surah/ayah recitations across daily, Friday, Witr, Eid, Eclipse, and Istisqa prayers (reader mode without repetition counter, linked directly to Quranic ayat).
3. **Elhaj Guide (`دليل الحج`):** Step-by-step pilgrimage rites (highlighting primary pillars/days), travel supplications, and Madinah virtues/alerts.
4. **Omra Guide (`دليل العمرة`):** Step-by-step Omra rites, travel supplications, and Madinah guidance sharing common travel items with Daily Azkar and Hajj.
5. **Mesbaha (`المسبحة`):** Full-screen tap Tasbeeh counter with haptic feedback and reset.
6. **Global Search (`البحث`):** Diacritic-insensitive Arabic search across Ziker titles, Hadith titles, and Hadith content with tashkeel-preserving highlighting and deep-link navigation.
7. **Prayer Times (`مواقيت الصلاة`):** Location-based daily prayer times and countdown to the next prayer (to be hardened in [004-prayer-times-reliability](../004-prayer-times-reliability/spec.md)).
8. **Settings & Static Guides:** Font size (`Small`/`Median`/`Large`), counter sound/vibration/auto-advance, daily reminder notifications, About, and Islamic Will (`وصيتي`).

---

## 3. Shared Product & Technical Constraints (Apply to All New Specs 002–005)

### 3.1 Language, Directionality & Typography
- Primary UI language is **Arabic (RTL)**; all screens wrap or inherit `TextDirection.rtl`.
- Religious Arabic prose (Hadith matn, Quranic verses, book scholarly text) uses `scheherazade-medium` / `scheherazade` with comfortable line height (`>= 1.6`).
- User font-size preference from `SettingBloc` (`Small` 20 / `Median` 22 / `Large` 24) must be respected across all reading screens (including `NewPartQuranScreen` and the upcoming Books reader).
- Inline footnote references `(1)`, `(2)` use `SpansTextWidget` superscripts in reading views and are stripped via `removeNumberInParentheses()` in list rows and search indexes.

### 3.2 Architecture & State Management
- Feature-first Clean Architecture under `lib/features/<feature_name>/{data,domain,presentation}/`.
- State management via `flutter_bloc` (`Cubit` or `Bloc` with `Equatable` immutable states). Never mutate entity fields in place inside widgets.
- Dependency injection registered centrally in `lib/injection_container.dart` (`get_it`).
- Never let uncaught exceptions escape a repository into UI widgets; return typed failure/result states with user-facing Arabic messages.

### 3.3 Offline-First & Resilience
- Core Azkar, Quran references, Tasbeeh, Hijri/Milady Calendar, and previously cached Prayer Times & Book metadata must remain usable offline.
- Remote features (Books media/catalog, Prayer Times sync) must clearly distinguish loading, offline-cached, empty, and error states with retry actions.

### 3.4 Search Consistency
- All Arabic search across the app must reuse `ArabicNormalizer.normalizeWithMap` so diacritics, hamza forms, alef maqsura, and ta marbuta match consistently with tashkeel-preserving highlights.

### 3.5 Verification Baseline
- Every new feature (002–005) must include unit tests for domain/data logic and Cubit tests for state transitions, and pass `flutter analyze` and `flutter test` before closing tasks.

---

## 4. Roadmap (Next Features)

| Order | Spec | Goal |
|---|---|---|
| 1 | [004 Prayer Times Reliability](../004-prayer-times-reliability/spec.md) | Fix wrong local clock & summer time (DST) issues, add offline calculation/caching & manual adjustments, clean up legacy duplicate code. |
| 2 | [005 Hijri & Milady Calendar](../005-hijri-milady-calendar/spec.md) | Add dual Hijri/Milady calendar, ±2 day adjustment, date converter, and Islamic occasions synced with Prayer Times. |
| 3 | [002 Books Module](../002-books-module/spec.md) | Add Books → optional Volumes (`مجلدات`) → Sessions (`دروس`) with server-linked audio/video playback in-app. |
| 4 | [003 Search Books](../003-search-books/spec.md) | Extend unified Search (`SearchCubit` / `SearchScreen`) to search Books, Volumes, and Sessions alongside Azkar. |
| — | Baseline Cleanup | Fix known baseline bugs G1–G3 and G6 (Hajj/Omra swapped images, `NewPartQuranScreen` font size, mutable `Hadith.state`, `"مساءً"` typo). |
