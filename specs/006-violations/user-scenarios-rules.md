# 006 Attendance violations — User scenarios and rules

> **Doc v0.1 · 2026-11-29 · spec v0.1 · synced to changelog CL-1**
> What the feature must do. Where it is in the code: [current-state-codebase-logic-tech.md](current-state-codebase-logic-tech.md).
> Rules marked **(Assumed)** are not confirmed yet; each one points to a question in [next-tasks-open-questions.md](next-tasks-open-questions.md).

## 1. Screen layout

```
#HomeScreen card ( above the calendar, only when something waits )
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
6- select mode bottom bar: Reject · Update · Approve
7- bulk sheet: "Approve 3 violations", hint, minutes ( Update ), note, Cancel / confirm

#ViolationDetailsScreen
1- app bar ( back, "Violation details" )
2- info card: employee ( team ), type, date, shift, expected, actual, difference
3- remark card ( "Your remark" / "Employee remark", Edit remark ) or the remark form
4- note banner ( waiting for the employee / waiting for the manager / closed )
5- timeline ( system, employee, manager: status, who, time, note, "edited" )
6- manager: note field + Reject · Update · Approve, or the "Update violation" form
```

## 2. Rules

### Violations and their flow

| # | Rule | Why |
|---|---|---|
| R1 | Types: **late check in**, **early check out**, **missed check out**, **absence (no punch)**, **break overrun**, **punch outside location**. The server finds them. | Attendance policy. |
| R2 | Statuses: **initial** (waiting for the employee's remark) → **remarked** (waiting for the manager) → **approved**, **rejected** or **updated** (closed). | |
| R3 | Late, early, absence and break overrun have **minutes** (the difference); missed check out and outside location have none. Absence shows "Full shift". | |
| R4 | A closed violation can't change. | |

### Home card

| # | Rule | Why |
|---|---|---|
| R5 | The card shows on #HomeScreen above the calendar **only when something waits for the user**: their own violations with no remark, or (manager) team violations remarked and not decided. Hidden before it loads. | Product owner: no empty card. |
| R6 | The red badge is the sum. Lines: "N need your remark" (red) or "No action needed"; for a manager also "N team violation awaiting your decision". | |
| R7 | A tap opens #ViolationsScreen on **My violations** while one needs the user's remark, else on **My team**. Back on Home the numbers reload. | Where the work is. |
| R8 | The card loads once, then reloads when the user taps the Home tab again, the app comes back from the background, or the user comes back from the list. | Same as the rest of Home. |

### List

| # | Rule | Why |
|---|---|---|
| R9 | #ViolationsScreen opens from the Home card (R7) and from #MoreScreen ("Attendance violations", on My violations). | |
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
| R17 | Banners: own remarked "Sent to your manager · waiting for decision."; closed "Closed by manager · no further action." | |

### Manager: decision on one violation

| # | Rule | Why |
|---|---|---|
| R18 | The manager decides only a **remarked team** violation. A team violation still **initial** shows "Waiting for the employee to add a remark." and no decision. **(Assumed, Q4)** | The employee explains first. |
| R19 | **Approve** and **Reject** take an optional note to the employee (up to 500 characters). | |
| R20 | **Update** opens "Update violation": new minutes (**0 to the original**, a whole number) and an optional reason; "Save update". It shows only for a violation with minutes > 0. The card then reads "22 → 10 min". | An update can only lower a violation. |
| R21 | Every save shows a snack bar ("Violation approved", …) or "Couldn't save. Try again." | |

### Manager: several at once (select mode)

| # | Rule | Why |
|---|---|---|
| R22 | On **My team**, "Select" above the cards, or a **long press** on a card waiting for the manager, starts select mode (the long-pressed card comes picked). | Product owner, 2026-11-29: multi-select to accept, reject or update. |
| R23 | Only **remarked** team violations can be picked. The others are faded and their tap does nothing. In select mode a tap picks / unpicks instead of opening the details. | Same rule as R18. |
| R24 | The row above the cards shows "N selected" (or "Pick the violations to decide"), **Select all / Clear all** (the shown cards that can be picked) and **Cancel**. Back leaves select mode first. | |
| R25 | A status chip that hides a picked card **drops it**, so the bar never acts on cards the manager can't see. A reload drops one that was decided meanwhile. | |
| R26 | The bottom bar has **Reject · Update · Approve**, off while nothing is picked. Each opens a sheet: "Approve 3 violations", an optional note, Cancel and the confirm button. | A bulk action asks once more. |
| R27 | The **same note** goes to every employee. | |
| R28 | Bulk **Update** sets the **same minutes on each one**, from 0 up to the **shortest** picked violation's minutes. It is off when a picked one has no minutes, with the line "Update works only when every picked one has minutes". **(Assumed, Q5)** | An update can only lower a violation. |
| R29 | **All or nothing:** if one of them can no longer be decided, none changes; the error snack bar shows, the picks stay and the list reloads. **(Assumed, Q6)** | No half-done bulk action. |
| R30 | On success the cards change, select mode ends and a snack bar says "3 violations approved". | |

### General

| # | Rule | Why |
|---|---|---|
| R31 | The screens' accent (chips, tabs, focused fields, picks) is the **primary** colour, not black. | Product owner, 2026-11-29. |
| R32 | English and Arabic, RTL in Arabic. Dates keep the digits 0–9 in Arabic. | App standard. |
| R33 | A "New attendance violation" notification opens #ViolationDetailsScreen on it. **Not built** (Q1). | |

## 3. Scenarios

**S1. Late check in.** Ahmed checks in at 08:18 for an 08:00 shift. On Home the card reads "1 need your remark". He taps it: My violations, "Late check-in · Initial · 18 min · Add your remark". He opens it, writes "Traffic" and taps Submit remark: "Remark sent to your manager".

**S2. Change the remark.** Before the manager decides, Ahmed taps Edit remark, writes "Accident on the ring road" and saves. The timeline shows the new remark, "edited".

**S3. Manager approves one.** Omar's Home card reads "1 team violation awaiting your decision". He opens My team, taps Khalid's late check in, writes "OK this time" and taps Approve: "Violation approved". The card is gone from Home.

**S4. Manager updates one.** Omar opens Khalid's 35 min late check in, taps Update, enters 10, saves. The card reads "35 → 10 min · Updated".

**S5. Several at once.** Omar has 4 remarked team violations. He taps Select, then Select all, then Approve; the sheet reads "Approve 4 violations"; he confirms. "4 violations approved", select mode ends.

**S6. Bulk update.** Omar picks a 35 min and a 12 min late check in and taps Update: the sheet allows up to 12. He adds a missed check out: Update turns off with "Update works only when every picked one has minutes".

**S7. Decided meanwhile.** Omar picks two violations; another manager rejects one of them first. Omar taps Approve: "Couldn't save. Try again."; nothing changed; after the reload only the other one stays picked.

**S8. Waiting for the employee.** Omar opens Sara's absence (initial): "Waiting for the employee to add a remark." and no buttons. In select mode her card is faded.
