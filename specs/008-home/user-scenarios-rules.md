# 008 Home — User scenarios and rules

> **Doc v1.0 · 2026-12-10 · spec v1.0 · synced to changelog CL-1**
> What #HomeScreen does **today, before the refactor**. It is the baseline to test against after each refactor pass.
> Written from reading the app, **not checked on a device yet**. Run the scenarios once before the refactor and fix this file where the app differs.
> Rules marked **(Known problem)** describe what the app does today even though it looks wrong. They are written down so nobody "fixes" them by accident, and so the planned change is clear.

## 1. Screen layout

```
#HomeScreen ( first tab of the bottom bar )
1- header: photo with a green dot · "Welcome back" · name · position · bell with a count
2- calendar: title · Month / Week switch · the calendar ( week by default ) with marks on days
3- attendance violations card ( only when something waits, see 006 )
4- selected day: "Tue, 15 December" · "3 events" · the events of that day
5- AI button ( floats above the bottom bar, at the end side )
6- bottom bar ( fixed ): Check in ( time ) · Check out ( time ) · Break ( see 005 )
```

Parts 1 to 4 scroll together. Part 6 does not scroll.

## 2. Rules

### Opening Home

| # | Rule | Note |
|---|---|---|
| R1 | The name, position and photo show **at once** from what the phone saved at login, before any request answers. | |
| R2 | Home then loads: today's **check-in time**, **check-out time** and the **notification count**. | One request, called "the dashboard" below. |
| R3 | Home also loads the user's **salary and currency** and saves them on the phone. Home shows nothing from them, but Payslip and the request screens (leave, loan, air ticket and others) use them. | Must keep working after the refactor. |
| R4 | The calendar loads the marks of the **current month** and the events of **today**. | |
| R5 | The violations card and the Break button load by themselves (006 R8, 005). | |
| R6 | Punches saved on the phone while offline are **sent when Home opens**. If they are sent, the saved list is cleared. | The user sees nothing when it works. |
| R7 | If saved punches remain and the newest is older than the allowed offline days, a message says the offline limit was passed. | |
| R8 | If there is no internet and the company has no offline mode, a message says "No internet connection…". | |
| R9 | The question **"Enable biometric sign-in?"** shows once for each account, only when Home is the screen on top. | |
| R10 | **(Known problem)** While the dashboard loads the first time there is **no loading look**: the times are empty and the bell has no count. If it fails there is **no message**. | Planned change: a loading look and an error look. |
| R11 | **(Known problem)** If the salary request fails, a message dialog shows the error text with a **success icon**. | Planned change: error icon. |

### Header

| # | Rule | Note |
|---|---|---|
| R12 | A tap on the header (not the bell) opens #ProfileScreen. Coming back reloads nothing. | |
| R13 | The bell shows the notification count from the dashboard. No count shows when it is 0. | |
| R14 | A tap on the bell opens #NotificationsScreen. | |
| R15 | Back from #NotificationsScreen: the violations card **always** reloads. | A violation notification may have been handled. |
| R16 | Back from #NotificationsScreen **after a notification was read or changed**: a full-screen loader shows, the dashboard reloads (new bell count) and the counts on the bottom tabs reload. | |
| R17 | Back from #NotificationsScreen with **nothing read**: no loader, no dashboard reload. | |

### Calendar

| # | Rule | Note |
|---|---|---|
| R18 | The calendar opens in **Week** view on today. Month / Week switch and a swipe up or down on the calendar change the view. No request is made for that. | |
| R19 | A tap on a day selects it: the title under the calendar changes and that day's events load. A shimmer shows while they load. | |
| R20 | Moving to another week or month loads the marks of that month and the events of the first shown day. | |
| R21 | Picking a month from the month dialog loads that month's marks, selects **day 1** and loads its events. | |
| R22 | The count next to the date ("3 events") shows only when the day has events. | |
| R23 | **(Known problem)** If a calendar request fails, nothing is shown: the old marks and events stay. | |
| R24 | **(Known problem)** When Home refreshes (R35, R37), the calendar loads **today's** events and the current month again, but the date title keeps the day the user picked. The title and the list can disagree. | Planned change. |

### Bottom bar: Check in and Check out

