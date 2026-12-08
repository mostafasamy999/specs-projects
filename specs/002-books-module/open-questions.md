# 002 Books Module: Open Questions

Unresolved product, backend, and media questions. Do not guess — record answers here, then fold them into [spec.md](spec.md) and [plan.md](plan.md).

---

### Q1 — Server API / JSON Contract (Blocks DTOs & Remote DataSource)
How is the Books catalog served from the server?
- **Option A (Single static/CDN JSON manifest):** e.g. `GET https://<host>/books.json` (similar to existing `assets/data/project_data.json`, easy to host & cache completely offline for instant search).
- **Option B (REST endpoints):** e.g. `GET /books`, `GET /books/{id}/volumes`, `GET /books/{id}/sessions` (or `GET /volumes/{id}/sessions`).
- What are the exact base URL, endpoint paths, authentication (public vs API key), and JSON field names?

### Q2 — Video Link Format & Hosting (Blocks Video Player Choice)
What format will server video links (`videoUrl`) use?
- **Option A:** Direct media files / streams (`.mp4`, `.m3u8` HLS) hosted on your own server/CDN → use `video_player` + `chewie`.
- **Option B:** YouTube / Vimeo links → needs `youtube_player_flutter` / `webview_flutter` (or opening external app).
- **Option C:** Mixed (some direct server MP4/HLS, some YouTube/Telegram) → needs URL type detection (`MediaSourceType`).

### Q3 — Audio Link Format & Hosting
Are audio recordings direct streams (`.mp3`, `.m4a`, `.aac`, `.m3u8`) hosted on your server/CDN, and do they support HTTP range requests (required for seeking)?

### Q4 — Background Audio & Offline Downloads
- Should audio recordings continue playing when the screen locks or the user navigates to another screen inside the app (mini-player + lock-screen notification via `just_audio` + `audio_service`), or stop when leaving `BookSessionDetailScreen`?
- Should users be able to **download** audio recordings (or PDFs) to device storage for offline listening in v1.0, or stream-only in v1.0?

### Q5 — Bundled Seed Data & Relation to `assets/data/project_data.json`
The repo already contains `assets/data/project_data.json` (used by `lib/web/`) with 10 books by Sheikh Dr. Waleed Al-Rifaee (titles, covers, Telegram/Alukah download links).
- Should the mobile Books module reuse/extend those 10 books as initial seed data, or fetch an independent catalog from the server?

### Q6 — Session Text & Transcripts
Will sessions include Arabic text (e.g., book chapter text, lesson outline, or transcript) in addition to audio/video links?
*(Note: This directly determines what [003-search-books](../003-search-books/spec.md) can search — titles only vs full session text.)*

### Q7 — Resume Playback Position
Should the app remember the user's last playback timestamp per session (e.g., resume lesson 4 at `18:30`) and mark completed sessions locally in `SharedPreferences`/local DB?
