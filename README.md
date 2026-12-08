# Sahih Azkar (صحيح الأذكار) Specs

Spec-driven development (SDD) specifications for the **Sahih Azkar** Flutter app (`~/StudioProjects/Azkar-Flutter`), based on the works of Sheikh Dr. Waleed bin Ameen Al-Rifaee.

## Workflow

Each module or feature lives in `specs/NNN-feature-name/` and moves through these files in order:

| File | Purpose |
|---|---|
| `spec.md` | What to build and why: scope, behavior, acceptance criteria. No implementation detail beyond agreed constraints. |
| `current-state.md` | Snapshot of what already exists in the codebase: modules, data approach, UI conventions, files, and known gaps. |
| `open-questions.md` | Unresolved product, content, and backend rules. Answers are recorded here, then folded into `spec.md`. |
| `plan.md` | Technical plan: architecture layers, files, packages, DI, and contracts. |
| `tasks.md` | Ordered and verifiable implementation tasks derived from `plan.md`. |
| `NEXT.md` | Where to pick up next, plus ready-to-paste prompts for coding sessions. |

Rules:
- Don't guess unresolved rules (e.g. backend API contracts or media hosting). Write them up in `open-questions.md`.
- `spec.md` is the source of truth. If the code and the spec disagree, fix one of them on purpose.
- Bump the spec version and status whenever a spec changes.
- Commit with messages like `spec(002): resolve Q1 books API contract`.

## Index

| ID | Feature | App path | Status |
|---|---|---|---|
| [001](specs/001-azkar-app-baseline/spec.md) | App Baseline & Codebase Summary | `~/StudioProjects/Azkar-Flutter` | v1.0 baseline snapshot (2026-12-08). See [current-state.md](specs/001-azkar-app-baseline/current-state.md) · Start at [NEXT.md](specs/001-azkar-app-baseline/NEXT.md) |
| [002](specs/002-books-module/spec.md) | Books Module (Books → Optional Volumes → Sessions → Audio/Video) | `~/StudioProjects/Azkar-Flutter` | v1.0 draft; Q1–Q7 open in [open-questions.md](specs/002-books-module/open-questions.md). See [tasks.md](specs/002-books-module/tasks.md) |
| [003](specs/003-search-books/spec.md) | Unified Search Including Books | `~/StudioProjects/Azkar-Flutter` | v1.0 draft (depends on 002); Q1–Q4 open. See [tasks.md](specs/003-search-books/tasks.md) |
| [004](specs/004-prayer-times-reliability/spec.md) | Prayer Times Reliability (Wrong Local Time & Summer Time / DST) | `~/StudioProjects/Azkar-Flutter` | v1.0 draft; Q1–Q5 open. See [tasks.md](specs/004-prayer-times-reliability/tasks.md) |
| [005](specs/005-hijri-milady-calendar/spec.md) | Hijri & Milady Calendar | `~/StudioProjects/Azkar-Flutter` | v1.0 draft; Q1–Q4 open. See [tasks.md](specs/005-hijri-milady-calendar/tasks.md) |
| Prototype | Interactive HTML Prototype (All Modules + Time/DST Sim) | `specs/prototypes/` | Local: [azkar-app-prototype.html](specs/prototypes/azkar-app-prototype.html) · Live: [GitHub Pages](https://mostafasamy999.github.io/Prtofolio/pages/azkar-app-prototype.html) |
