# 003 Search Books: Tasks

Derived from [plan.md](plan.md). Depends on [002-books-module](../002-books-module/tasks.md) WP1–WP3.  
Tick a box only after its **Verify** step passes.

---

## Prerequisite Decisions

- [ ] **T0.1** Answer Q1–Q4 in [open-questions.md](open-questions.md) and confirm `002-books-module` entities (`Book`, `BookVolume`, `BookSession`) are merged.

## WP1: Search State & Cubit Extension

- [ ] **T1.1** Refactor `SearchState.dart`: add `SearchScope` (`all`, `azkar`, `books`), extend `SearchMatchField` with `bookTitle`, `volumeTitle`, `sessionTitle`, `sessionContent` (+ Arabic labels), and convert `SearchResult` into sealed `ZikerSearchResult` / `BookSearchResult`.
  **Verify:** `flutter analyze` passes.
- [ ] **T1.2** Extend `SearchCubit.dart`: index Books, optional Volumes, and Sessions via `ArabicNormalizer.normalizeWithMap`; add `setScope(SearchScope)` and `updateBooksIndex(List<Book>)`; deduplicate matches within the same session (`sessionTitle` overrides `sessionContent`).
  **Verify:** Unit tests cover:
  - Arabic diacritic & hamza normalization matching book/volume/session titles & content
  - Trailing tashkeel preserved in `matchStart..matchEnd`
  - Book with volumes vs book without volumes
  - Scope switching (`all` / `azkar` / `books`)
  - Existing Azkar dedup and ranking unchanged

## WP2: SearchScreen UI & Navigation

- [ ] **T2.1** Update `SearchScreen` to accept `SearchScope initialScope = SearchScope.all` and read loaded/cached books (falling back gracefully to Azkar-only if books are not yet cached).
  **Verify:** Opening `SearchScreen` while offline with no cached books still searches Azkar cleanly.
- [ ] **T2.2** Add the RTL scope filter chip bar (`الكل`, `الأذكار`, `الكتب`) below the search text field and update the empty/initial hint text accordingly.
  **Verify:** Widget test switches chips and verifies filtered results update immediately.
- [ ] **T2.3** Render `BookSearchResult` cards (badge chip, highlighted title or windowed snippet, `Book › Volume` breadcrumb, audio/video availability icons) and wire taps to `BookVolumesScreen` / `BookSessionsScreen` / `BookSessionDetailScreen`.
  **Verify:** Widget test verifies tapping each result type pushes the correct destination screen (including skipping `BookVolumesScreen` when `hasVolumes == false`).
- [ ] **T2.4** Wire the AppBar search button on `BooksScreen` to open `SearchScreen(initialScope: SearchScope.books)`.
  **Verify:** Manual run confirms `الكتب` chip is pre-selected when opened from Books.

## Close-out

- [ ] **T9.1** Run `flutter analyze` and `flutter test` — all pass.
- [ ] **T9.2** Update [001/current-state.md](../001-azkar-app-baseline/current-state.md) and [001/NEXT.md](../001-azkar-app-baseline/NEXT.md).
