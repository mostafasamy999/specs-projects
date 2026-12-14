# Feature Specification: New UI Redesign — "Living Timeline" (المِحراب الحي)

**Product:** Sahih Azkar (صحيح الأذكار)  
**Module:** Whole presentation layer + AI rules & UI skill  
**Document Type:** Functional & Technical Specification  
**Version:** 1.0 — Draft  
**Status:** Drafted on 2026-12-14 against `c76f333`. Design decisions D1–D8 resolved in [open-questions.md](open-questions.md).  
**Design source:** [prototypes/sahih-azkar-paradigms.html](../prototypes/sahih-azkar-paradigms.html) — **Paradigm A** (copy of `~/StudioProjects/Prtofolio/pages/sahih-azkar-paradigms.html`)  
**Work docs:** [open-questions.md](open-questions.md) · [plan.md](plan.md) · [tasks.md](tasks.md)

---

## 1. Purpose & Problem Statement

The current UI (`CategoryScreen` 2-column grid → `MainScreen` → `ZikerScreen`, teal theme `#00695C`, drawer navigation) is dated and is not built for the modules coming next (002 Books, 004 Prayer reliability, 005 Calendar). It also carries debt (G1 swapped images, G2 hardcoded Quran font, G3 mutable `Hadith.state`, G8 stale AI rules).

This feature:
1. **Removes the whole old presentation layer** (pages + widgets + old theme) while **keeping the data & domain layers and the BLoCs/Cubits**.
2. **Writes new AI rules** (`CLAUDE.md`) and a **`flutter-ui` skill** so every later UI task (in this spec and in 002–005) produces consistent code.
3. **Rebuilds the app UI** using **Paradigm A — المحراب الحي (Living Timeline)**: a time-aware home that changes with the time of day instead of a static grid of buttons.

### Why Paradigm A (decision D1)
| Criterion | A — Living Timeline | B — Scholar's Study | C — Journey & Precision |
|---|---|---|---|
| Matches daily-use behaviour (open app → recite current wird) | ✅ core idea | ➖ search-first | ➖ Hajj-first (seasonal) |
| Brand continuity (green, already `#0F5132` in prototype + store assets) | ✅ | ❌ navy | ❌ dark/gold |
| Works with current data before 002/004/005 land | ✅ (azkar, prayer, mesbaha) | ➖ needs books | ➖ needs 004/005 |
| Bottom nav covers existing modules | ✅ اليوم · المكتبة · المسبحة · المواقيت · التقويم | ➖ | ➖ |

Paradigm C's night palette is reused as the **dark theme** of A (D2). Paradigm B's search UX patterns (scope chips, highlighted snippets) are reused inside A's search screen.

---

## 2. Scope

### In scope (v1.0 of the redesign)
| # | Screen (prototype id) | Backed by (existing) |
|---|---|---|
| S1 | Splash (simplified, ≤ 1 s, no fixed 3 s timer) | — |
| S2 | App shell + bottom nav (5 tabs) | — |
| S3 | **Home / اليوم** (`home`) | `AzkarBloc`, `PrayerTimesScreenCubit`, new `ZikerProgressCubit` |
| S4 | **Library / المكتبة** (`catalog`) — Azkar · Salawat · Hajj · Omra groups | `AzkarBloc` |
| S5 | **Ziker detail** (`ziker-detail`) — counter, footnote chips, Quran refs | `AzkarBloc`, `SettingBloc`, `ZikerProgressCubit` |
| S6 | **Search** (`search`) — scope chips, tashkeel-safe highlight | `SearchCubit` |
| S7 | **Mesbaha / المسبحة** (`mesbaha`) — phrases, target 33, blind mode | `TasbeehCubit` (extended) |
| S8 | **Prayer / المواقيت** (`prayer`) | `PrayerTimesScreenCubit` |
| S9 | **Journey entry / الحج والعمرة** (`journey`) — v1 = ordered rites list for Hajj & Omra | `AzkarBloc` |
| S10 | Settings sheet (reading scale, sound, vibration, auto-advance, reminders, theme) | `SettingBloc` |
| S11 | **Will / وصيتي** (`will`) and **About** (`about`) | static |
| S12 | Quran reader sheet (from Quran references) | `quran` package |

