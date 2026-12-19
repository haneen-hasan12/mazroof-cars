# S4 Auction Lifecycle

Schedules the auctions, tells every service if an auction is scheduled, open or ended, and closes it on time.

| Component (manager) | Interface | What it does |
|---|---|---|
| `ScheduleManager` | `IAuctionSchedule` | creates and edits the start, end and minimum bid |
| `StatusManager` | `IAuction` | status, time left, and `closeDueAuctions` |
| `ResultRulesManager` | `IResultRules` | earliest bid wins a tie; no valid bid means no winner |

**Needs:** `IClock` (the server clock) and `IWinnerSelection` (S5). **Table:** `auctions`.

## Routes

| Method | Path | Result |
|---|---|---|
| GET | `/api/time` | server time, used by the countdowns |
| GET | `/api/auctions/:vehicleId/status` | status, time left, end time, minimum bid |

## How an auction closes

1. `server.js` starts the clock, which calls `closeDueAuctions` every 5 seconds.
2. For every auction whose end time has passed, the winner is selected and saved first.
3. Only then is the auction marked `closed`. If saving fails, the next tick tries again, so no winner is lost.

## Rules to show in the demo

- The end is after the start and not in the past, and the minimum bid is above 0. Each rule is its own class in `rules.js`.
- The server clock decides, not the clock of the visitor's device.
- The schedule cannot change after the auction starts.
