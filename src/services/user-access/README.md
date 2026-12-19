# S2 User Access

Signs bidders in with their phone and a demo code, signs the admin in with a password, and tells the other services who is calling.

| Component (manager) | Interface | What it does |
|---|---|---|
| `SignInManager` | `IAuthentication` | checks the phone, creates the 4-digit code, verifies it, signs out |
| `SessionManager` | `ISession` | creates and checks sessions, remembers the car to return to |
| `AccessManager` | `IAccessControl` | admin login and roles |

**Needs:** no other service. **Tables:** `users`, `demo_codes`, `sessions`.

## Routes

| Method | Path | Result |
|---|---|---|
| POST | `/api/auth/send-code` | new demo code for a phone |
| POST | `/api/auth/verify-code` | session token; a new phone gets a bidder account |
| DELETE | `/api/auth/sign-out` | ends the session |
| GET | `/api/session` | who is signed in |
| PUT / GET | `/api/session/return-target` | the car to open after sign-in |

Admin login is `POST /api/admin/login` in the Admin Dashboard, which calls `AccessManager`.

## Rules to show in the demo

- The phone has 11 digits and starts with 01; Arabic digits are accepted. Each check is its own class in `rules.js`.
- The code lives 5 minutes. After 3 wrong codes the phone is locked for 1 minute.
- A session ends after 30 minutes without activity.
- A bidder who calls an admin route gets 403.
