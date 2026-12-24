# 010 Remember Me and Biometric Login: Business Rules and Scenarios

> **Doc v1.0 · 2026-12-24 · spec v1.0 · synced to changelog CL-1**

These rules describe the app today. They are not yet approved by the business.

## Rules

### Remember me

| # | Rule | Why |
|---|---|---|
| R1 | The checkbox is off by default | The user chooses to stay signed in |
| R2 | The choice is saved only after a successful **password** login | A failed login must not change it |
| R3 | When it is on, the app opens Home again without a password, as long as the session is valid | This is its purpose |
| R4 | When it is off, the app opens the Login screen each time it starts | The user did not ask to stay signed in |
| R5 | Logout removes it. The checkbox is empty again after logout | The next person must choose for themselves |
| R6 | Biometric login does not change it. The app keeps the last saved value, also if the user ticks the checkbox first | Current design, see Q1 |
| R7 | It is turned off when the company forces a password change | The user must change the password before entering Home |
| R8 | It is removed when the company's server address date changes | The user must sign in again on the new address |
| R9 | An expired session does not remove it, but the user must sign in again first | The user did not log out |

### Turning biometric on and off

| # | Rule | Why |
|---|---|---|
| R10 | Biometric is never turned on without the user's answer **and** a successful phone lock check | The user must agree, and must own the phone |
| R11 | At password login, if biometric is not on, the app asks "Enable biometric sign-in" before the login. It asks again at each password login until the user enables it | Current design, see Q2 |
| R12 | "Enable" at password login starts to work only after that login succeeds | A wrong password must not enable it |
| R13 | If the user says Enable but cancels the phone lock check, nothing is saved, and the login continues | The login must not be blocked |
| R14 | If there is still no answer for the account after a password login, Home asks one time | A second chance to enable it |
| R15 | The user can turn it on or off in More at any time. Turning it on needs the phone lock check. Turning it off does not | Control stays with the user |
| R16 | The phone must have a screen lock. If not, the app asks the user to set one or use the password | There is nothing to check without it |

### Using biometric

| # | Rule | Why |
|---|---|---|
| R17 | Remember me on: the prompt is on the splash. Remember me off: the prompt is on the Login screen | The first unlocks a saved session. The second is a new login |
| R18 | If the user cancels on the splash, the Login screen opens and does not ask again by itself. The biometric button still works | Do not repeat a question the user refused |
| R19 | The Login screen opens the prompt by itself one time only | Same reason |
| R20 | The prompt does **not** open by itself after logout from More, after a password change or reset, after the session expired, or for a deactivated account | The user must act, or read a message first |
| R21 | The biometric button is always visible. If biometric is not on, it opens the enable question. If it is on but there is no saved login, it asks for a password login first | The user can find the feature |
| R22 | Biometric login still works after logout | A fast way back for the same user |
| R23 | It works only for the last account that signed in with a password, in the same company and server | One user must not enter another user's account |
| R24 | Changing the app language does not ask for biometric and keeps the user signed in, also with Remember me off | The user is already inside the app |
| R25 | Password login is always available, also when biometric fails | The user must never be locked out |

## What each action does

| Action | Remember me | Biometric setting | Biometric login after it |
|---|---|---|---|
| Logout | Removed | Kept | Works, with the button |
| Change password | Removed | Kept | The app still allows it (Q3) |
| Reset (forgot) password | Not changed | Kept | Needs a password login first |
| Session expired | Kept | Kept | The button works. Result depends on the server (009, Q2) |
| Turn biometric off in More | Not changed | Off | Not possible |
| Another account signs in with password | Its own choice is saved | Each account keeps its own | Only for the new account, if it enabled it |

## Scenarios

**S1. First login, wants the fastest way.** The user ticks Remember me, types the password, taps Login, chooses Enable and passes the phone lock check → Home. Next open: prompt on the splash → Home.

**S2. Remember me only.** The user ticks Remember me and chooses "Do not enable" → Home. Next open: Home directly.

**S3. Biometric only.** The user enables biometric and leaves Remember me empty → Home. Next open: Login screen, the prompt opens by itself → Home.

**S4. The user logs out, then uses biometric.** Logout removes Remember me. The Login screen doesn't prompt by itself. The user taps the biometric button → Home. From now on, each app open shows the Login screen, because Remember me stays off until a password login with the box ticked. This was seen in a real log and it confused the user (Q1).

**S5. Cancel on the splash.** The user cancels the prompt → Login screen, no new prompt. They can tap the button or type the password.

**S6. Session expired.** The Login screen shows the message. No automatic prompt.

**S7. Shared phone.** User A enabled biometric and logs out. User B signs in with a password. User A can't use biometric until A signs in again with a password.

**S8. No screen lock on the phone.** Remember me off: the Login screen asks the user to set a screen lock or use the password. Remember me on: the splash can't check the user, so the Login screen opens.

## QA checks

Use a release build. A debug build skips the splash prompt.

| # | Check | Expected |
|---|---|---|
| T1 | Remember me on, biometric on. Close and open the app | Prompt on the splash, then Home |
| T2 | Remember me on, biometric off. Close and open | Home, no prompt |
| T3 | Remember me off, biometric on. Close and open | Login screen, prompt opens by itself |
| T4 | Both off. Close and open | Login screen, no prompt |
| T5 | T1, but cancel the prompt | Login screen, no second prompt, the button works |
| T6 | Log out from More | Login screen, box empty, no automatic prompt, the button works |
| T7 | After T6, tick the box, use the biometric button, then close and open | Today: Login screen again (Q1) |
| T8 | Choose Enable, then type a wrong password | Biometric is not on |
| T9 | Choose Enable, cancel the phone lock check | Login continues. Home asks one time |
| T10 | Choose "Do not enable", log out, sign in with password | Today: the app asks again (Q2) |
| T11 | Change the language inside the app, both settings | Back in the app, no prompt |
| T12 | User A enables it, logs out, user B signs in, logs out, tap the button | User A's account must not open |
| T13 | Phone with PIN only, no fingerprint | The PIN is accepted |
| T14 | Remove the phone's screen lock, repeat T1 and T3 | Login screen. The password works |
