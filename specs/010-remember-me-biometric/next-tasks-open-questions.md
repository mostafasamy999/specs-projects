# 010 Remember Me and Biometric Login: Next Tasks and Open Questions

> **Doc v1.0 · 2026-12-24 · spec v1.0 · synced to changelog CL-1**

## Next tasks

None is approved or started.

| # | Task | Why | Depends on |
|---|---|---|---|
| 1 | Save the checkbox also on biometric login | The user can tick Remember me, sign in with biometric, and the tick is ignored without a message | Q1 |
| 2 | Stop asking a user who chose "Do not enable" | The question comes back at each password login | Q2 |
| 3 | Add tests for Remember me: login, logout, biometric login, forced password change | None found | Q1 |

## Open questions

| # | Question | To | Why it matters | Status |
|---|---|---|---|---|
| Q1 | After logout, should a biometric login follow the Remember me checkbox? Or should biometric login always keep the user signed in? | Product | Today Remember me stays off until a password login with the box ticked, so the Login screen opens each time | Open |
| Q2 | If the user chose "Do not enable", should the app ask again at the next password login? | Product | Today it asks each time | Open |
| Q3 | After Change password, should biometric login work before a new password login? | Product, Backend | The app keeps the biometric token. After Reset password it removes it. The two are different. Same as 009 Q7 | Open |
| Q4 | With Remember me on and biometric off, anyone who holds the unlocked phone opens Home. Is this accepted? | Product | HR data and salary are inside | Open |
| Q5 | Is the phone PIN accepted as "biometric"? | Product | The code accepts it, but the text says "biometric". Someone who knows the phone PIN can sign in | Open |
| Q6 | Must the app ask again after some time in the background? | Product | The splash prompt runs only when the app starts, not when it returns from the background | Open |
