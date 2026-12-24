# TalentLink Specs

Spec-driven development (SDD) specs for the TalentLink360 HR Flutter app
(`~/StudioProjects/talentlink`).

## Where the specs live

| | |
|---|---|
| Repo | `~/work/specs-projects` (one repo, one branch per project) |
| Branch | `talentlink` |
| Folder on disk | `~/work/specs-talentlink` (a git worktree of the `talentlink` branch) |

Open `~/work/specs-talentlink` to work on these specs alongside the other projects' branches.

## Workflow

Each feature lives in `specs/NNN-feature-name/` and has four files:

| File | Purpose |
|---|---|
| `business-requirements.md` | What to build and why: scope, behavior, rules, acceptance criteria. Also the current state of the code (dated snapshot), the architecture constraints, the implementation plan, the task checklist and where work stopped (§12.4). |
| `api-contracts.md` | Every endpoint the feature uses: path, request body, response shape, envelopes, formats and error handling. Built only from confirmed docs and the app code. Anything unknown is marked TBD. |
| `open-questions.md` | Every unresolved business and API question, numbered Q1, Q2 and so on. It is the only place questions are tracked. Answers are recorded here, then folded into the other two files. |
| `changelog.md` | Dated history of spec changes, with the reason, the affected area and the decisions made. |

Rules:
- Don't guess unresolved rules. Write them up in `open-questions.md` and mark them Open or Assumed in code.
- `business-requirements.md` and `api-contracts.md` are the source of truth. If the code and the spec disagree, fix one of them on purpose.
- Never turn an assumption into a confirmed rule without an answer recorded in `open-questions.md`.
- Bump the version and status in `business-requirements.md` whenever the spec changes, and add a `changelog.md` entry.

Day-to-day steps are in [how to use](how%20to%20use).

## Index

Tasks outside the feature folders: [specs/general-next-tasks.md](specs/general-next-tasks.md).

| ID | Feature | Version | Status | Start here |
|---|---|---|---|---|
| [001](specs/001-activities/feature-overview.md) | New Activities: Visits & Tasks | v1.2 approved | Waiting on backend Q12–Q14. Q15–Q24 not sent yet. | [Next tasks](specs/001-activities/next-tasks-open-questions.md) |
| [002](specs/002-print-logs/feature-overview.md) | Print Logs: Buffer + PrintLogsFile with transaction IDs, lifecycle prints, and masked, encrypted log upload on report issue, every 2nd login, every 2nd error dialog and every 3 days | v1.3 | Committed on `testflight` @ `0b9ed818`. When `SaveErrorLog` is called: [rules §1.1](specs/002-print-logs/user-scenarios-rules.md). Uploads not checked on a device; 3 known upload problems (next tasks #1–#3). Q6 (tokens in uploads) and Q9 (`LogUploader` off) open. No Maestro flows. | [Next tasks](specs/002-print-logs/next-tasks-open-questions.md) |
| [004](specs/004-shifts/feature-overview.md) | Shifts: my shift calendar and the day's roster | v0.17 | Calendar + roster UI on `feature/shift-break-violation`, on the real shifts API (CL-18, `cd46be8b`); checked against real responses (2026-12-24), Development Temp only (B5). Colours, icons, holidays and change reasons from the API (CL-22, CL-23, `6b83785d`). Reset closes the filter sheet (CL-24, `1b5e4249`). No pull to refresh (CL-25, `60b68d9b`). Everyone in the roster, whatever the company (CL-26, `3ee57fff`). Moving the calendar selects the new page's first day (CL-19, not committed). 62 tests pass. Home calendar event pending (Q2). Not checked on a device. | [Next tasks](specs/004-shifts/next-tasks-open-questions.md) |
| [005](specs/005-breaks/feature-overview.md) | Breaks: Break button, menu and team break status | v0.15 | Built on `feature/shift-break-violation`, on the real API (`BreaksRepositoryImplementation` in `repository_injector.dart`). Today's timeline comes from the server's `timeline` (CL-15; codes Q12). Team break status uses GetMyTeamAttendance `onBreak` (CL-16; no late back, Q14). The break state loads again after a check in / out (CL-17, not committed). 104 break tests pass, 1 fails as before. Team permission pending (Q4). Not checked on a device. | [Next tasks](specs/005-breaks/next-tasks-open-questions.md) |
| [006](specs/006-violations/feature-overview.md) | Attendance violations: Home card, list with bulk decisions, details | v0.21 | On `feature/shift-break-violation`, on the real API; the new list API (status filter, server counts, `group`) committed at `97ee98fa` (CL-22). Files and timeline in the details (CL-30, `da465c65`); files can be added in the remark form again (CL-33). Labels per case and overtime texts (CL-25, UI only); Home card numbers from the new counts (CL-27, Q30 open). Seen on the test server in logs, not checked on a device. Notification code and team permission pending (Q1, Q2); Q26 – Q29 for backend. | [Next tasks](specs/006-violations/next-tasks-open-questions.md) |
| [010](specs/010-remember-me-biometric/feature-overview.md) | Remember Me and Biometric Login: business rules for staying signed in, where the biometric prompt appears, and what logout changes | v1.0 | Written from the code on `testflight` @ `0b9ed818`, 2026-12-24. Rules not approved yet. Not checked on a device. Q1–Q6 open. | [Next tasks](specs/010-remember-me-biometric/next-tasks-open-questions.md) |
| [009](specs/009-token-auth/feature-overview.md) | Token Auth: when the app logs in, saves and refreshes the token, and what happens on a 401 (7-day expiry, permission change) | v1.0 | Written from the code on `testflight` @ `0b9ed818` and app logs, 2026-12-24. Not checked on a device. Q1–Q8 open. | [Next tasks](specs/009-token-auth/next-tasks-open-questions.md) |
| [008](specs/008-home/feature-overview.md) | Home: what the Home tab does today (open, header, calendar, check in / out, refresh), saved as test scenarios before its refactor | v1.0 | Baseline written from the app on `feature/shift-break-violation`, 2026-12-10. Not checked on a device. Refactor not started. Q3–Q8 open. | [Next tasks](specs/008-home/next-tasks-open-questions.md) |
| [007](specs/007-v2-base-url-refresh/feature-overview.md) | v2 Base URL Refresh: fetch the company base URL again on app open and on Login while it has no `v2` (Android 1.3.15+, iOS 1.11.21+) | v1.0 | Written from the code on `testflight` @ `1f90b19f` (Android 1.3.18, iOS 1.11.23). 29 unit tests pass. Not checked on a device. Q1–Q5 open. | [Next tasks](specs/007-v2-base-url-refresh/next-tasks-open-questions.md) |
