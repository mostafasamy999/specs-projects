# 002 Books Module: Tasks

Derived from [plan.md](plan.md). Tick a box only after its **Verify** step passes.  
Legend: 🔒 blocked on an open question in [open-questions.md](open-questions.md).

---

## Prerequisite Decisions

- [ ] **T0.1** Answer Q1–Q7 in [open-questions.md](open-questions.md) and fold decisions into [spec.md](spec.md).

## WP1: Domain Layer (Can start before backend is finalized)

- [ ] **T1.1** Create `Book`, `BookVolume`, and `BookSession` immutable `Equatable` entities under `lib/features/books/domain/entities/`, including `Book.hasVolumes` and `Book.allSessions`.
  **Verify:** Unit test covers a book with volumes, a book without volumes, and `allSessions` flattening order.
- [ ] **T1.2** Create `BooksRepository` interface and `GetBooksUseCase` under `lib/features/books/domain/`.
  **Verify:** `flutter analyze` passes with zero warnings.

## WP2: Data Layer & Offline Cache 🔒 Q1

- [ ] **T2.1** 🔒 Create nullable DTOs (`book_dto.dart`, `book_volume_dto.dart`, `book_session_dto.dart`) matching the confirmed server JSON contract, with `.toEntity()` mappers.
  **Verify:** Unit tests with JSON fixtures cover: book with volumes, book without volumes (`volumes: null` or `[]`), audio-only session, video-only session, both media, and missing optional fields.
- [ ] **T2.2** 🔒 Implement `BooksRemoteDataSource` (using injected `http.Client` with timeout) and `BooksLocalDataSource` (persisting raw catalog JSON + sync timestamp).
  **Verify:** Unit test verifies cache read/write round-trip and corrupt-cache recovery.
- [ ] **T2.3** Implement `BooksRepositoryImpl` returning cached data with `fromCache` flag when offline or server fails, and typed `Failure` when neither network nor cache is available.
  **Verify:** Unit tests cover online success (caches response), offline with cache, offline without cache, and HTTP 500 with cache fallback.
- [ ] **T2.4** Register Books datasources, repository, use case, and cubits in `lib/injection_container.dart`.
  **Verify:** DI initialization test resolves `BooksCubit` and `GetBooksUseCase`.

## WP3: Browsing UI (Books → Optional Volumes → Sessions)

- [ ] **T3.1** Implement `BooksCubit` & `BooksState` (`Initial`, `Loading`, `Loaded(books, fromCache)`, `Empty`, `Error`).
  **Verify:** Cubit tests cover load, refresh, empty catalog, and error states.
- [ ] **T3.2** Build `BooksScreen`, `BookVolumesScreen`, and `BookSessionsScreen` (with `BookCardWidget`, `VolumeTileWidget`, `SessionTileWidget`).
  **Verify:** Widget test confirms tapping a book with volumes pushes `BookVolumesScreen`, and tapping a book without volumes pushes `BookSessionsScreen` directly.
- [ ] **T3.3** Add the **"الكتب"** card to `CategoryScreen` grid and wire navigation to `BooksScreen`.
  **Verify:** Manual run / widget test navigates from `CategoryScreen` to `BooksScreen` in RTL layout.

## WP4: Session Detail & Audio/Video Playback 🔒 Q2, Q4

- [ ] **T4.1** 🔒 Add required media player packages to `pubspec.yaml` (based on Q2/Q4 resolution) and configure Android/iOS network/cleartext/background permissions if needed.
  **Verify:** `flutter pub get` and debug build succeed on Android & iOS.
- [ ] **T4.2** Implement `SessionPlayerCubit` handling active media tab (`audio` vs `video`), play/pause, seek, speed, previous/next session, buffering, and error states (ensuring audio and video never play simultaneously).
  **Verify:** Cubit tests verify tab switching pauses the inactive player and error state exposes retry.
- [ ] **T4.3** Build `SessionAudioPlayerWidget`, `SessionVideoPlayerWidget`, and `BookSessionDetailScreen` (including `SpansTextWidget` for session text/footnotes, `SettingBloc` font scaling, and `NewPartQuranScreen` link when `quranReferences` exist).
  **Verify:** Manual run on device/emulator plays a real server audio URL and a real server video URL, switches tabs cleanly, toggles fullscreen video, and handles airplane-mode error gracefully.

## Close-out

- [ ] **T9.1** Run `flutter analyze` and `flutter test` — all pass.
- [ ] **T9.2** Update [001/current-state.md](../001-azkar-app-baseline/current-state.md) and [001/NEXT.md](../001-azkar-app-baseline/NEXT.md).
