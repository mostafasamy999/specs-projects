# 008 Home — Feature overview (HIGH-LEVEL)

> **Doc v1.0 · 2026-12-10 · spec v1.0 · synced to changelog CL-1**

## What it is

#HomeScreen is the first tab of the app. It shows:

- who is logged in (photo, name, position) and the **bell** with the notification count;
- the **calendar** with the marks of the month and the events of the selected day;
- the **attendance violations card** when something waits for the user (006);
- the **Check in** and **Check out** buttons with today's times, and the **Break** button (005);
- the **AI chat** button.

It is also where the daily punch is made: location, Wi-Fi, trusted time and face are checked, then the punch is sent.

## Why this spec exists

Home is going to be refactored. This spec saves **what Home does today**, as scenarios a tester can run, so the same scenarios can be run after each refactor pass.

- It describes behaviour only, with no reference to the code.
- Behaviour that looks wrong today is kept and marked **(Known problem)**, with the pass that will change it.

## Scope

**In scope**
- Opening Home and what loads
- Header, bell and the return from notifications
- Calendar on Home
- Check in and check out, with every stop and result
- When Home refreshes: background, tabs, notifications, push taps, internet
- The offline cover as far as it touches Home

**Covered in other specs**
- Break button, mini card and details: 005
- Violations card, list and details: 006
- Shifts on the calendar: 004

**Out of scope**
- The offline attendance screen itself
- The inside of the notifications, profile and AI chat screens
- New features on Home

## Status

**Baseline written from reading the app on `feature/shift-break-violation`, 2026-12-10. Not checked on a device.** The refactor has not started. See [next-tasks-open-questions.md](next-tasks-open-questions.md).

## Where to look next

| Need | File |
|---|---|
| Every rule and test scenario | [user-scenarios-rules.md](user-scenarios-rules.md) |
| What's left, open questions | [next-tasks-open-questions.md](next-tasks-open-questions.md) |
| History and decisions | [changelog.md](changelog.md) |
| How it works in the code, and the refactor passes | In the app repository: `docs/home_screen_refactor_guide.md` and `docs/home_screen_refactor_steps.md` |
