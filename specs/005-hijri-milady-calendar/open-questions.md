# 005 Hijri & Milady Calendar: Open Questions

---

### Q1 — Hijri Calculation Standard
- **Option A (Recommended):** Umm al-Qura calendar (`hijri` package — standard across Saudi Arabia, Egypt, and most Arabic Islamic apps, covering 1356–1500 AH / 1937–2077 CE), combined with user `±2` day adjustment.
- **Option B:** Tabular / Kuwaiti algorithm (covers wider historical range, occasionally differs by 1 day from Umm al-Qura).

### Q2 — First Day of the Week
Should the calendar grid start each week on:
- **Saturday (`السبت`)** — standard in Egypt & Arab calendars (recommended), OR
- **Sunday (`الأحد`)**?

### Q3 — Occasion Reminder Notifications
In v1.0, should the calendar only display occasions visually, or also offer optional local reminder notifications (e.g., night before White Days or Day of Arafah)?

### Q4 — Hijri Day Rollover at Maghrib vs Midnight
In Islamic jurisprudence, the Hijri date advances at **Maghrib**, whereas most phone calendars advance at **midnight** (`00:00`) for grid alignment with Milady days.
- Should the calendar grid advance at midnight (standard for dual grids), and optionally note "بعد المغرب: غداً [التاريخ الهجري]" on the Today header after Maghrib?
