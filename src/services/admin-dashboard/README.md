# S6 Admin Dashboard

The pages of the administrator. It owns no data: it calls the other services through their interfaces.

| Component (manager) | Interface | What it does |
|---|---|---|
| `DashboardManager` | `IAdminDashboard` | listings, car form, publish / hide, preview, bids, audit log, demo reset |

**Needs:** `IAccessControl` (S2), `IVehicleInventory` and `IVehicleDetails` (S1), `IAuctionSchedule` and `IAuction` (S4), `IBidAdmin` (S3), `IAuditLog` (S5).

## Routes (all need an admin session except login)

| Method | Path | Result |
|---|---|---|
| POST | `/api/admin/login` | admin session |
| GET / POST | `/api/admin/vehicles` | all cars / add a car with its auction |
| GET / PUT / DELETE | `/api/admin/vehicles/:id` | form data / edit / delete |
| POST | `/api/admin/vehicles/:id/publish`, `/hide` | show or hide the listing |
| GET | `/api/admin/vehicles/:id/preview` | the page as visitors will see it |
| GET / POST | `/api/admin/vehicles/:id/bids`, `/bids/open` | bid records / open them after the end |
| GET | `/api/admin/audit?vehicleId=` | audit log |
| POST | `/api/admin/reset-demo` | reload the demo data |

## Rules to show in the demo

- A new car is saved as a draft. Publish it before its auction starts.
- When a schedule is rejected, nothing from the form is saved.
- After the auction starts, the text and photos can be edited but not the dates or the minimum bid.
