# 006 Attendance violations — User scenarios and rules

> **Doc v0.9 · 2026-12-01 · spec v0.9 · synced to changelog CL-9**
> What the feature must do. Where it is in the code: [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md).
> Rules marked **(Assumed)** are not confirmed yet; each one points to a question in [next-tasks-open-questions.md](next-tasks-open-questions.md).

## 1. Screen layout

```
#HomeScreen card ( between the calendar and the day's events, only when something waits )
   icon · "Attendance violations" · red badge ( remarks + decisions )
   "2 need your remark" ( red ) or "No action needed"
   "3 team violation awaiting your decision" ( manager )

#ViolationsScreen
1- app bar ( back, "Attendance violations" )
2- My violations / My team ( manager only )
3- status chips ( All · 6, Initial · 1, Remarked · 4, Approved · 1, Rejected, Updated )
4- My team: "Select" link   |   in select mode: "2 selected" · Select all / Clear all · Cancel
5- cards ( newest first ): type icon ( check box in select mode ), type, status pill,
     employee ( My team ), date, minutes, whose turn ( "Add your remark", "Needs your decision", … )
6- select mode bottom bar: Reject · Approve
7- bulk sheet: "Approve 3 violations", hint, note, Cancel / confirm

#ViolationDetailsScreen
1- app bar ( back, "Violation details" )
2- info card: employee ( team ), type, date, shift, expected, actual, difference
3- remark card ( "Your remark" / "Employee remark", its files, Edit remark )
     or the remark form ( text, files + "Add attachment", Submit / Save )
4- manager ( open team violation, under the "waiting for the employee" banner when
     there is no remark ): minutes ( ready to edit ), note field,
     Reject · Approve   |   minutes changed: Cancel · Save update
5- note banner ( waiting for the manager / closed )
6- timeline, only with no action open ( R17a ) ( system, employee, manager: status,
     who, time, note, "edited" )
```

## 2. Rules

### Violations and their flow

