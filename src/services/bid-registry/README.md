# S3 Bid Registry

Receives the sealed bids, encrypts every amount, and opens them only after the auction ends.

| Component (manager) | Interface | What it does |
|---|---|---|
| `SealedBidManager` | `ISealedBid` | checks and saves one bid, returns the bidder's own bid |
| `BidAdminManager` | `IBidAdmin` | creates the key of an auction, shows the records, opens the bids |
| `BidQueryManager` | `IBidQuery` | ranks the valid bids for the winner selection |

**Needs:** `IAuction` (S4), `IAuditLog` (S5), the signed-in user (S2). **Tables:** `bids`, `tenders`.

## Routes

| Method | Path | Result |
|---|---|---|
| POST | `/api/bids` | submit a bid (bidders only) |
| GET | `/api/bids/mine/:vehicleId` | my own bid on a car |

The admin reads and opens the bids through `/api/admin/vehicles/:id/bids` and `/bids/open`.

## How a bid is sealed (`db.js`, class `BidCipher`)

1. Every auction has its own random 256-bit key in `tenders`.
2. The amount is encrypted with AES-256-GCM, so the `bids` table shows only cipher text.
3. A SHA-256 hash of auction, user, amount and time is saved. When the bid is opened the hash is calculated again to show that it was not changed.

## Rules to show in the demo

- One bid per bidder per car; the database also enforces it (`UNIQUE (auction_id, user_id)`).
- A bid below the minimum or outside the auction time is rejected and written in the audit log.
- Opening before the end returns the error `SEALED`.
