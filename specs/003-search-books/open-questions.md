# 003 Search Books: Open Questions

---

### Q1 — Client-Side vs Server-Side Book Search
How large will the Books catalog (total books + volumes + sessions + session text) be?
- **< ~5,000 sessions / < 5 MB JSON:** Client-side `ArabicNormalizer` index (instant, works 100% offline, identical UX to Azkar search).
- **Larger catalog or full-book text:** Needs local SQLite FTS5 (`drift`/FTS) or a backend search endpoint (`GET /books/search?q=...`).

### Q2 — Should Author Name & Hadith Isnad Be Searchable?
- Should typing an author's name match their books?
- While touching `SearchCubit`, should `hadith.isnad` (e.g., searching `البخاري` or `مسلم`) remain excluded or optionally be added?

### Q3 — Result Grouping Order in "الكل" (All) Scope
When scope is **الكل**, should results group:
- **Option A (By match type priority):** Titles first across both Azkar and Books, then content snippets (as drafted in `spec.md §3.2`).
- **Option B (By module):** All Azkar results first, then all Books results (with section headers).

### Q4 — Deep Link Context on Session Open
When a user taps a matched Session from Search, should `BookSessionDetailScreen` still receive the sibling sessions list (`playlist`) so Previous/Next session buttons work immediately? *(Recommended: Yes, easily resolved from the cached `Book`/`BookVolume`.)*
