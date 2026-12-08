# Feature Specification: Books Module (الكتب والدروس)

**Product:** Sahih Azkar (صحيح الأذكار)  
**Module:** Books — Books → Optional Volumes (`مجلدات`) → Sessions (`دروس / مجالس`) → Server Audio/Video Media  
**Document Type:** Functional & Technical Specification  
**Version:** 1.0 — Draft  
**Status:** Drafted from requirements on 2026-12-08. Pending server/content answers Q1–Q7 in [open-questions.md](open-questions.md).  
**Work docs:** [open-questions.md](open-questions.md) · [plan.md](plan.md) · [tasks.md](tasks.md)

---

## 1. Purpose

Allow users to browse Islamic books (e.g., authored or taught by Sheikh Dr. Waleed Al-Rifaee), optionally grouped into volumes/classes (`مجلدات`), drill into individual sessions/lessons (`دروس` / `مجالس`), read session text/notes (when available), and play linked **audio recordings** or **videos** hosted on the server directly inside the app.

---

## 2. Scope

### In scope
- Home grid entry card **"الكتب"** (Books) on `CategoryScreen`.
- Books list screen (cover, title, author, optional subtitle, volume/session count).
- **Optional Volumes (`مجلدات`) level:**
  - If a book has volumes (`volumes.isNotEmpty`), tapping the book opens the **Volumes screen**, and tapping a volume opens its **Sessions screen**.
  - If a book has **no** volumes (`volumes.isEmpty`), tapping the book skips the Volumes screen and opens the **Sessions screen** directly.
- Sessions list screen (session order/number, title, duration badge if known, media type indicators for audio/video/text).
- Session detail / player screen:
  - In-app **audio player** (play/pause, seek bar, ±10s/15s skip, playback speed `1.0x / 1.25x / 1.5x / 2.0x`, elapsed/total time).
  - In-app **video player** (inline player with play/pause, seek, fullscreen toggle, speed control, or embedded player if video URL is YouTube — see Q2).
  - Optional session **text / summary / footnotes** rendered with `SpansTextWidget`, `SettingBloc` font size, and `scheherazade-medium` font (plus optional `QuranReference` links to `NewPartQuranScreen`!).
  - Optional external PDF/book download link (compatible with existing `assets/data/project_data.json` book entries).
- Local caching of the catalog (books/volumes/sessions metadata) so users can browse and search offline after first sync (or from a bundled seed JSON).
- Loading, offline-cached, empty, and error states with retry.

### Out of scope (for v1.0 unless confirmed in open questions)
- User accounts, login, or cloud-synced playback progress.
- Full-book EPUB/PDF rendering engine inside the app (external link or separate future spec).
- Admin CMS / uploading sessions from mobile.

---

## 3. Data Hierarchy & Domain Model

```
Book
 ├── id: String
 ├── title: String
 ├── subtitle: String?
 ├── authorName: String
 ├── coverUrl: String?          (network URL or bundled asset path)
 ├── description: String?
 ├── pdfDownloadUrl: String?
 ├── volumes: List<BookVolume>  (OPTIONAL — may be empty)
 └── sessions: List<BookSession> (used directly when volumes is empty)

BookVolume (مجلد / قسم)
 ├── id: String
 ├── bookId: String
 ├── order: int
 ├── title: String              (e.g. "المجلد الأول - كتاب الطهارة")
 └── sessions: List<BookSession>

BookSession (درس / مجلس)
 ├── id: String
 ├── bookId: String
 ├── volumeId: String?          (null when book has no volumes)
 ├── order: int
 ├── title: String
 ├── summaryOrContent: String?  (searchable Arabic text; supports (1) footnotes)
 ├── footnotes: String?         (optional references / تخريج)
 ├── quranReferences: List<QuranReference>?
 ├── audioUrl: String?          (server recording link — MP3/AAC/M4A/HLS)
 ├── videoUrl: String?          (server video link — MP4/HLS/YouTube)
 └── durationSeconds: int?
```

### Hierarchy Rules
1. **Mutually clean branching:** A `Book` either organizes sessions under `volumes` (`hasVolumes == true`) OR directly under `sessions` (`hasVolumes == false`).
2. **Unified session accessor:** `Book.allSessions` returns flattened sessions across all volumes (in volume order, then session order) when `hasVolumes` is true, or `sessions` directly otherwise — ensuring Search (Spec 003) and session counts work identically regardless of whether volumes are present.
3. **Media flexibility:** A session may have audio only, video only, both audio and video (user can toggle between audio/video tabs on the session screen), or text only. Unavailable media controls are never shown.

