# 010 Remember Me and Biometric Login: Current State and Code

> **Doc v1.0 · 2026-12-24 · spec v1.0 · synced to changelog CL-1**

Code: `testflight` @ `0b9ed818` (local copy). Paths are under `lib/src/`.

## Code map

| File | Job |
|---|---|
| `presentation/screens/splash/splash_screen.dart` | `_navigationToLoginScreen` and `_restoreSession`: Home or Login on app open |
| `core/services/auth/startup_biometric_gate.dart` | Prompt on the splash |
| `core/services/auth/biometric_preferences.dart` | The user's answer for each account, and who can use biometric login (`canLogin`) |
| `core/services/auth/device_biometric_service.dart` | Opens the phone lock check. PIN, pattern and passcode are accepted |
| `presentation/screens/login/login_screen.dart` | Automatic prompt, biometric button, question before password login |
| `presentation/blocs/login/login_bloc.dart` | Saves Remember me and finishes both logins |
| `presentation/widgets/biometric_settings_widget.dart` | Enable question, Home question, switch in More |
| `domain/usecase/authentication/clear_user_session_use_case.dart` | What logout removes |

## Order of checks on app open

1. Server address date changed → remove Remember me and the user → Login.
2. Session expired → Login with the message.
3. No user id → Login.
4. Remember me off, and not a language restart → Login.
5. No token → Login.
6. Biometric on → prompt. Cancelled or failed → Login without an automatic prompt.
7. Refresh the token → Home. On a network or server error, a Retry dialog opens.

The splash prompt is step 6, so it is never reached when Remember me is off.

## When the Login screen prompts by itself

All of these must be true: the screen was not opened by logout from More, password change, password reset or a cancelled splash prompt; the account is not deactivated; the session is not expired; no message is waiting; it did not try before on this screen; `canLogin()` is true.

Exception: logout from the "logged in with another subscriber" notification dialog opens Login with the automatic prompt still allowed.

## When biometric login is ready (`canLogin`)

- There is no unfinished answer waiting for a password login.
- The saved account is the last one that signed in, on the same server, subscriber and company.
- That account's answer is Enable.
- A biometric token is saved.

## Where the values are saved

| Value | Place |
|---|---|
| Remember me | SharedPreferences `rememberMe` |
| Answer for each account | SharedPreferences `biometric_consent_v1_<account>` |
| Answer waiting for a password login | SharedPreferences `biometric_pending_choice_v1` |
| Last account | SharedPreferences `biometric_last_account_v1` |
| Biometric token | Secure storage `jwt_biometric_token` |

## Log evidence

From the decrypted log `c9a71a5e…` (production, app 1.3.18 build 75, 21 to 24 December 2026).

| When | Remember me | What happened |
|---|---|---|
| 12-21 17:53:38 | On | Prompt on the splash → Home |
| 12-22 07:58:35 | On | Prompt on the splash refused → Login → password login |
| 12-22 12:43 and 12:44 | Removed by logout | Password logins after it |
| 12-22 12:52 to 12-24 09:48 | Off on every app open | Login screen each time |
| 12-24 08:27:00 | Off | Splash → Login, prompt opened by itself → Home |

## Existing tests

They were **not run** for this spec.

- `test/core/biometric_preferences_test.dart`
- `test/core/startup_biometric_gate_test.dart`
- `test/core/biometric_pending_choice_test.dart`

No test file for Remember me itself was found by name.
