# Feature Specification: Unified Search Including Books

**Product:** Sahih Azkar (صحيح الأذكار)  
**Module:** Global Search (`البحث`) — Azkar + Books (Books, Volumes, Sessions)  
**Document Type:** Functional & Technical Specification  
**Version:** 1.0 — Draft  
**Status:** Drafted on 2026-12-08. Depends on [002-books-module](../002-books-module/spec.md). Open questions Q1–Q4 in [open-questions.md](open-questions.md).  
**Work docs:** [open-questions.md](open-questions.md) · [plan.md](plan.md) · [tasks.md](tasks.md)

---

## 1. Purpose

Extend the existing Arabic-normalized global search (`SearchScreen` / `SearchCubit`) so users can search **Books, Volumes (`مجلدات`), and Sessions (`دروس`)** alongside Azkar, Salawat, Hajj, and Omra from one unified search bar, with scope filtering and direct deep-linking to the matched item.

---

## 2. Scope

### In scope
- Reusing `ArabicNormalizer.normalizeWithMap` for all Book fields (same diacritic/hamza/ta-marbuta folding and tashkeel-preserving highlight behavior as Azkar).
- Indexing Books data alongside Azkar:
  - **Book title** (`عنوان الكتاب`) + optional subtitle/author
  - **Volume title** (`عنوان المجلد`) — when the book has volumes
  - **Session title** (`عنوان الدرس`)
  - **Session content/summary** (`محتوى الدرس`) — when text content is present
- Scope filter chips directly beneath the search input:
  - **الكل** (All — default when opened from `CategoryScreen` or `MainScreen`)
  - **الأذكار** (Azkar, Salawat, Hajj, Omra only)
  - **الكتب** (Books, Volumes, Sessions only — default when opened from `BooksScreen`)
- Grouped results sorted by match priority with Eastern Arabic counts, badges, breadcrumb context (e.g., `اسم الكتاب › المجلد الأول`), highlighted snippets, and media badges (audio/video icons) on session results.
- Deep-link navigation on tap:
  - Matched **Ziker / Hadith** → `ZikerScreen(zikerTitle, type, initialPage)` (unchanged)
  - Matched **Book** → `BookVolumesScreen(book)` if `book.hasVolumes`, else `BookSessionsScreen(book)`
  - Matched **Volume** → `BookSessionsScreen(book, volume)`
  - Matched **Session** → `BookSessionDetailScreen(book, volume, session)`
- Graceful degradation when Books catalog is still loading or offline without cache: Azkar search still works immediately, and a subtle status hint notes if Books aren't loaded yet.

### Out of scope
- Server-side full-text search pagination (unless catalog grows too large for client-side indexing — tracked in Q1).
- Searching inside external PDF binaries or audio speech-to-text transcripts.

---

## 3. Search Behavior & Ranking

### 3.1 Query Rules (Consistent with Existing Search)
- Debounce: `300ms` on typing; immediate re-run when changing scope filter chip.
- Minimum query length: `2` normalized characters (`SearchQueryTooShortState`).
- Footnote markers `(1)`, `(2)` are stripped via `removeNumberInParentheses()` before indexing.

### 3.2 Field Priority Order
When scope is **الكل** (All):
1. `zikerTitle` (`عنوان الذكر`)
2. `bookTitle` (`عنوان الكتاب`)
3. `volumeTitle` (`عنوان المجلد`)
4. `sessionTitle` (`عنوان الدرس`)
5. `hadithTitle` (`عنوان الحديث`)
6. `hadithContent` (`نص الحديث`)
7. `sessionContent` (`محتوى الدرس`)

*(Exact ranking between Azkar and Books when scope is "All" can be adjusted per Q3.)*

### 3.3 Deduplication Rules
- Azkar deduplication remains identical (`ziker.id` across types 1..4; per-hadith dedup across `hadithTitle` and `hadithContent`).
- Books deduplication: if a session matches in both `sessionTitle` and `sessionContent`, show it once under the higher-priority `sessionTitle`.

### 3.4 Result Card Presentation
- **Book result:** Badge `عنوان الكتاب`, highlighted book title, author name + volume/session count.
- **Volume result:** Badge `عنوان المجلد`, highlighted volume title, parent book title underneath.
- **Session result:** Badge `عنوان الدرس` or `محتوى الدرس`, highlighted title or windowed snippet (`-40` to `+100` chars snapped to word boundaries), breadcrumb `book.title` (or `book.title › volume.title`), and small audio/video icons indicating available server media.

---

## 4. Acceptance Criteria

1. Searching an Arabic phrase with or without tashkeel/hamza (e.g., `الاربعون` matching `الأربعون`) returns matching books, volumes, and sessions alongside matching azkar.
2. Highlighting preserves trailing tashkeel on matched characters using `ArabicNormalizer.normalizeWithMap`.
3. Switching scope chips (`الكل` / `الأذكار` / `الكتب`) immediately filters results without re-typing the query.
4. Opening Search from `BooksScreen` pre-selects the `الكتب` scope chip (user can still switch to `الكل`).
5. Tapping a Book result respects the optional-volumes rule (opens Volumes if present, Sessions directly otherwise); tapping a Volume opens its Sessions; tapping a Session opens `BookSessionDetailScreen`.
6. If the Books catalog has not been cached and the device is offline, searching Azkar still works without error.
7. All existing Azkar search behaviors remain intact and covered by tests.