### Out of scope here (owned by other specs, slots reserved behind feature flags — D6)
| Slot in design | Owner spec | Behaviour until owner lands |
|---|---|---|
| `calendar` tab, Hijri date in home header, fasting badge | [005](../005-hijri-milady-calendar/spec.md) | Tab hidden (4-tab nav). Header shows Gregorian date only. |
| Clock-drift banner, "حساب UTC دقيق", tomorrow-Fajr label | [004](../004-prayer-times-reliability/spec.md) | Banner hidden; countdown uses current cubit. |
| "متابعة الاستماع" card, `books`, `book-detail`, `session`, sheikh-commentary link | [002](../002-books-module/spec.md) | Cards/links hidden. |
| Books scope in search | [003](../003-search-books/spec.md) | Scope chip hidden. |
| Web portfolio (`lib/web/`) | — | Untouched. |

---

## 3. Functional Requirements

### FR-1 Home / اليوم (Living Timeline)
1. **Top bar:** weekday + date (Hijri when 005 ships), app title, search button → S6, bell button → settings sheet (reminders section).
2. **Next-prayer hero card:** city, next prayer name, adhan time (12h Arabic), remaining `-Xس Yد` countdown updating every minute; tap → S8. Loading / no-permission / offline-error states have their own compact variants (never an empty card).
3. **"ورد الوقت الآن" card:** shows the wird due *now* by a pure-Dart `DueWirdResolver`:
   - Fajr → Asr: أذكار الصباح (ziker id 1)
   - Asr → Isha: أذكار المساء (ziker id 2)
   - Isha → Fajr: أذكار النوم (ziker id 3)
   - Without prayer times available: fixed clock windows 04:00–15:00 / 15:00–20:00 / 20:00–04:00.
   - Shows `completed/total`, the first unfinished hadith (text trimmed to 3 lines) and its `progress / repeat`. **Tapping the hadith text increments it inline** (sound/vibration per settings). "فتح الكل" → S5.
4. **Quick access row:** الحج والعمرة → S9, وصيتي → S11, عن التطبيق → S11 (الكتب والدروس appears when 002 lands).

### FR-2 Library / المكتبة
- Segmented groups: الأذكار اليومية · القراءة في الصلوات · دليل الحج · دليل العمرة.
- Each item card: title, item count, progress ring for today (counter azkar only).
- Important Hajj/Omra rites (`isEmportant`: 47, 49, 52, 53, 54, 61, 62, 64) use the gold-soft highlight.
- Fixes **G1** by construction (no image cards).

### FR-3 Ziker detail
- Horizontal pager over `ziker.arr`; header shows ziker title + page `n / total` + linear progress.
- Reading text uses `AppTypography.reading` at the current reading scale (sm 16 / md 19 / lg 23); Quran text `AppTypography.quran` (18 / 22 / 26). Fixes **G2**.
- **Counter:** large circular button + tap-anywhere-on-text; on reaching `no_repeat`: success vibration pattern, check state, auto-advance after 400 ms if enabled.
- `hasCounter == false` (id 6, salawat 25–35) → reader mode, no counter.
- **Footnote chips** `(1)` inline (gold-soft) → bottom sheet with the footnote/isnad text.
- **Quran references** → S12 sheet using the same reading scale.
- Share / copy actions in app bar.
- Progress is stored in `ZikerProgressCubit` (map `hadithKey → count`), **not** in `Hadith.state` — fixes **G3**. Progress persists for the current day and resets at local midnight (D7).

### FR-4 Search
- Autofocus field, debounce 250 ms, scope chips: الكل · الأذكار · الصلوات · الحج · العمرة.
- Grouped results with Arabic-digit counts, field badge (عنوان / متن), highlighted snippet (existing tashkeel-safe ranges from `SearchCubit`).
- Empty / no-results / initial-hint states. Tap → S5 at `initialPage`.

### FR-5 Mesbaha
- Phrase selector (سبحان الله · الحمد لله · الله أكبر · لا إله إلا الله · custom later), target selector (33 / 99 / 100 / open).
- Full-surface tap target, haptic pulse animation (`hapticPulse` 350 ms), round counter, total today.
- **Blind mode:** dims the UI, tap anywhere counts, vibration on each target completion.
- Count + phrase + target persist across exits/restarts (fixes baseline note "not persisted").

### FR-6 Prayer
- Today list of 6 times (Fajr, Sunrise, Dhuhr, Asr, Maghrib, Isha) with next prayer highlighted + countdown, city name, refresh, location-permission & offline-cache states.
- Layout reserves a slot for 004's reliability panel.

### FR-7 Settings sheet
- Reading scale (صغير / متوسط / كبير) with live preview text — maps to existing `FontSize` Small/Median/Large.
- Counter sound, vibration, auto-advance toggles; daily reminders (existing `NotificationHelper`).
- Theme: system / light / dark (new, persisted).