| # | Rule | Note |
|---|---|---|
| R25 | Each button shows its time under the label once it is done today. | |
| R26 | **Check in** is highlighted when the user has not checked in, or has already checked out. **Check out** is highlighted when the user has checked in and not checked out. Both buttons always work. | |
| R27 | A tap checks, in this order, and stops at the first one that fails: (1) location service is on, (2) location permission, (3) trusted time from the network, (4) camera permission, (5) the saved reference photo, when the company uses face match. | Each stop shows its own message or settings dialog. |
| R28 | Without trusted time the punch is refused with a message asking to restore the internet. | |
| R29 | **(Known problem)** If the trusted time was never read since Home opened, a tap can do **nothing at all** (no message). | Planned change: always show the message. |
| R30 | Company **without** face match: a loader "Loading & Location & Wi-Fi" shows, then the punch is sent. No camera. | |
| R31 | Company **with** face match: the camera opens (with a liveness check when the company uses it). Leaving the camera without a photo cancels the punch quietly. With a photo, the loader shows and the punch is sent. | |
| R32 | The app finds the user's position and, when the company has checked locations, tests the location and that location's Wi-Fi name. With no checked locations both pass. | |
| R33 | Results, one dialog each: **success** "attendance recorded"; **wrong Wi-Fi**; **outside the location**; **face does not match**; **error** with the server's text, or "please enable internet" when there is no connection. If several fail, Wi-Fi is told first, then location, then face. | |
| R34 | After a success the times on the bar update and the highlight moves (R26). | |
| R34a | The punch time is the trusted network time moved by the company's time zone setting, never the phone clock. | |
| R34b | Company **with offline mode**: the punch is saved on the phone first, then **all** saved punches are sent together. Without offline mode only this punch is sent. | |
| R34c | **(Known problem)** Two fast taps are not blocked. | Planned change. |

### When Home refreshes

"Refresh" below means: dashboard + calendar (today) + Break + violations card. The salary is **not** loaded again.

| # | Rule | Note |
|---|---|---|
| R35 | The app comes back from the background **while the Home tab is selected**: refresh, with no loader. | Also when another screen is open on top of Home. |
| R36 | The app comes back from the background while another tab is selected: nothing on Home. | It refreshes later by R37. |
| R37 | The user comes back to the Home tab from another tab (a tap, or Android back on another tab): Home scrolls to the top and refreshes. | |
| R38 | A tap on the Home tab while already on Home: nothing. | |
| R39 | Pulling the notification shade or a system dialog (app not really in the background): nothing. | |
| R40 | **(Known problem)** The internet goes off and comes back **after Home loaded once**: Home does **not** reload. | Decided 2026-12-10: Home will reload. |
| R41 | The internet comes back when the first load did not finish: Home loads the dashboard and the salary. | |
| R42 | Android back on the Home tab asks "exit the app?". | |

### Push notification tap

| # | Rule | Note |
|---|---|---|
| R43 | A notification for another subscriber than the one logged in shows a dialog (log out or cancel). Nothing opens. | |
| R44 | Any other tap first closes the screens open above the main screen. | |
| R45 | **Attendance violation**: the Home tab is selected and #ViolationsScreen opens. Back on Home: refresh. | See 006 R33. |
| R46 | **Task or visit**: the Activities tab opens with the item. **Payslip**: the Payslip tab opens on that month. **Other requests**: the Requests tab opens with the request. Home refreshes only when the user returns to its tab (R37). | |
| R47 | **Announcement or unknown type**: a dialog with the message only. | |
| R48 | A notification that only **arrives** while the app is open changes nothing on Home; the bell count updates at the next refresh. | To confirm on a device. |

### Other

| # | Rule | Note |
|---|---|---|
| R49 | The AI button opens the AI chat. Coming back reloads nothing. | |
| R50 | With no real internet, a full-screen offline cover shows over the whole app with **Retry**, and **open offline attendance** when the company allows it. Opening offline attendance closes Home; coming back opens Home new, as in R1–R9. | App-wide, not only Home. |
| R51 | When the cover goes away because the internet is back, Home is not told (R40). | |
| R52 | English and Arabic, RTL in Arabic. | |
| R53 | **(Known problem)** Some messages are fixed text in one language: the trusted-time message (Arabic), "Loading...", "No internet connection…", the offline limit message. | Planned change. |
| R54 | **(To check)** After log out and log in as another user, the old user's check-in and check-out times may show for a moment until the dashboard answers. | Planned change. |

## 3. Refresh table

