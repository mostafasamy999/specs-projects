# 006 Attendance violations — User scenarios and rules

> **Doc v0.21 · 2026-12-24 · spec v0.21 · synced to changelog CL-33**
> What the feature must do. Where it is in the code: [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md).
> Rules marked **(Assumed)** are not confirmed yet; each one points to a question in [next-tasks-open-questions.md](next-tasks-open-questions.md).

## 1. Screen layout

```
#HomeScreen card ( between the calendar and the day's events, only when something waits )
   icon · "Attendance violations" · red badge ( remarks + decisions + overtime )
   "2 need your remark" ( red ) or "No action needed"
   "2 of your overtime waiting for manager" ( amber )
   "3 team violations to decide" ( manager )
   "2 team overtime to approve" ( manager, amber )

#ViolationsScreen
1- app bar ( back, "Attendance violations" )
2- My violations / My team ( manager only )
3- status chips ( All · 6, Pending · 1, Remarked · 4, Approved · 1, Rejected · 0 ); no Updated chip;
     counts from the server ( allCount, waitingCount, … ); a tap clears the cards and shows the loader
4a- pages of 20: at the end of the list the next page loads ( spinner, or "Couldn't load
     more violations" · Retry )
4- My team: "6 awaiting your decision" · "Select"   |   in select mode: check box "Select all (6)" · Cancel
5- cards ( newest first ): type icon by `code` ( check box in select mode ), type
     ( the server's `kindName` ), status pill ( the server's `statusText` ),
     employee ( My team ), date, minutes, whose turn ( "Add your remark", "Reason sent · accept or reject", … R12 )
6- select mode bottom bar: "Select the items to decide" or "3 of 6 selected" ( + the mix ),
     two buttons named after the picks ( R26 )
7- bulk sheet: the button's words ( "Remove 3 violations" ), the mix, hint, note, Cancel / confirm

#ViolationDetailsScreen
1- app bar ( back, "Violation details" or "Overtime details" )
2- info card: employee ( team ), type, date ( with the day name ), difference
     ( the API sends no shift, expected or actual )
3- remark card ( "Your remark" / "Employee remark", Edit remark )
     or the remark form ( text, files, Submit / Save ). The sent files
     are under the remark, a tap opens the preview ( R16b )
4- manager ( open team violation, under the "waiting for the employee" banner when
     there is no remark ): minutes ( ready to edit ), note field,
     the two buttons of the case ( R19 )   |   minutes changed: Cancel · Save update
5- note banner ( waiting for the manager / closed )
6- timeline, with a non-empty history and no remark form open ( R17a ): per step
     action ( or role ), time, who, "22 → 10 min", note
```

## 2. Rules

### Violations and their flow

