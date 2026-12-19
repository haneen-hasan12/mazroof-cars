# Demo video plan (about 10–12 minutes)

Record the screen with the website on one side and the database viewer on the other.
Every member explains their own service (the grading asks for website, backend, database and every user type).

1. **Intro (30 s)** — project idea, team, technologies, the live link.
2. **Guest (Member 1, 1.5 min)** — home page cards with live countdown, search by name, the 4 filters,
   "no matching vehicles", clear filters, vehicle details (gallery, specs, minimum bid, closing time).
   Code: `vehicle-catalog/managers.js` SearchManager + the filter classes (open/closed).
3. **Sign in (Member 2, 1.5 min)** — invalid number error, Arabic digits accepted, demo code,
   wrong code, 3 wrong codes → locked 1 minute, return to the same vehicle, sign out.
   Code: `user-access/managers.js` SignInManager, SessionManager (30 min inactivity).
4. **Sealed bid (Member 3, 2 min)** — bid below the minimum (error), valid bid (success message, amount secret).
   **Database live:** show the new row in `bids` — the amount is encrypted. Admin → bid records: sealed until the end,
   then "open bids" checks every hash and writes who opened them in the audit log.
5. **Auction lifecycle (Member 4, 1.5 min)** — admin adds a vehicle with a start/end time (rules: end after start,
   end not in the past, minimum bid > 0). Show the Kia auction reaching zero: the page switches to "Auction ended"
   without reload. Code: `auction-lifecycle/managers.js` StatusManager.closeDueAuctions (server clock).
6. **Outcome (Member 5, 1.5 min)** — as `01000000001`: Nissan Sunny shows "you won + amount", Chevrolet Optra shows only
   "Auction ended" (tie → earliest bid won). My bids page with open / won / not won. Admin audit log filtered by vehicle.
   **Database live:** `outcomes` row written once.
7. **Admin dashboard (Member 6, 2 min)** — admin login, a bidder trying `/admin/` is denied, listings with status,
   publish the draft (Mitsubishi) → it appears on the home page; publishing with a missing field is rejected; preview;
   edit / delete (delete blocked when the car has bids); reset demo data with confirmation.
8. **Code structure (1 min)** — `src/app.js` connects the 6 services exactly like the Level 1 diagram;
   each service has interfaces / controllers / managers / models like the class diagrams.
