# 008 Home — Next tasks and open questions (HIGH-LEVEL)

> **Doc v1.0 · 2026-12-10 · synced to changelog CL-1**

## 1. Next tasks

1. **Run S1–S43 on a device before the refactor** (dev build, English and Arabic). Where the app differs from the spec, fix the spec and add a changelog entry. This run is the baseline.
2. Note the counts of §5 in [user-scenarios-rules.md](user-scenarios-rules.md) from the request log.
3. After **each refactor pass**, run the scenarios again:
   - pass 1 (remove old code): S1, S2, S6, S14, S15, S28, S30
   - pass 2 (one state for Home): S1, S2, S3, S7, S8, S28–S31, S42
   - pass 3 (screen layers): S1, S6, S7, S9–S12, S14, S17, S30, S43
   - pass 4 (check-in flow): S14–S27
   - pass 5 (internet and refresh): S28–S32, S41, and the counts of §5
   - pass 6 (fixes): the scenarios marked (Known problem): S5, S13, S26, S27
4. When a pass changes behaviour on purpose, update the rule, the scenario and the changelog in the same change.

## 2. Open questions

| # | Question | To | Status | Why it matters |
|---|---|---|---|---|
| Q1 | Should Home reload when the internet comes back? | Product | **Closed** 2026-12-10: yes | R40, S32. |
| Q2 | May Home stop loading the quick-access list, the language flag and the last requests? | Product | **Closed** 2026-12-10: yes, nothing on Home shows them | Fewer requests on open. |
| Q3 | When Home refreshes, should the calendar keep the day the user picked, or go back to today? | Product | Open | R24, S13. |
| Q4 | Should a refresh also read the trusted time again and send saved offline punches again? | Product | Open. Today: only when Home opens | R6, R28. |
| Q5 | What should Home show while the first load runs, and when it fails (retry)? | Product + Design | Open | R10. |
| Q6 | Should a push that arrives while the app is open update the bell count at once? | Product | Open. Today: no (R48) | |
| Q7 | Where should the salary and currency be loaded if Home no longer needs them: at login, or stay with Home? | Product + Dev | Open. Today: Home (R3) | Other screens depend on it. |
| Q8 | Should the Break and violations team views follow the team attendance permission? | Backend | Open, same as 005 Q4 and 006 Q2 | |