---

## 4. User Flows & Screen Behavior

### 4.1 Books List Screen (`BooksScreen`)
- **AppBar:** Title `الكتب`, search icon (opens unified `SearchScreen` filtered or scoped to books — wired in Spec 003), pull-to-refresh.
- **Card content:** Cover thumbnail (with graceful Islamic book placeholder when missing/offline), Arabic book title, author name, badge showing either `X مجلدات` (when `hasVolumes`) or `X درس` (when direct sessions).
- **Tap behavior:**
  - `book.hasVolumes == true` → navigate to `BookVolumesScreen(book)`.
  - `book.hasVolumes == false` → navigate to `BookSessionsScreen(book: book, volume: null)`.

### 4.2 Volumes Screen (`BookVolumesScreen`)
- Shown **only** for books where `volumes.isNotEmpty`.
- **AppBar:** Book title.
- **Body:** Ordered list of volume cards (`مجلدات`) showing volume number (Eastern Arabic digits), title, and session count.
- **Tap behavior:** Navigate to `BookSessionsScreen(book: book, volume: volume)`.

### 4.3 Sessions List Screen (`BookSessionsScreen`)
- **AppBar:** Volume title (if inside a volume) or Book title (if no volumes), with breadcrumb subtitle showing the book name when inside a volume.
- **Body:** Ordered list of sessions showing:
  - Order badge (`١`, `٢`, ...)
  - Session title
  - Media indicator icons (headphones for audio, play-circle for video, article icon for text)
  - Duration formatted in Arabic/digits (e.g. `٤٥:١٢`) if available
- **Tap behavior:** Navigate to `BookSessionDetailScreen(book, volume, session, playlist)`.

### 4.4 Session Detail & Media Player Screen (`BookSessionDetailScreen`)
- **Header:** Book name, optional Volume name, Session title.
- **Media Area:**
  - If **both** `audioUrl` and `videoUrl` exist: segmented switch (`صوتي` / `مرئي`). Switching pauses the inactive player so audio and video never overlap.
  - **Audio player:** Play/pause, seek slider, -10s / +15s buttons, speed selector (`1x`, `1.25x`, `1.5x`, `2x`), current/total duration, buffering indicator, previous/next session buttons, and error banner with retry if stream fails or user is offline.
  - **Video player:** Aspect-ratio video surface with play/pause, seek bar, mute, speed, fullscreen landscape toggle, buffering indicator, and network-error retry.
- **Reading Area (when `summaryOrContent` is non-empty):**
  - Rendered with `SpansTextWidget` and `SettingBloc` font size (`scheherazade-medium`), optional `NewPartQuranScreen` button if `quranReferences` exist, and optional footnotes below `DashedLinePainter`.
- **Lifecycle safety:** Leaving the screen pauses/disposes the video controller cleanly (audio behavior on exit / background playback to be confirmed in Q4).

---

## 5. Offline, Caching & Error Handling

- **Catalog sync:** Fetch book catalog JSON from the server (URL defined in Q1). Persist the last valid JSON response locally (file or `SharedPreferences`/SQLite) along with a `lastSyncedAt` timestamp.
- **Offline launch:** Load cached catalog immediately and show an unobtrusive banner if offline refresh fails; if no cache exists yet and offline, show an Arabic offline message with a Retry button (and optionally fall back to a bundled seed asset if approved in Q5).
- **Broken/unreachable media URL:** Show an inline Arabic error message (`تعذر تشغيل الملف، تأكد من اتصال الإنترنت`) with a Retry button — never crash or leave an infinite spinner.

---

## 6. Acceptance Criteria

1. Tapping a book **with** `volumes` opens `BookVolumesScreen`; tapping a book **without** `volumes` opens `BookSessionsScreen` directly.
2. Sessions with `audioUrl` play smoothly with seek, speed, and buffering/error states.
3. Sessions with `videoUrl` play smoothly inside the app with fullscreen support and buffering/error states.
4. Sessions with both audio and video allow switching without overlapping playback.
5. Disconnecting network while browsing still shows the cached catalog, and attempting to stream uncached media shows a clear retryable error state.
6. All text respects RTL directionality and `SettingBloc` font size.
7. Unit tests cover DTO→Entity mapping (with and without volumes, missing/null fields), repository offline cache fallback, and `BooksCubit` state transitions.