### FR-8 Will, About, Journey
- Will & About: long-form reading screens using reading typography + scale.
- Journey (v1): two tabs Hajj / Omra, vertical timeline of rites from the existing Hajj/Omra lists; important rites emphasised; tap → S5. (Dhul-Hijjah day mapping arrives with 005.)

---

## 4. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-1 | **RTL-first**, Arabic only in v1 but **all strings through l10n** (`S.of(context)`, `lib/l10n/app_ar.arb`) so English can be added without code changes (D4). |
| NFR-2 | **Light + dark** themes from one token set; no hardcoded colors or `TextStyle` in widgets. |
| NFR-3 | **Offline-first:** every screen except live prayer fetch works with no network. |
| NFR-4 | **Accessibility:** tap targets ≥ 48 dp, text contrast ≥ 4.5:1 in both themes, `Semantics` labels on counter / nav / icon buttons, respects system text scale up to 1.3. |
| NFR-5 | **Performance:** counter tap → visual feedback < 16 ms frame; home first frame < 1 s on mid-range Android after splash. |
| NFR-6 | **Code rules:** follow the new `CLAUDE.md` + `flutter-ui` skill (one widget per file, Screen + ScreenContentWidget split, ≤ 20-line methods, `EdgeInsetsDirectional`, routes only via `AppRoutes`). |
| NFR-7 | **Tests:** widget test per screen (states: loading / success / empty / error), unit tests for `DueWirdResolver` and `ZikerProgressCubit`. |

---

## 5. Design System (from Paradigm A)

### 5.1 Color tokens
| Token | Light (A) | Dark (A-night, from C surfaces) |
|---|---|---|
| `bg` | `#FAF6EE` | `#0D1419` |
| `surface` | `#FFFFFF` | `#152028` |
| `surface2` | `#F2EBDC` | `#1C2B36` |
| `border` | `#E5DAC4` | `#273A48` |
| `text` | `#1B2A22` | `#F2EFE9` |
| `muted` | `#5C6B62` | `#9DB0BD` |
| `accent` | `#0F5132` | `#10B981` |
| `accentSoft` | `#E3F1E9` | `rgba(16,185,129,0.16)` |
| `accentFg` | `#FFFFFF` | `#052E16` |
| `gold` | `#B07D22` | `#D4A147` |
| `goldSoft` | `#FBF1DB` | `rgba(212,161,71,0.16)` |
| `danger` | `#B42318` | `#FB7185` |
| `dangerSoft` | `#FEE4E2` | `rgba(251,113,133,0.16)` |
| `navBg` | `rgba(255,252,245,0.94)` | `rgba(17,26,33,0.95)` |
| `highlight` (search) | `rgba(234,179,8,0.36)` | same |

### 5.2 Typography
| Role | Font | Notes |
|---|---|---|
| UI | **Cairo** (bundled: Regular 400, Medium 500, SemiBold 600, Bold 700) | All chrome, labels, buttons |
| Reading (hadith, will, about) | **Amiri**, fallback **Scheherazade** | line-height 2.15; scale 16/19/23 |
| Quran | **Amiri**, fallback **Scheherazade** | line-height 2.35; scale 18/22/26 |

Scheherazade stays as `fontFamilyFallback` for Islamic ligatures `\uFD41..\uFDFD` (ﷺ etc.). Fonts `typesetting` and `alfont` are removed (D5).

### 5.3 Shape, spacing, motion
- Radius: `sm 8`, `md 12`, `lg 16`, `xl 24`, `pill 999`. Cards: 1 px `border`, no heavy shadows.
- Spacing scale: 4 · 8 · 12 · 16 · 20 · 24 · 32.
- Motion: haptic pulse 350 ms ease-out (scale 0.95 → 1.02 → 1 + gold ring); page transitions 250 ms; respects "reduce motion".

---

## 6. Acceptance Criteria
1. No file from the old presentation layer remains; `flutter analyze` is clean; app builds for Android & iOS.
2. `CLAUDE.md` and `flutter-ui/SKILL.md` exist at the agreed paths and the project `CLAUDE.md` links to them; `lib/AI_RULES.md` removed (G8).
3. All S1–S12 screens implemented per FR-1…FR-8 in light & dark, at all 3 reading scales, RTL.
4. Home shows the correct due wird for each time window (unit-tested) and inline counting updates the library & detail progress.
5. Feature-flagged slots (calendar, books, drift banner) are hidden and can be enabled by flipping one constant each.
6. Tests from NFR-7 pass in CI (`flutter test`).
