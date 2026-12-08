# 003 Search Books: Technical Plan

**Spec:** [spec.md](spec.md) v1.0  
**Depends on:** [002-books-module](../002-books-module/plan.md) (`Book`, `BookVolume`, `BookSession`, `BooksCubit`/`BooksRepository`).

---

## 1. Architecture Strategy

Promote search from a ziker-only helper to a unified search model while preserving backward compatibility with existing `SearchScreen` entry points (`CategoryScreen`, `MainScreen`) and adding `BooksScreen` entry point with initial scope support.

### Target File Changes

```
lib/features/ziker/presentation/bloc/search/   (or move to lib/features/search/ if preferred — keep existing imports clean)
├── SearchState.dart      # Add SearchScope enum, extend SearchMatchField, convert SearchResult to sealed hierarchy (ZikerSearchResult | BookSearchResult)
└── SearchCubit.dart      # Accept both azkarByType and List<Book>; support setScope(SearchScope); reuse ArabicNormalizer.normalizeWithMap
lib/features/ziker/presentation/pages/
└── SearchScreen.dart     # Optional initialScope param; scope filter chips; dispatch tap to ZikerScreen or Books screens
```

### Sealed Result Model

```dart
enum SearchScope { all, azkar, books }

enum SearchMatchField {
  zikerTitle,
  bookTitle,
  volumeTitle,
  sessionTitle,
  hadithTitle,
  hadithContent,
  sessionContent,
}

sealed class SearchResult extends Equatable {
  SearchMatchField get field;
  String get text;
  int get matchStart;
  int get matchEnd;
}

class ZikerSearchResult extends SearchResult { ... }

class BookSearchResult extends SearchResult {
  final Book book;
  final BookVolume? volume;
  final BookSession? session;
  ...
}
```

---

## 2. Indexing & Performance

- `SearchCubit.buildIndex({required Map<int, List<Ziker>> azkarByType, List<Book> books = const []})`:
  - Indexes Azkar exactly as before (deduplicated by `ziker.id`).
  - Indexes `books`:
    - `Book` → `bookTitle`
    - For each `volume` in `book.volumes` → `volumeTitle`, then each `session` → `sessionTitle` + optional `sessionContent`
    - If `!book.hasVolumes`, each `session` in `book.sessions` → `sessionTitle` + optional `sessionContent`
- If `books` load asynchronously after `SearchScreen` opens (from `BooksCubit` / `BooksRepository` cache), `updateBooksIndex(List<Book> books)` updates only the book slice of `_index` and re-runs the active query without flickering or losing cursor position.
- Uses `ArabicNormalizer.normalizeWithMap` identically for both Azkar and Books, sharing the exact trailing-tashkeel highlight extension helper.

---

## 3. Work Packages

- **WP1 — Refactor `SearchState` & `SearchCubit`:**
  - Introduce `SearchScope` and sealed `SearchResult` (`ZikerSearchResult`, `BookSearchResult`).
  - Add book/volume/session indexing, per-session dedup (`sessionTitle` > `sessionContent`), and scope filtering.
- **WP2 — Update `SearchScreen` & Entry Points:**
  - Add `initialScope` constructor parameter to `SearchScreen` (`SearchScope.all` default; `SearchScope.books` when launched from `BooksScreen`).
  - Add RTL scope `ChoiceChip` bar (`الكل`, `الأذكار`, `الكتب`).
  - Render `BookSearchResult` cards with breadcrumb (`Book › Volume`), media icons (audio/video), and highlighted text/snippets.
  - Wire navigation to `BookVolumesScreen`, `BookSessionsScreen`, or `BookSessionDetailScreen`.
  - Provide global or lazy `BooksCubit` access so `SearchScreen` always receives cached books immediately.
- **WP3 — Tests:**
  - Unit tests for `ArabicNormalizer` and `SearchCubit` covering Azkar-only, Books-only, mixed All scope, optional volumes, tashkeel highlighting, and per-session dedup.
  - Widget test for scope chip filtering and Book result navigation.