| What happened | Times + bell | Calendar | Break | Violations card | Salary | Tab counts |
|---|---|---|---|---|---|---|
| Home opens | yes | yes | yes | yes | yes | yes |
| Back from background, Home tab | yes | today | yes | yes | no | no |
| Back from background, other tab | no | no | no | no | no | no |
| Back to the Home tab | yes | today | yes | yes | no | no |
| Back from notifications, something read | yes, with loader | no | no | yes | no | yes |
| Back from notifications, nothing read | no | no | no | yes | no | no |
| Back from violations (card tap) | no | no | no | yes | no | no |
| Back from violations (push tap) | yes | today | yes | yes | no | no |
| After check in / check out | yes | no | no | no | no | no |
| Break started or ended | no | no | yes | no | no | no |
| Internet back, Home already loaded | no | no | no | no | no | no |
| Back from profile or AI chat | no | no | no | no | no | no |

## 4. Scenarios

Each scenario has **Do**, **Expect** (today) and **After refactor** (same, or what changes and in which pass of the refactor plan).

### Opening

**S1. Open Home with internet.**
Do: log in and reach Home.
Expect: name, position and photo show at once. A moment later the bell count and today's check-in / check-out times show. The calendar is in Week view on today with marks and today's events. The violations card shows only if something waits. The Break button shows only if the user's rule shows it.
After refactor: same.

**S2. Salary is ready for other screens.**
Do: after S1 open Payslip, then start a leave request.
Expect: salary and currency show correctly on both.
After refactor: same.

**S3. Biometric question.**
Do: log in with an account that was never asked.
Expect: "Enable biometric sign-in?" shows once on Home. Close the app and open it again: it does not show again.
After refactor: same.

**S4. Saved offline punches.**
Do: make a punch in offline attendance, get the internet back, open Home.
Expect: no message. The punch is on the server and the saved list is empty.
After refactor: same.

**S5. Open Home with no internet (company without offline mode).**
Do: turn the internet off, open the app to Home.
Expect: the offline cover shows. Under it, name and photo show, times and bell are empty. "No internet connection…" message.
After refactor: same until pass 6 (loading and error look).

### Header and notifications

**S6. Profile.**
Do: tap the header, then back.
Expect: #ProfileScreen opens. Back on Home nothing reloads.
After refactor: same.

**S7. Read a notification.**
Do: bell count is 3. Tap the bell, open one unread notification, go back to Home.
Expect: a full-screen loader, then the bell shows 2. The counts on the bottom tabs update. The violations card reloads.
After refactor: same.

**S8. Open notifications and read nothing.**
Do: tap the bell, go back.
Expect: no loader. The bell count stays. Only the violations card reloads.
After refactor: same.

### Calendar

**S9. Pick a day.**
Do: tap another day in the week.
Expect: the date title changes, a shimmer shows, then that day's events and their count.
After refactor: same.

**S10. Week and Month.**
Do: tap Month, then swipe up on the calendar.
Expect: the month shows, then it goes back to one week. The selected day stays. No loading.
After refactor: same.

**S11. Next month.**
Do: in Month view swipe to the next month.
Expect: the marks of that month load and the events of its first shown day.
After refactor: same.

**S12. Month dialog.**
Do: open the month dialog and pick a month two months ahead.
Expect: that month shows, day 1 is selected, its events load.
After refactor: same.

**S13. Picked day after a refresh. (Known problem)**
Do: pick a day that is not today, send the app to the background, come back.
Expect today: the date title still shows the picked day, but the list shows **today's** events.
After refactor: same until pass 6, then the title and the list agree.

### Check in and check out

**S14. Check in, no face match.**
Do: with location and internet on, tap Check in.
Expect: loader "Loading & Location & Wi-Fi", then "Loading...", then the success dialog. The check-in time shows under Check in and Check out becomes highlighted.
After refactor: same.

**S15. Check in, face match.**
Do: tap Check in; take the photo.
Expect: the camera opens (liveness if the company uses it), then the loaders, then the success dialog and the time.
After refactor: same.

**S16. Leave the camera.**
Do: tap Check in, then go back from the camera with no photo.
Expect: nothing happens, no dialog, no punch.
After refactor: same.

**S17. Check out.**
Do: after a check in, tap Check out and finish.
Expect: success dialog, the check-out time shows, Check in becomes highlighted again.
After refactor: same.

**S18. Outside the location.**
Do: punch from outside every checked location.
Expect: the "outside the location" dialog. No time is saved.
After refactor: same.

**S19. Wrong Wi-Fi.**
Do: punch inside a location that needs a Wi-Fi name, on another network.
Expect: the "Wi-Fi" dialog. No time is saved.
After refactor: same.

**S20. Face does not match.**
Do: punch with another person's face.
Expect: the "face does not match" dialog. No time is saved.
After refactor: same.

