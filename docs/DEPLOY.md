# Deploy Mazroof Cars for free

## Option A — Render Blueprint (one click, website + database)

1. Sign in to [render.com](https://render.com) with GitHub.
2. **New → Blueprint** → choose the `mazroof-cars` repository → **Apply**.
   Render reads `render.yaml` and creates the web service **and** a free PostgreSQL database, and connects them.
3. Wait for the first deploy (3–5 minutes). Open the `onrender.com` link: the demo data loads by itself.

Notes: the free web service sleeps after 15 minutes without visits (the first visit then takes ~50 seconds).
Render's free PostgreSQL expires after 30 days — if the grading is later than that, use Option B for the database.

## Option B — Neon database + Render web service

1. On [neon.tech](https://neon.tech) create a free project → copy the **connection string** (`postgresql://...`).
2. On Render: **New → Web Service** → choose the repository.
   - Build command: `npm install` · Start command: `npm start` · Instance type: **Free**
   - Environment variable: `DATABASE_URL` = the Neon connection string
3. Deploy and open the link.

## Showing the database live in the demo video

- Render database: open it in Render → **Connect** → use the external URL in any PostgreSQL viewer
  (for example TablePlus, DBeaver or pgAdmin).
- Neon: **Tables** page in the Neon console shows the rows directly.

Good tables to show: `bids` (the amount column is encrypted), `outcomes`, `audit_log`, `vehicles`.
