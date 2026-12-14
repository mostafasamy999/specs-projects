# Sahih Azkar: Start Here (Roadmap & Session Guide)

**Last updated:** 2026-12-14  
**App repo:** `~/StudioProjects/Azkar-Flutter` (snapshot @ `c76f333` on `feature/prayer-times-category` / `feautre/new-design`)  
**Specs branch:** `azkar-app`

---

## 1. Current State

- Baseline codebase summary is complete in [current-state.md](current-state.md) and [spec.md](spec.md).
- Five upcoming feature specs, plans, open-question lists, and task checklists are ready:
  1. **[006 New UI Redesign — Living Timeline](../006-new-ui-redesign/spec.md)** — establishes global `CLAUDE.md` & `flutter-ui` skill, removes the legacy presentation layer, introduces Paradigm A (light + dark), `l10n`, `AppRoutes`, shared UI components, and rebuilds all current screens with feature-flagged slots for 002–005. *(Start here first so 002–005 build on the new UI system!)*
  2. **[004 Prayer Times Reliability](../004-prayer-times-reliability/spec.md)** — handles wrong local device time, timezone & summer time (DST) mismatches, offline calculation/monthly caching, and manual overrides. *(Plugs into 006's prayer reliability slot.)*
  3. **[005 Hijri & Milady Calendar](../005-hijri-milady-calendar/spec.md)** — offline dual Hijri/Milady calendar, ±2 day Hijri offset, converter, and Islamic occasions. *(Enables 006's 5th tab & Hijri header/fasting badge.)*
  4. **[002 Books Module](../002-books-module/spec.md)** — Books → optional Volumes (`مجلدات`) → Sessions → server audio/video playback. *(Needs answers to Q1–Q4 in [002/open-questions.md](../002-books-module/open-questions.md) before locking API DTOs and media player format.)*
  5. **[003 Search Books](../003-search-books/spec.md)** — extends `SearchCubit` & `SearchScreen` to search Books, Volumes, and Sessions alongside Azkar. *(Depends on 002 domain entities & repository.)*

---

## 2. Recommended Execution Order

1. **006 New UI Redesign (AI Rules + `flutter-ui` Skill + Presentation Rebuild)** — fixes G1, G2, G3, G4, G8 and establishes the Paradigm A design system, l10n, routing, and component library. *(Note: UI sections of 002–005 are superseded by 006's design tokens and component catalogue.)*
2. **004 Prayer Times Reliability** — plugs into 006's prayer screen & home drift banner slot.
3. **005 Hijri & Milady Calendar** — activates the 5th bottom-nav tab, Hijri header, and fasting badge.
4. **Resolve [002 Books open questions](../002-books-module/open-questions.md)** (server JSON/API contract, audio/video link formats, offline downloads), then implement **002 Books Module**.
5. **003 Search Books** — plug `BooksRepository` into the unified `SearchCubit` and `SearchScreen`.

---

## 3. Ready-to-Paste Prompts for Coding Sessions

### Session A — Prayer Times Reliability (004)
```
Read ~/work/specs-projects/specs/001-azkar-app-baseline/current-state.md and
~/work/specs-projects/specs/004-prayer-times-reliability/{spec.md,plan.md,tasks.md}.
Implement WP1 and WP2 first (trusted UTC clock offset + ISO-8601/timezone/DST handling + offline calculation/cache).
Tick each task in tasks.md only after its Verify step passes.
```

### Session B — Hijri & Milady Calendar (005)
```
Read ~/work/specs-projects/specs/001-azkar-app-baseline/current-state.md and
~/work/specs-projects/specs/005-hijri-milady-calendar/{spec.md,plan.md,tasks.md}.
Implement WP1 through WP4 and add unit + cubit tests.
Tick each task in tasks.md only after its Verify step passes.
```

### Session C — Books Module (002) *(after answering Q1–Q4)*
```
Read ~/work/specs-projects/specs/001-azkar-app-baseline/current-state.md and
~/work/specs-projects/specs/002-books-module/{spec.md,open-questions.md,plan.md,tasks.md}.
Implement WP1 through WP5 following the resolved contracts.
Tick each task in tasks.md only after its Verify step passes.
```

### Session D — Unified Search with Books (003) *(after 002)*
```
Read ~/work/specs-projects/specs/001-azkar-app-baseline/current-state.md and
~/work/specs-projects/specs/003-search-books/{spec.md,plan.md,tasks.md}.
Extend SearchCubit and SearchScreen while preserving all existing Azkar search behavior and tests.
Tick each task in tasks.md only after its Verify step passes.
```
