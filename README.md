# Mazroof Cars — مزروف كارز

A sealed-bid auction website for damaged cars. Every bidder submits **one secret bid** before the auction closes;
when the server clock reaches the end time the auction closes by itself and the **highest valid bid wins**
(equal amounts → the earliest bid wins). Nobody sees the other bidders' amounts — only the winner sees the winning amount.

CSE251 Software Engineering — team project (bonus: full implementation).

| Member | Name | Service (Level 1) | Main pages |
|---|---|---|---|
| Member 1 | Haneen Hassan | S1 Vehicle Catalog | Home (cards, search, filters), Vehicle details |
| Member 2 | Habiba Medhat | S2 User Access | Sign in (phone + demo code), Sign out, Admin login |
| Member 3 | Jana Amr | S3 Bid Registry | Submit sealed bid, Admin bid records |
| Member 4 | Jessica Salah | S4 Auction Lifecycle | Countdowns, scheduling rules, automatic closing |
| Member 5 | Ziad Khaled | S5 Auction Outcome | Auction result, My bids, Audit log |
| Member 6 | Yousef Galal | S6 Admin Dashboard | Listings, add / edit vehicle, publish / hide, demo reset |

**Live website:** [mazroof-cars.vercel.app](https://mazroof-cars.vercel.app) · **UI prototype (clickable):** [open the prototype](https://haneen-hasan12.github.io/mazroof-cars/prototype/) ([source](docs/prototype/index.html)) · **Demo video:** [watch the demo](https://haneen-hasan12.github.io/mazroof-cars/video/Mazroof-Cars-Demo.mp4)

## Technologies

- **Frontend:** HTML, CSS and JavaScript (no framework), Arabic right-to-left, mobile first, IBM Plex Sans Arabic.
- **Backend:** Node.js 18+ and Express (REST API under `/api`).
- **Database:** PostgreSQL (tables created automatically from `src/db/schema.sql`).
- **Security of bids:** every amount is encrypted with AES-256-GCM (one key per auction) and sealed with a SHA-256 hash.

## User types and their pages

| User | How to sign in (demo) | Pages |
|---|---|---|
| Guest visitor | — | `/` home, `/vehicle?id=1` details |
| Bidder | phone `01000000001`, `01000000002` or `01000000003` + the demo code shown on screen | details with the bid form, `/my-bids` |
| Administrator | `/admin/login` → **admin / admin123** | `/admin/` listings, `/admin/vehicle` add / edit, `/admin/bids?id=4` bid records, `/admin/audit` audit log |

Demo data (6 cars): 3 open auctions (one closes 15 minutes after the data is loaded), 2 ended auctions
(bidder `01000000001` **wins** Nissan Sunny and **loses** Chevrolet Optra on a tie) and 1 draft to publish.
The admin can reload it at any time with **"إعادة تحميل البيانات التجريبية"** in the dashboard.

## Quick start on your computer (no database setup)

1. Install **Node.js 18 or newer** and download the project.
2. **Windows:** double-click `start-website.bat`. **Mac / Linux:** `npm install`, then `npm run local`.
   The first run downloads a small PostgreSQL; then the website opens by itself with fresh demo data.
3. To watch the database change live, double-click `show-database.bat` (or `npm run show-db`) while the website is running.

## How to run it with your own PostgreSQL

1. Install **Node.js 18 or newer** and get a PostgreSQL database
   (free and fastest: create a project on [neon.tech](https://neon.tech) and copy its connection string,
   or use a local PostgreSQL).
2. In the project folder:
   ```bash
   npm install
   cp .env.example .env        # on Windows: copy .env.example .env
   ```
3. Open `.env` and put your connection string in `DATABASE_URL`.
4. Start it:
   ```bash
   npm start
   ```
   Open http://localhost:3000. On the first start the tables are created and the demo data is loaded.
   `npm run seed` reloads the demo data.

## Deploy (free)

See [docs/DEPLOY.md](docs/DEPLOY.md) — Vercel for the website and Neon for the PostgreSQL database.

## How the code follows our diagrams

The backend is split exactly like the Level 1 / Level 2 / Level 3 diagrams. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

```
src/
  app.js                      composition root: builds the 6 services and connects them through interfaces
  core/interface.js           defineInterface / implement: checks at start-up that every class implements its «interface»
  db/schema.sql, seed.js      database tables (D1–D5) and the demo data (FR24)
  services/
    vehicle-catalog/          S1 – Member 1
    user-access/              S2 – Member 2
    bid-registry/             S3 – Member 3
    auction-lifecycle/        S4 – Member 4
    auction-outcome/          S5 – Member 5
    admin-dashboard/          S6 – Member 6
      interfaces.js           the «interface» boxes of the class diagram
      controllers.js          «controller» classes (only pass the request to the manager)
      managers.js             one manager class per Level 2 component
      models.js               «model» classes (data + getters)
      db.js                   adapter of the required database interface (e.g. IVehicleDB)
      index.js                wiring + REST routes of the service
public/                       the pages (frontend)
```

## Branches

`main` holds the full project. The other branches hold the documentation of the services:

| Branch | Service |
|---|---|
| `member1-haneen` | [S1 Vehicle Catalog](src/services/vehicle-catalog) and [S6 Admin Dashboard](src/services/admin-dashboard) |
| `member2-habiba` | [S2 User Access](src/services/user-access) |
| `member3-jana` | [S3 Bid Registry](src/services/bid-registry) |
| `member4-jessica` | [S4 Auction Lifecycle](src/services/auction-lifecycle) |
| `member5-ziad` | [S5 Auction Outcome](src/services/auction-outcome) |
