# 006 New UI Redesign: Decisions & Open Questions

The owner asked the agent to choose. Decisions **D1–D8** are resolved and used in [spec.md](spec.md) / [plan.md](plan.md). They can still be changed before the related WP starts. **Q1–Q3** are still open, but each has a default so work isn't blocked.

---

## Resolved Decisions

| ID | Decision | Chosen | Why |
|---|---|---|---|
| D1 | Which design paradigm | **A — المحراب الحي (Living Timeline)** | Built around daily use (open the app → recite the wird due now). Keeps the green brand. Works with today's data before 002/004/005 land. |
| D2 | Dark mode | **A light + "A-night" dark** (C's surfaces, emerald `#10B981` + gold `#D4A147` accents) | A has no dark palette. C's night surfaces were already designed and tested for contrast. |
| D3 | Folder structure | **Keep feature-first** (`lib/features/<f>/{data,domain,presentation}`); the rules file documents this instead of `lib/src/` | Matches the existing code and specs 002–005, and avoids a risky mass move. |
| D4 | Localization | **Arabic only in v1, but every string goes through `flutter gen-l10n` (`S.of(context)`)** | Satisfies the rules. English can be added later as one `.arb` file. |
| D5 | Fonts | **Cairo (UI) + Amiri (reading/Quran) + Scheherazade fallback**; drop `typesetting`, `alfont` | Matches the prototype. Scheherazade fallback keeps the ﷺ-style ligatures working. |
| D6 | Modules from other specs (calendar, books, drift banner) | **Reserved slots behind `FeatureFlags`**, hidden until 005/002/004 ship | 006 can ship on its own; later specs only switch a flag and fill a slot. |
| D7 | Azkar counter progress | **Saved per day, reset at local midnight** (in `ZikerProgressCubit`, not `Hadith.state`) | Fixes G3. Home "completed/total" stays correct across app restarts. |
| D8 | Rules and skill location | **Create** `/Users/mostafasamy/work/ai config/claude/CLAUDE.md` and `/Users/mostafasamy/work/ai config/claude/skills/flutter-ui/SKILL.md` (neither existed on 2026-12-14); project `CLAUDE.md` links to them; delete `lib/AI_RULES.md` | One shared source of truth. `~/.claude/CLAUDE.md` already points to the `ai config` folder. |

---

## Open Questions

### Q1 — English language at launch?
- **Default:** No. Arabic only; the l10n setup is ready for English.
- Change if the store listing targets non-Arabic users.

### Q2 — Release strategy
- **Option A (default):** Ship 006 as **v2.0.0** by itself (4-tab nav, calendar hidden). Then release 004 → 005 → 002 → 003 as updates.
- **Option B:** Hold 006 until 005 Calendar is done, so v2.0.0 launches with the full 5-tab nav.

### Q3 — Custom mesbaha phrases
- **Default:** Not in v1 (4 fixed phrases + targets 33/99/100/open). Add it in a later version if users ask.