| # | Rule | Why |
|---|---|---|
| R1 | The server finds the violations and names their type (`kindName`, in the user's language); `code` picks the icon (`in`, `out`, `over time` seen; an unknown code gets a default icon). **Overtime rows (`isOvertime`) are shown on a white card with an amber icon, status pill (while open) and hint line** (CL-25; before, the whole card was amber); the manager can decide them with no employee remark (CL-24). | Attendance policy. Changed in CL-15: the types come from the server. |
| R2 | Statuses: **pending** (API `waiting`: no remark, no decision) → **remarked** (waiting for the manager) → **approved** or **rejected** (closed). There is no updated status: a manager's update is an **approved** one with new minutes (R20, CL-20). A manager can also close a **pending** one (R18). The status is the server's `group` (CL-22): it follows HR's decision when HR decided, else the manager's, and reads overtime the right way. With no `group` the app works it out: no `managerDecision` → pending, or remarked with `hasExcuse`; `false` → approved; `true` → rejected. The pill shows the server's `statusText`; the status gives the colour and the chip. Text: "Pending" / "قيد الانتظار" (was "Initial" / "مبدئية", CL-22). | CL-12. Update merged into approved: user, 2026-12-15 (CL-20). `group`: backend PDF 2026-12-16 (CL-22). |
| R3 | A violation has **minutes** when the server sends `minutes` > 0; else none. After a manager's update the card reads "22 → 10 min" (`originalMinutes` → `minutes`). | CL-12: the minutes come from the server; no "Full shift". |
| R4 | A closed violation can't change. **Once a manager decided, the app shows no decision, and after an approve no remark form** (after a reject see R16d), even though the server still sends `canDecide: true` ("waiting for HR"). | Product owner, 2026-12-14 (Q15): the server's `canDecide` after a decision is a backend issue; R4 stays. |

### Home card

| # | Rule | Why |
|---|---|---|
| R5 | The card shows on #HomeScreen between the calendar and the selected day's events **only when something waits for the user**: their own violations with no remark, or (manager) team violations or team overtime; also when the user's own overtime waits for their manager (CL-28). Hidden before it loads. | Product owner: no empty card. |
| R6 | The red badge is the sum. Lines: "N need your remark" (red) or "No action needed"; for a manager also "N team violations to decide", and "N team overtime to approve" (amber, CL-25). Numbers (CL-27): team violations = `violationCount` and team overtime = `overtimeCount` of GetTeamViolations; my remarks = `violationCount` of GetMyViolations, at most its `waitingCount` (`violationCount` also counts the remarked ones). **The user's own overtime has its own line** "N of your overtime waiting for manager" (amber) = `overtimeCount` of GetMyViolations; it is not in the badge, as the user has nothing to do (CL-28). | |
| R7 | A tap opens #ViolationsScreen on **My team when only team violations wait** (none of the user's own needs a remark, at least one team violation or overtime needs a decision), else on **My violations**. It goes by the numbers on the card. Back on Home the numbers reload. | Where the work is. |
| R8 | The card loads once, then reloads when the user taps the Home tab again, the app comes back from the background, or the user comes back from the list. | Same as the rest of Home. |

### List

| # | Rule | Why |
|---|---|---|
| R9 | #ViolationsScreen opens from the Home card (R7), from #MoreScreen ("Attendance violations", on My violations) and from a notification (R33). | |
| R10 | **My team** shows only with the team attendance permission (`checkEssPermission(RequestTypeId.myTeamAttendance)`, id 6165, **to confirm, Q2**), on the list and the Home card. It holds the violations of the employees **whose direct manager is the user** (backend PDF, Q3 answered, CL-22); a user with no team gets 403 `NotManager`. | CL-15. Q3: CL-22. |
| R11 | Status chips: All, Pending, Remarked, Approved, Rejected (no Updated chip; an updated one is approved), each with its count **from the server**: All = `allCount`, the others `waitingCount`, `remarkedCount`, `approvedCount`, `rejectedCount`. The counts don't change with the chip. A chip loads the list again from page 1 in that status (`status` in the request): the old cards go, the loader shows, the chip numbers stay. **Only the server filters by status**: the app shows the cards as they come (CL-23). A count the server doesn't send shows 0. The list comes in **pages of 20**; the next page loads at the end of the list, while the pages loaded are fewer than the selected chip's count. Changing **My violations / My team** puts the chip back to All (and ends select mode). | Product owner, 2026-12-14 (Q22). Server filter and counts: backend PDF 2026-12-16 (CL-22). Server-only filter: user, 2026-12-17 (CL-23). |
| R12 | Cards are newest first **(Assumed, Q21c)**. The line under a card says whose turn it is: mine and pending "Add your remark" (red), mine and remarked "Waiting for manager"; mine and rejected none (R16d); own overtime with no remark "Waiting for manager"; team and remarked "Reason sent · accept or reject" (red), team and pending "No remark yet · apply or remove" (red), team overtime "Approve or reject overtime" (amber) (CL-25); none when closed. The app works out the turn itself: the server's `waitingMe` was always false (Q17). | The user sees what to do. |
| R13 | A tap opens #ViolationDetailsScreen with the violation from the list (there is no API for one violation); the details load its files and history. **After a save the details go back to the list**, which reloads (the API returns no violation), and the snack bar shows there. After a failed save the list also reloads on the way back. | CL-14 / CL-15. |
| R14 | Empty: "No attendance violations", or with a chip "No violations in this status". Error with Retry. No pull to refresh (CL-29). When a reload fails with cards on screen (back from the details, after a bulk decision) they stay, and a toast says "Couldn't refresh the list. Please try again." (CL-31). | |

### Employee: remark

| # | Rule | Why |
|---|---|---|
| R15 | On their own **pending** violation the employee writes a remark (**required**, up to 500 characters) and taps "Submit remark". It becomes **remarked**. | |
| R16 | While **remarked**, the employee can **Edit remark** ("Save remark") until the manager decides. The timeline replaces the remark and marks it "edited". | Product owner. |
| R15a | The remark (also an overtime reason) can have **files**: optional, several, from the camera, the gallery or the phone's files, as in add activity (CL-33). A tap on one opens the preview, the X takes it out. They are sent with the remark; if the save fails they stay in the form. Limits on size, type and number are not set (Q12). | User request, 2026-12-24 (CL-33). CL-25 had removed it; before that CL-5. |
| R16c | Once **any manager** approves or updates (an update is an approve, CL-20), the employee **can't change the remark or its files**, even from a form opened before. The server must refuse the save and the decision stays. The app shows **the server's message** (or "Couldn't save. Try again.") and keeps the form; going back reloads the list, which shows the decision. Once backend names the error for "already decided" (Q21a), the app will close the form and say "Closed by manager · no further action." | User request, 2026-12-01 (CL-8). Changed in CL-14: there is no API to load one violation again after a failure. Reject taken out: CL-21 (R16d). |
| R16d | After a manager **rejects** an own violation, the employee **can remark again**, when the server still sends `canRemark`. If the API sent a remark (`hasExcuse`), the remark card has **Edit remark** (R16, R16a); with no remark the empty "Submit remark" form shows (R15). It is **not their turn**: no red line, no "Waiting for manager", it doesn't count on the Home card (R5) or pick the tab (R7), and no "Closed" banner. After the save the server puts it back to **remarked** (`managerDecision: null`) **(Assumed, Q25)**, so the manager decides again (R18). | User request, 2026-12-15 (CL-21). |
| R16a | **Edit remark** changes the text and the files (CL-33): the form opens with the sent files; new ones can be added and sent ones taken out, on Save only. **Cancel** changes nothing. | Editing the text must not lose files. |
| R16b | The **employee and the manager** see the files under the remark, as on the activity details; a tap opens the preview (CL-30). They stay after the decision. The manager can't change them. Files with no remark text show too. With no files there is no section. | User request, 2026-12-24 (CL-30; CL-25 had hidden them): the manager decides with the proof. |
| R17a | The **timeline** is the last card. It shows whenever the history has steps, **also while the manager can decide**, under the buttons. It is hidden only while the employee writes or edits the remark. | User request, 2026-12-24 (CL-30). Before (CL-7) it never showed with an action. |
| R17 | Banners: own remarked "Sent to your manager · waiting for decision."; closed "Closed by manager · no further action.". An own rejected one the employee can still remark has neither (R16d). | |

### Manager: decision on one violation

| # | Rule | Why |
|---|---|---|
| R18 | The manager can decide **any open team violation, with or without the employee's remark**: approve, reject or update. With no remark, "The employee has not added a remark yet." (overtime: "… a reason.") shows above the decision. Only a **remarked** one is the manager's **turn**: it counts on the Home card (R5), has its own line (R12) and picks the tab (R7, R33). After a decision the employee can't add a remark (R16c). | User request, 2026-12-01 (CL-9). Answers Q4. |
| R19 | The two buttons are named after the case (CL-25): **without remark** "Remove violation" / "Apply violation"; **remarked** "Accept reason" / "Reject reason"; **overtime** "Approve overtime" / "Reject overtime". The first of each pair is the API's Approve, the second its Reject; other rules call them so. **The main button** (filled, last) is **Apply violation** (red) without a remark, else the Approve one (green); the other is outlined (CL-26). Both take an optional note to the employee (up to 500 characters). | |
| R20 | The **minutes are editable as soon as the screen opens** (no Update button), filled with the original. They show only for a violation the manager can decide (R18) with minutes > 0. While they are the original, the buttons are the two of R19. Once they change (an empty field too), the buttons are **Cancel** (the original comes back) and **Save update**, and the note is the optional reason. New minutes: **0 to the original**, a whole number. The card then reads "22 → 10 min". **Save update saves an Approve** with the new minutes; the toast is the Approve one of R21 (CL-20, Q16). Approve and Reject keep the minutes. | Fewer taps (user request, 2026-12-01). A decision is final (R4), so Approve or Reject must not drop typed minutes. An update can only lower a violation. |
| R21 | Every save shows a snack bar named after the case ("Violation removed", "Reason rejected", "Overtime approved", …; CL-25), or on a failure the server's message, else "Couldn't save. Try again." | |

### Manager: several at once (select mode)

| # | Rule | Why |
|---|---|---|
| R22 | On **My team**, "Select" above the cards, or a **long press** on an open card, starts select mode (the long-pressed card comes picked). | Product owner, 2026-11-29: multi-select. Accept or reject only since CL-4. |
| R23 | Only **open** team violations (pending or remarked) can be picked. The closed ones are faded and their tap does nothing. In select mode a tap picks / unpicks instead of opening the details. | Same rule as R18. |
| R24 | The row above the cards shows, before select mode, "6 awaiting your decision" (the loaded cards that can be picked; "20+" while more pages are left) and **Select**; in select mode a check box **Select all (6)** (a second tap clears) and **Cancel**. The bottom bar shows "Select the items to decide", then "3 of 6 selected". Back leaves select mode first. | Design 2026-12-24 (CL-25). |
| R25 | A status chip that hides a picked card **drops it**, so the bar never acts on cards the manager can't see. A reload drops one that was decided meanwhile. | |
| R26 | The bottom bar has two buttons, off while nothing is picked ("Reject" / "Accept"). They follow the picks: without remark "Apply / Remove 2 violations"; remarked "Reject / Accept 2 reasons"; overtime "Reject / Approve overtime (2)"; remarked and without remark together "Apply / Remove 3 violations"; overtime with violations "Reject all (3) / Accept all (3)". With more than one case the mix shows: "1 remarked · 1 without remark · 1 overtime". The main button is **Apply** whenever the words are Apply / Remove, else the accept one (R19, CL-26). Each opens a sheet with the same words, an optional note, Cancel and the confirm button. | A bulk action asks once more. Labels: user, 2026-12-24 (CL-25). |
| R27 | The **same note** goes to every employee. | |
| R28 | **No bulk Update.** Minutes are changed one violation at a time, in its details (R20). | User request, 2026-12-01 (CL-4). |
| R29 | **Partial:** the server saves the ones it can and lists the others. All saved: R30. Some saved: "2 of 3 saved. The others couldn't be saved.", select mode stays with the ones still open picked. None saved: "Couldn't save. Try again.", the picks stay. The list reloads every time. | Backend, 2026-12-14 (Q6 closed): `savedCount` + `failed[]`. Changed in CL-14. |
| R30 | When all are saved the list reloads, select mode ends and a snack bar says what was done ("3 violations removed", "2 reasons accepted", mixed: "3 items decided"). | |

### General

| # | Rule | Why |
|---|---|---|
| R31 | The screens' accent (chips, tabs, focused fields, picks) is the **primary** colour, not black. | Product owner, 2026-11-29. |
| R32 | English and Arabic, RTL in Arabic. Dates keep the digits 0–9 in Arabic. | App standard. |
| R33 | A violation notification (push, or in #NotificationsScreen) opens #ViolationsScreen on the tab of the R7 rule, from **fresh data**: both lists load, then the tab is picked by the server's counts: My team when it has waiting or remarked ones and the user has no remark to write (their own waiting overtime doesn't count) (CL-31). A tab or chip the user taps meanwhile wins. If the user's own list fails, the error shows and Retry picks again; if only the team's fails, My violations shows. Back on Home the card reloads. The `view` code `attendanceViolationDetails` is **(Assumed, Q1)**. | User request, 2026-12-01 (CL-6). Home's numbers may be old, or not loaded when the notification opens the app. |

## 3. Scenarios

**S1. Late check in.** Ahmed checks in at 08:18 for an 08:00 shift. On Home the card reads "1 need your remark". He taps it: My violations, "Late check-in · Pending · 18 min · Add your remark". He opens it, writes "Traffic" and taps Submit remark: "Remark sent to your manager".

**S1a. Remark with files.** Ahmed's remark "Traffic" has a photo he added in the form (R15a). Omar opens the violation, taps the photo to see it, reads the timeline under the buttons, then decides.

**S2. Change the remark.** Before the manager decides, Ahmed taps Edit remark, writes "Accident on the ring road" and saves. He is back on the list: "Remark updated".

**S2a. Too late to change.** Ahmed has Edit remark open when Omar approves. Ahmed taps Save remark: the server refuses it and its message shows; the form stays. He goes back: the list shows the violation approved, with his first remark. (Q21a: once backend names that error, the form closes with "Closed by manager · no further action.")

**S3. Manager approves one.** Omar's Home card reads "1 team violation awaiting your decision". He opens My team, taps Khalid's late check in, writes "OK this time" and taps Approve: "Violation approved". The card is gone from Home.

**S4. Manager updates one.** Omar opens Khalid's 35 min late check in, changes the minutes to 10, taps Save update. "Violation approved". The card reads "35 → 10 min" with the Approved colour.

**S5. Several at once.** Omar has 5 open team violations, one with no remark. He taps Select, then Select all, then Approve; the sheet reads "Approve 5 violations"; he confirms. "5 violations approved", select mode ends.

**S6. Minutes are not changed in bulk.** Omar picks a 35 min and a 12 min late check in: the bar has only Reject and Approve. To change the minutes he leaves select mode and opens each one (S4).

**S7. Decided meanwhile.** Omar picks two violations; another manager rejects one of them first. Omar taps Approve: the server saves the other one: "1 of 2 violations saved. The others couldn't be saved."; after the reload the rejected one is closed and no longer picked.

**S8. Before the remark.** Omar opens Sara's absence (pending): "Waiting for the employee to add a remark.", then the minutes, Reject and Approve. He can decide now or wait. If he approves, Sara can't add a remark any more. On Home it doesn't count as waiting for him.

**S9. Remark again after a reject.** Omar rejects Ahmed's late check in. Ahmed opens it: his old remark shows with Edit remark, no "Closed" banner, and Home doesn't count it. He changes the remark and saves: "Remark updated". The server puts it back to remarked, and Omar sees "Needs your decision" again. Had Ahmed sent no remark before the reject, the empty "Submit remark" form shows instead.
