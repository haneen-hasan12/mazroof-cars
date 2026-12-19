# Code ↔ diagrams

## Level 1 – services and the interfaces between them (src/app.js)

| Service | Provides | Requires |
|---|---|---|
| S1 Vehicle Catalog | ISearch + IVehicleDetails (port pCatalog), IVehicleInventory (pInventory) | IAuction (S4), IBidQuery (S3), IVehicleDB |
| S2 User Access | IAuthentication (pAuth), ISession (pSession), IAccessControl (pAccess) | IUserDB |
| S3 Bid Registry | ISealedBid (pBid), IBidAdmin, IBidQuery | ISession (S2), IAuction (S4), IAuditLog (S5), IBidDB |
| S4 Auction Lifecycle | IAuctionSchedule (pSchedule), IAuction (pAuction), IResultRules (pRules) | IClock (Server Clock), IWinnerSelection (S5), IAuctionDB |
| S5 Auction Outcome | IOutcome (pOutcome), IAuditLog, IWinnerSelection | ISession (S2), IBidQuery (S3), IResultRules (S4), IOutcomeDB |
| S6 Admin Dashboard | IAdminDashboard (pAdmin) | IAccessControl, IVehicleInventory, IAuctionSchedule, IBidAdmin, IAuditLog |

## Level 3 rules in the code

- Every port interface has a **controller** class (`controllers.js`) and a controller interface (`IXController`).
- Every Level 2 component is one **manager** class (`managers.js`) that implements its provided interface.
- Every required interface is kept as an **attribute** of the manager (e.g. `this.vehicleDB`, `this.auction`).
- Data is kept in **model** classes (`models.js`) and read through getters.
- `implement(this, IX)` in each constructor stops the server at start-up if a method of the interface is missing.

## Open/closed examples

| Service | Interface | Classes |
|---|---|---|
| S1 | IVehicleFilter | YearFilter, StatusFilter, DamageFilter, RunningFilter |
| S2 | IPhoneRule | DigitsRule, LengthRule, PrefixRule |
| S4 | IScheduleRule | ValidDatesRule, EndAfterStartRule, EndInFutureRule, MinimumBidRule |

## Main use case flows (sequence diagrams)

- **Search Vehicles (M1):** `GET /api/vehicles/search` → SearchController.search → SearchManager.search → IVehicleDB.findAll → IAuction.getStatus → IVehicleFilter.matches.
- **Sign In (M2):** `POST /api/auth/send-code` → SignInController → SignInManager (IPhoneRule.check, new DemoCode, IUserDB.saveCode); `POST /api/auth/verify-code` → findCode → (findUserByPhone / saveUser) → ISessionController.createSession.
- **Submit Sealed Bid (M3):** `POST /api/bids` → SealedBidController → SealedBidManager → IAuction.isBidWindowOpen / getMinimumBid → encrypt + hash → IBidDB.saveBid → IAuditLog.record.
- **Schedule Auction (M4):** `POST /api/admin/vehicles` → IAuctionSchedule.scheduleAuction → IClock.now → IScheduleRule.check → IAuctionDB.save.
- **Close + Check Auction Result (M4, M5):** every 5 s the Server Clock calls IAuction.closeDueAuctions → IWinnerSelection.selectWinner → IBidQuery.rankValidBids / findHighest → IResultRules.breakTie / hasNoWinner → outcome saved once; `GET /api/outcome/:id` shows the win message only to the winner.
- **Publish Listings (M6):** `POST /api/admin/vehicles/:id/publish` → DashboardManager.publishListing → IAuction.getStatus (before it opens) → IVehicleInventory.setPublished (rejects missing fields) → IAuditLog.record.

## REST API

| Method | Path | Who |
|---|---|---|
| GET | /api/vehicles, /api/vehicles/search?name&year&status&damageType&running | everyone |
| GET | /api/vehicles/:id, /api/auctions/:id/status, /api/time | everyone |
| POST | /api/auth/send-code, /api/auth/verify-code · DELETE /api/auth/sign-out | everyone |
| GET | /api/session · PUT/GET /api/session/return-target | signed in |
| POST | /api/bids · GET /api/bids/mine/:vehicleId · GET /api/my-bids | bidder |
| GET | /api/outcome/:vehicleId | everyone (winner sees the amount) |
| POST | /api/admin/login | admin |
| GET/POST/PUT/DELETE | /api/admin/vehicles[/:id], /publish, /hide, /preview, /bids, /bids/open | admin |
| GET | /api/admin/audit?vehicleId= · POST /api/admin/reset-demo | admin |