| # | Rule | Why |
|---|---|---|
| R1 | Types: **late check in**, **early check out**, **missed check out**, **absence (no punch)**, **break overrun**, **punch outside location**. The server finds them. | Attendance policy. |
| R2 | Statuses: **initial** (waiting for the employee's remark) → **remarked** (waiting for the manager) → **approved**, **rejected** or **updated** (closed). A manager can also close an **initial** one (R18). | |
| R3 | Late, early, absence and break overrun have **minutes** (the difference); missed check out and outside location have none. Absence shows "Full shift". | |
| R4 | A closed violation can't change. | |

### Home card

| # | Rule | Why |
|---|---|---|
| R5 | The card shows on #HomeScreen between the calendar and the selected day's events **only when something waits for the user**: their own violations with no remark, or (manager) team violations remarked and not decided. Hidden before it loads. | Product owner: no empty card. |
| R6 | The red badge is the sum. Lines: "N need your remark" (red) or "No action needed"; for a manager also "N team violation awaiting your decision". | |
| R7 | A tap opens #ViolationsScreen on **My team when only team violations wait** (none of the user's own needs a remark, at least one team violation needs a decision), else on **My violations**. It goes by the numbers on the card. Back on Home the numbers reload. | Where the work is. |
| R8 | The card loads once, then reloads when the user taps the Home tab again, the app comes back from the background, or the user comes back from the list. | Same as the rest of Home. |

### List

| # | Rule | Why |
|---|---|---|
| R9 | #ViolationsScreen opens from the Home card (R7), from #MoreScreen ("Attendance violations", on My violations) and from a notification (R33). | |
| R10 | **My team** shows only for a manager (team permission, Q2). It holds the violations of everyone under them. **(Assumed, Q3)** | |
| R11 | Status chips: All and each status, each with its count. Changing **My violations / My team** puts the chip back to All (and ends select mode). | |
| R12 | Cards are newest first. The line under a card says whose turn it is: mine and initial "Add your remark" (red), mine and remarked "Waiting for manager"; team and remarked "Needs your decision" (red), team and initial "Waiting for employee remark"; none when closed. | The user sees what to do. |
| R13 | A tap opens #ViolationDetailsScreen. When a remark or a decision was saved there, the list reloads on the way back. | |
| R14 | Empty: "No attendance violations", or with a chip "No violations in this status". Error with Retry. Pull to refresh. | |

### Employee: remark

| # | Rule | Why |
|---|---|---|
| R15 | On their own **initial** violation the employee writes a remark (**required**, up to 500 characters) and taps "Submit remark". It becomes **remarked**. | |
| R16 | While **remarked**, the employee can **Edit remark** ("Save remark") until the manager decides. The timeline replaces the remark and marks it "edited". | Product owner. |
| R15a | The remark can have **files** (optional, several), as in add activity: camera, gallery or files; a tap opens the preview, the X removes one. The text is still required. The same file (same path) is not added twice. They are uploaded with the remark; if that fails they stay in the form. No limit on size, type or number yet **(Assumed, Q12)**. | User request, 2026-12-01 (CL-5). |
| R16c | Once **any manager** approves, rejects or updates, the employee **can't change the remark or its files**, even from a form opened before. The save is refused and the decision stays. The screen then shows the decision, closes the form (what was typed is not saved) and says "Closed by manager · no further action." Any other failure keeps the form, to try again (R21). | User request, 2026-12-01 (CL-8). A late save must not undo a decision (R4). |
| R16a | **Edit remark** opens with the sent files. Saving keeps the ones still there, adds the new ones and removes the ones taken out. **Cancel** changes none. | Editing the text must not lose files. |
| R16b | The **employee and the manager** see the files under the remark, as on the activity details; a tap opens the preview. They stay after the decision. The manager can't change them. With no files there is no section. | The manager decides with the proof. |
| R17a | The **timeline never shows with an action**: it is hidden while the employee writes or edits the remark, and while the manager can decide (R18), remark or not. It shows when the employee waits for the manager, and once the violation is closed. | User request, 2026-12-01 (CL-7): the action comes first. |
| R17 | Banners: own remarked "Sent to your manager · waiting for decision."; closed "Closed by manager · no further action." | |

### Manager: decision on one violation

| # | Rule | Why |
|---|---|---|
| R18 | The manager can decide **any open team violation, with or without the employee's remark**: approve, reject or update. With no remark, "Waiting for the employee to add a remark." shows above the decision. Only a **remarked** one is the manager's **turn**: it counts on the Home card (R5), says "Needs your decision" (R12) and picks the tab (R7, R33). After a decision the employee can't add a remark (R16c). | User request, 2026-12-01 (CL-9). Answers Q4. |
| R19 | **Approve** and **Reject** take an optional note to the employee (up to 500 characters). | |
| R20 | The **minutes are editable as soon as the screen opens** (no Update button), filled with the original. They show only for a violation the manager can decide (R18) with minutes > 0. While they are the original, the buttons are **Reject** and **Approve**. Once they change (an empty field too), the buttons are **Cancel** (the original comes back) and **Save update**, and the note is the optional reason. New minutes: **0 to the original**, a whole number. The card then reads "22 → 10 min". | Fewer taps (user request, 2026-12-01). A decision is final (R4), so Approve or Reject must not drop typed minutes. An update can only lower a violation. |
| R21 | Every save shows a snack bar ("Violation approved", …) or "Couldn't save. Try again." | |

### Manager: several at once (select mode)

| # | Rule | Why |
|---|---|---|
| R22 | On **My team**, "Select" above the cards, or a **long press** on an open card, starts select mode (the long-pressed card comes picked). | Product owner, 2026-11-29: multi-select. Accept or reject only since CL-4. |
| R23 | Only **open** team violations (initial or remarked) can be picked. The closed ones are faded and their tap does nothing. In select mode a tap picks / unpicks instead of opening the details. | Same rule as R18. |
| R24 | The row above the cards shows "N selected" (or "Pick the violations to decide"), **Select all / Clear all** (the shown cards that can be picked) and **Cancel**. Back leaves select mode first. | |
| R25 | A status chip that hides a picked card **drops it**, so the bar never acts on cards the manager can't see. A reload drops one that was decided meanwhile. | |
| R26 | The bottom bar has **Reject · Approve**, off while nothing is picked. Each opens a sheet: "Approve 3 violations", an optional note, Cancel and the confirm button. | A bulk action asks once more. |
| R27 | The **same note** goes to every employee. | |
| R28 | **No bulk Update.** Minutes are changed one violation at a time, in its details (R20). | User request, 2026-12-01 (CL-4). |
| R29 | **All or nothing:** if one of them can no longer be decided, none changes; the error snack bar shows, the picks stay and the list reloads. **(Assumed, Q6)** | No half-done bulk action. |
| R30 | On success the cards change, select mode ends and a snack bar says "3 violations approved". | |

### General

| # | Rule | Why |
|---|---|---|
| R31 | The screens' accent (chips, tabs, focused fields, picks) is the **primary** colour, not black. | Product owner, 2026-11-29. |
| R32 | English and Arabic, RTL in Arabic. Dates keep the digits 0–9 in Arabic. | App standard. |
| R33 | A violation notification (push, or in #NotificationsScreen) opens #ViolationsScreen on the tab of the R7 rule, from **fresh data**: both lists load, then the tab is picked. A tab the user taps meanwhile wins. If the user's own list fails, the error shows and Retry picks again; if only the team's fails, My violations shows. Back on Home the card reloads. The `view` code `attendanceViolationDetails` is **(Assumed, Q1)**. | User request, 2026-12-01 (CL-6). Home's numbers may be old, or not loaded when the notification opens the app. |

## 3. Scenarios

**S1. Late check in.** Ahmed checks in at 08:18 for an 08:00 shift. On Home the card reads "1 need your remark". He taps it: My violations, "Late check-in · Initial · 18 min · Add your remark". He opens it, writes "Traffic" and taps Submit remark: "Remark sent to your manager".

**S1a. Remark with files.** Ahmed writes "Traffic", taps Add attachment, takes a photo and submits. The photo shows under his remark. Omar opens the violation, taps the photo to see it, then decides.

**S2. Change the remark.** Before the manager decides, Ahmed taps Edit remark, writes "Accident on the ring road" and saves. The timeline shows the new remark, "edited".

**S2a. Too late to change.** Ahmed has Edit remark open when Omar approves. Ahmed taps Save remark: "Closed by manager · no further action." The form closes, the violation is approved and his first remark stays.

**S3. Manager approves one.** Omar's Home card reads "1 team violation awaiting your decision". He opens My team, taps Khalid's late check in, writes "OK this time" and taps Approve: "Violation approved". The card is gone from Home.

**S4. Manager updates one.** Omar opens Khalid's 35 min late check in, changes the minutes to 10, taps Save update. The card reads "35 → 10 min · Updated".

**S5. Several at once.** Omar has 5 open team violations, one with no remark. He taps Select, then Select all, then Approve; the sheet reads "Approve 5 violations"; he confirms. "5 violations approved", select mode ends.

**S6. Minutes are not changed in bulk.** Omar picks a 35 min and a 12 min late check in: the bar has only Reject and Approve. To change the minutes he leaves select mode and opens each one (S4).

**S7. Decided meanwhile.** Omar picks two violations; another manager rejects one of them first. Omar taps Approve: "Couldn't save. Try again."; nothing changed; after the reload only the other one stays picked.

**S8. Before the remark.** Omar opens Sara's absence (initial): "Waiting for the employee to add a remark.", then the minutes, Reject and Approve. He can decide now or wait. If he approves, Sara can't add a remark any more. On Home it doesn't count as waiting for him.