**S21. Location service off.**
Do: turn the phone's location off, tap Check in.
Expect: a dialog explains why and offers the location settings. No camera opens.
After refactor: same.

**S22. Location permission refused for good.**
Do: refuse the permission permanently, tap Check in.
Expect: a dialog explains why and offers the app settings.
After refactor: same.

**S23. Camera permission refused (face match).**
Do: refuse the camera permission, tap Check in.
Expect: the camera permission dialog. No punch.
After refactor: same.

**S24. No reference photo (face match).**
Do: use an account whose reference photo is not saved on the phone, tap Check in.
Expect: a red message that the reference image was not found. No camera.
After refactor: same.

**S25. Internet lost while sending.**
Do: start a punch and turn the internet off before it is sent.
Expect: an error dialog saying to enable the internet (or the offline cover first).
After refactor: same.

**S26. No trusted time. (Known problem)**
Do: open Home with no internet so the time is never read, get past the offline cover, tap Check in.
Expect today: nothing happens, or the red time message.
After refactor: same until pass 6, then always the message.

**S27. Double tap. (Known problem)**
Do: tap Check in twice very fast.
Expect today: the flow can start twice.
After refactor: same until pass 6, then one flow only.

### Refresh

**S28. Background on the Home tab.**
Do: check in from another device, or wait for a new notification; send the app to the background and come back on Home.
Expect: with no loader, the times and bell count update, the calendar shows today's events, Break and the violations card reload.
After refactor: same.

**S29. Background on another tab.**
Do: be on the Requests tab, send the app to the background, come back.
Expect: Home does not reload now. Tap the Home tab: it scrolls to the top and refreshes.
After refactor: same.

**S30. Back to the Home tab.**
Do: scroll Home down, open the More tab, tap Home.
Expect: Home scrolls to the top (slowly) and refreshes.
After refactor: same.

**S31. Tap Home on Home.**
Do: tap the Home tab while on it.
Expect: nothing.
After refactor: same.

**S32. Internet back. (Known problem)**
Do: after Home loaded, turn the internet off, wait for the cover, turn it on.
Expect today: the cover goes away and Home does **not** reload.
After refactor: same until pass 5, then Home refreshes once.

**S33. Android back.**
Do: on the More tab press back; on Home press back.
Expect: first press goes to Home (and refreshes). Second asks to exit the app.
After refactor: same.

### Push notification tap

**S34. Violation notification.**
Do: tap a violation push while on the Requests tab with a request open.
Expect: the request closes, the Home tab is selected, #ViolationsScreen opens. Back: Home is refreshed.
After refactor: same.

**S35. Request notification.**
Do: tap a leave request push while on Home.
Expect: the Requests tab opens with that request. Home does nothing until the user returns to it.
After refactor: same.

**S36. Announcement.**
Do: tap an announcement push.
Expect: a dialog with the message. Home stays as it is.
After refactor: same.

**S37. Another subscriber.**
Do: tap a push sent for another subscriber.
Expect: the "logged in with another subscriber" dialog with log out and cancel.
After refactor: same.

### Other

**S38. AI chat.**
Do: tap the AI button, then back.
Expect: the chat opens. Back on Home nothing reloads.
After refactor: same.

**S39. Violations card.**
Do: tap the card, add a remark, go back.
Expect: the card's numbers reload; it hides when nothing waits. Times and calendar do not reload.
After refactor: same.

**S40. Break.**
Do: start a break from the Break button, then end it.
Expect: as in 005. Times and calendar do not reload.
After refactor: same.

**S41. Offline attendance and back.**
Do: with the internet off tap "open offline attendance", then get the internet back and continue.
Expect: Home opens new, as in S1.
After refactor: same.

**S42. Another user. (To check)**
Do: check in as user A, log out, log in as user B who has not checked in.
Expect today: A's time may show for a moment, then it clears.
After refactor: from pass 2, B never sees A's time.

**S43. Arabic.**
Do: change the language to Arabic and open Home.
Expect: the layout is mirrored, texts are Arabic, the bell and AI button move to the other side.
After refactor: same.

## 5. Things to count while testing

The refactor also removes repeated work. These are not visible on the screen; check them in the app's request log.

| Moment | Today | After |
|---|---|---|
| Dashboard requests on a cold open | 2 or 3 | 1 (pass 5) |
| Dashboard requests for one punch | several | 1, after the success (pass 5) |
| "Last requests" request on open | 1 | 0 (pass 1) |
| User photo download on open and on language change | every time | 0 (pass 1) |
