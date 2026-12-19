# S5 Auction Outcome

Selects the winner, shows each bidder their own result, and keeps the audit log.

| Component (manager) | Interface | What it does |
|---|---|---|
| `WinnerManager` | `IWinnerSelection` | picks the highest valid bid and saves it once |
| `OutcomeManager` | `IOutcome` | the result for one user, and the My bids page |
| `AuditManager` | `IAuditLog` | writes and reads the events |

**Needs:** `IBidQuery` (S3), `IAuction` and `IResultRules` (S4). **Tables:** `outcomes`, `audit_log`.

## Routes

| Method | Path | Result |
|---|---|---|
| GET | `/api/outcome/:vehicleId` | `won` with the amount for the winner, only `ended` for anyone else |
| GET | `/api/my-bids` | my bids: open, won or not won, ordered by end time |

The admin reads the log through `/api/admin/audit`.

## Rules to show in the demo

- A valid bid is intact, on time and not below the minimum. The highest one wins.
- Equal amounts: the earliest bid wins (demo car: Chevrolet Optra).
- The outcome is written once and never calculated again (`ON CONFLICT DO NOTHING`).
- Nobody except the winner sees the winning amount on the website.
