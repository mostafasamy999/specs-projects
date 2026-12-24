# 009 Token Auth: Current State, Code and Logs

> **Doc v1.0 · 2026-12-24 · spec v1.0 · synced to changelog CL-1**

Code: `testflight` @ `0b9ed818` (local copy, `git fetch` failed on 2026-12-24, so newer remote commits may be missing). Paths are under `lib/src/`.

## APIs

All are `POST`.

| API | Token sent | When |
|---|---|---|
| `Mobile/Auth/Login` | None (password), biometric token (biometric) | Sign-in |
| `Mobile/Auth/ESSPermission` | Live token | After login, and on app open before the refresh |
| `Mobile/Auth/RefreshToken` | Live token, no body | App open, and before each Home dashboard load |
| `Mobile/Auth/LogoutUser` | Live token | Logout |

These work without a token, also while the session is expired: login, company key, splash, `GetSplashInfoV1`, registration, forgot password, `SaveErrorLog`.

## Code map

| File | Job |
|---|---|
| `core/utils/network/auth_interceptor.dart` | Adds the token, blocks calls while expired, catches every 401 |
| `core/services/auth/session_manager.dart` | Expired flag, message, move to Login, restore after sign-in |
| `core/services/auth/session_refresh_service.dart` | The one shared refresh |
| `core/services/secure_storage/secure_token_storage.dart` | Saves `jwt_access_token` (live) and `jwt_biometric_token` (biometric) |
| `domain/usecase/authentication/login/save_token_use_case.dart` | Saves the live token, and the biometric copy if it is on |
| `domain/usecase/authentication/login/biometric_login_use_case.dart` | Biometric login |
| `presentation/blocs/login/login_bloc.dart` | Password and biometric login steps |
| `presentation/screens/splash/splash_screen.dart` (`_restoreSession`) | Refresh on app open |
| `data/repositories/home/home_repository_implementation.dart` (`getHomeDataForDashBoard`) | Refresh before the dashboard |

## When the token is saved

1. Password login: the login repository saves it, then `LoginBloc` saves it again with `SaveTokenUseCase`.
2. Biometric login: `LoginBloc` saves the new token from `Login`.
3. Refresh: `SessionRefreshService` saves the new token from `RefreshToken`.

## When RefreshToken is called

**App open** (`_restoreSession`). It is skipped, and Login opens, when the session is expired, there is no user id, Remember me is off (except a restart after a language change), or there is no token.

**Home dashboard load.** Home opens, the connection returns, face compare changes, attendance is sent, the user returns from notifications, or Home data is updated.

Refresh results:

| Result | App open | Home |
|---|---|---|
| New token | Home opens | Dashboard loads |
| 401 | Login | Login |
| Network or server error | Retry dialog, session kept | Home error, session kept |

**Biometric login no longer calls it.** Commit `f0d79c7a` (2026-12-23) removed the `RefreshToken` call before `Login`. Logs from older versions still show biometric → `RefreshToken` → `Login`.

## What a 401 does

1. `AuthInterceptor.onError` sees 401 on any path.
2. It takes the first message found in `responseMessage`, `message`, `Message`, `error`. If there is none, it uses the default expired message.
3. `SessionManager.handleUnauthorized` turns the expired flag on, clears the permissions and opens Login. Later 401s are ignored.
4. The token is not deleted, and the failed call is not retried.

## 401 types seen in logs

| `code` | Server message (English) | Body | Seen on |
|---|---|---|---|
| none | none | Empty | `ESSPermission`, `RefreshToken`, with an expired token |
| `SESSION_PERMISSIONS` | Your access permissions have been updated. Please log in again. | JSON | `ESSPermission`, `MarkNotificationMasterAsSeen` |
| `SESSION_REPLACED` | Your session has expired. Please log in again. | JSON | `MarkNotificationMasterAsSeen` |
| `SESSION_DISABLED` | Your account has been deactivated, please contact your administrator | JSON | `MarkNotificationMasterAsSeen` |

Example body:

```json
{
  "version": "1.0.0",
  "statusCode": 401,
  "success": false,
  "result": null,
  "responseMessage": "Your access permissions have been updated. Please log in again.",
  "error": [],
  "code": "SESSION_PERMISSIONS"
}
```

Messages also come in Arabic, following the app language.

## What is inside the token

Only claim names are listed. The dates come from `iat`, `nbf`, `exp` and `sessionStartedAt`.

- `pagesChecksum`, `modulePagesChecksum`, `tabsChecksum`: probably how the server finds a permission change (Q4).
- `sid`: changes on every refresh. Probably linked to `SESSION_REPLACED` (Q1).
- `sessionStartedAt`: stays the same after a refresh. In the logs it changed only on password login.
- `passwordVersion`, `isEnabled`, `subscriberEnabled`, `companyEnabled`, `forcePasswordChange`.

## Log evidence

Sources: `test/z-logs` in the app repo, plus older logs in its git history. Times are phone time.

**Token lifetime**

| Server | `exp` − `nbf` |
|---|---|
| Production (`main`) and `eg` | 168 hours = 7 days |
| Test | 70 minutes |

**Expired token → RefreshToken 401** (production, older app versions)

| Token expired | RefreshToken called | Result |
|---|---|---|
| 11-09 00:34 | 11-11 14:03, 14:04 | 401 |
| 11-23 11:35 | 11-25 20:02 to 20:03, 4 times | 401 |
| 12-03 10:44 | 12-06 17:34, 2 times | 401 |
| 12-13 11:37 | 12-21 12:46 | 401 |
| 12-20 11:50 | 12-20 21:59, 3 times, and 12-21 12:29 | 401 |

**Expired token → ESSPermission 401**

- Production: expired 12-03 10:44, app opened 12-06 17:33 → 401, empty body.
- Test: expired 12-22 19:32, app opened 22:25 → 401, empty body, default message. Password login then worked.

**Permission change → 401 while the token was still valid**

| When | Token valid until | API | After it |
|---|---|---|---|
| 12-06 08:14, production | 12-10 | `ESSPermission` | Password login worked |
| 12-06 11:24, production | 12-10 | `ESSPermission` | Password login worked |
| 12-19 21:52, production | 12-21 | `ESSPermission` | Biometric → `RefreshToken` **200** → `Login` 200 → `ESSPermission` 200 |
| 12-23 10:03, test | 12-23 10:11 | `ESSPermission` | Biometric button asked for a password login first (code from before `f0d79c7a`) |

So the 12-19 case shows that `RefreshToken` can work after a permission change, if the token is not expired.

**401 seconds after a good login.** Eleven times (12-06, 12-08, 12-21) the user signed in, Home opened, and `MarkNotificationMasterAsSeen` returned 401 within 2 to 6 seconds of the token being made. Each time:

- it was sent at the same moment as `RefreshToken` and other Home calls, with the same token;
- the other calls that have a reply in the log returned 200, including `RefreshToken`;
- the code was `SESSION_PERMISSIONS` (4), `SESSION_REPLACED` (5) or `SESSION_DISABLED` (2).

The user was sent back to Login. The cause is not confirmed (Q1).

## Existing tests

In `test/core/` unless noted. They were **not run** for this spec.

- `session_refresh_service_test.dart`: shared refresh, no token, expired, network failure, empty token, 401, logout during refresh
- `session_expiration_test.dart`, `session_expiration_dialog_test.dart`, `splash_expired_session_test.dart`
- `auth_interceptor_exemptions_test.dart`, `unauthorized_message_test.dart`, `secure_token_storage_test.dart`
- `biometric_preferences_test.dart`, `startup_biometric_gate_test.dart`
