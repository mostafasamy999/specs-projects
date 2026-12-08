# 002 Books Module: Technical Plan

**Spec:** [spec.md](spec.md) v1.0  
**Blockers:** 🔒 Q1 (API/JSON contract), 🔒 Q2 (video URL format), 🔒 Q4 (background audio / offline download scope).

---

## 1. Architecture & File Layout

Follows the app's feature-first Clean Architecture under `lib/features/books/`:

```
lib/features/books/
├── data/
│   ├── datasources/
│   │   ├── books_remote_datasource.dart    # HTTP GET catalog (and detail endpoints if REST)
│   │   └── books_local_datasource.dart     # Local JSON cache + lastSyncedAt (SharedPreferences or app doc dir)
│   ├── models/
│   │   ├── book_dto.dart                   # Nullable DTOs + toEntity() extensions
│   │   ├── book_volume_dto.dart
│   │   └── book_session_dto.dart
│   └── repositories/
│       └── books_repository_impl.dart      # Cache-first / network-refresh with offline fallback
├── domain/
│   ├── entities/
│   │   ├── book.dart                       # Book (Equatable, hasVolumes, allSessions)
│   │   ├── book_volume.dart                # BookVolume (Equatable)
│   │   └── book_session.dart               # BookSession (Equatable, hasAudio, hasVideo, hasText)
│   ├── repositories/
│   │   └── books_repository.dart           # Abstract contract returning Either<Failure, List<Book>>
│   └── usecases/
│       └── get_books_usecase.dart
└── presentation/
    ├── bloc/
    │   ├── books_cubit.dart                # Catalog load / refresh / cached indicator
    │   ├── books_state.dart
    │   ├── session_player_cubit.dart       # Audio/Video mode toggle, playback state, speed, position
    │   └── session_player_state.dart
    ├── pages/
    │   ├── books_screen.dart               # Grid/list of books
    │   ├── book_volumes_screen.dart        # Shown only when book.hasVolumes == true
    │   ├── book_sessions_screen.dart       # Sessions for a volume or directly for a book
    │   └── book_session_detail_screen.dart # Audio/Video player + session text/footnotes
    └── widgets/
        ├── book_card_widget.dart
        ├── volume_tile_widget.dart
        ├── session_tile_widget.dart
        ├── session_audio_player_widget.dart
        └── session_video_player_widget.dart
```

---

## 2. Package Choices & Constraints

| Capability | Recommended Package | Notes |
|---|---|---|
| HTTP | `http` (already in `pubspec.yaml`) | Reuse injected `http.Client` from `injection_container.dart`. |
| Audio streaming | `audioplayers` (already in `pubspec.yaml` `^6.1.0`) OR `just_audio` | Use existing `audioplayers` if Q4 = in-screen playback only; upgrade to `just_audio` + `audio_service` if Q4 requires lock-screen/background playback. |
| Video streaming | `video_player` + `chewie` (direct MP4/HLS) | Add `youtube_player_flutter` only if Q2 confirms YouTube URLs. |
| Caching | Local file in app documents dir (`path_provider`) or `SharedPreferences` | Use a local `.json` file if catalog grows beyond ~200 KB (avoid `SharedPreferences` size limits). |

---

## 3. Work Packages

- **WP1 — Domain Layer & Entities (No backend blocker):**
  - Define immutable `Book`, `BookVolume`, `BookSession` (`Equatable`), `Book.hasVolumes`, `Book.allSessions`, `BooksRepository`, `GetBooksUseCase`.
  - Unit tests for entity helpers (`hasVolumes`, `allSessions` ordering).
- **WP2 — Data Layer & Caching (🔒 Q1 for exact endpoints/JSON keys):**
  - Implement nullable DTOs + `.toEntity()` mappers tolerating missing/empty `volumes`, null URLs, malformed fields.
  - Implement `BooksRemoteDataSource`, `BooksLocalDataSource` (JSON cache + timestamp), and `BooksRepositoryImpl` (network with offline cache fallback; never throw uncaught exceptions).
  - Register in `lib/injection_container.dart`.
- **WP3 — Navigation & Browsing UI (`BooksScreen` → optional `BookVolumesScreen` → `BookSessionsScreen`):**
  - Add **"الكتب"** card to `CategoryScreen` grid.
  - Build `BooksCubit` + browsing screens implementing the optional-volumes skip rule.
  - Respect RTL, `AppColors`, and `SettingBloc` font size.
- **WP4 — Session Detail & Media Players (🔒 Q2, Q4):**
  - Build `SessionPlayerCubit` managing active mode (`audio` / `video`), play/pause, seek, speed, buffering, error retry, and mutual exclusion between audio and video players.
  - Build `SessionAudioPlayerWidget`, `SessionVideoPlayerWidget`, and `BookSessionDetailScreen` (including `SpansTextWidget` for text/footnotes and `NewPartQuranScreen` button when `quranReferences` exist).
- **WP5 — Tests & Verification:**
  - Unit tests for DTOs/mappers, repository offline fallback, `BooksCubit`, `SessionPlayerCubit`, and widget test verifying the optional-volumes navigation skip.
