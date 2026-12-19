-- Mazroof Cars database (PostgreSQL). Data stores of the DFD: D1 Vehicles, D2 Users, D3 Bids, D4 Auctions, D5 Outcomes.
-- D2 Users (User Access service)
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  phone         TEXT UNIQUE,
  username      TEXT UNIQUE,
  password_hash TEXT,
  role          TEXT NOT NULL DEFAULT 'bidder' CHECK (role IN ('bidder', 'admin')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS demo_codes (
  phone        TEXT PRIMARY KEY,
  code         TEXT NOT NULL,
  attempts     INT NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  locked_until TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS sessions (
  token             TEXT PRIMARY KEY,
  user_id           INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  last_active       TIMESTAMPTZ NOT NULL DEFAULT now(),
  return_vehicle_id INT
);
-- D1 Vehicles (Vehicle Catalog service)
CREATE TABLE IF NOT EXISTS vehicles (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  model       TEXT NOT NULL DEFAULT '',
  year        INT,
  mileage     INT,
  damage_type TEXT NOT NULL DEFAULT '',
  running     BOOLEAN NOT NULL DEFAULT false,
  photos      JSONB NOT NULL DEFAULT '[]',
  description TEXT NOT NULL DEFAULT '',
  published   BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- D4 Auctions (Auction Lifecycle service) - every date-time is stored in UTC (timestamptz)
CREATE TABLE IF NOT EXISTS auctions (
  id          SERIAL PRIMARY KEY,
  vehicle_id  INT NOT NULL UNIQUE REFERENCES vehicles(id) ON DELETE CASCADE,
  start_time  TIMESTAMPTZ NOT NULL,
  end_time    TIMESTAMPTZ NOT NULL,
  minimum_bid NUMERIC(12, 2) NOT NULL,
  status      TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'closed')),
  closed_at   TIMESTAMPTZ
);
-- D3 Bids (Bid Registry service) - amounts are stored encrypted (AES-256-GCM) with a SHA-256 hash
CREATE TABLE IF NOT EXISTS tenders (
  auction_id INT PRIMARY KEY REFERENCES auctions(id) ON DELETE CASCADE,
  bid_key    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS bids (
  id         SERIAL PRIMARY KEY,
  auction_id INT NOT NULL REFERENCES auctions(id) ON DELETE CASCADE,
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cipher     TEXT NOT NULL,
  iv         TEXT NOT NULL,
  tag        TEXT NOT NULL,
  hash       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (auction_id, user_id)
);
-- D5 Outcomes (Auction Outcome service)
CREATE TABLE IF NOT EXISTS outcomes (
  auction_id     INT PRIMARY KEY REFERENCES auctions(id) ON DELETE CASCADE,
  winner_user_id INT REFERENCES users(id) ON DELETE SET NULL,
  winning_amount NUMERIC(12, 2),
  result         TEXT NOT NULL CHECK (result IN ('won', 'no_winner')),
  decided_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS audit_log (
  id         SERIAL PRIMARY KEY,
  vehicle_id INT,
  auction_id INT,
  event      TEXT NOT NULL,
  detail     TEXT NOT NULL DEFAULT '',
  actor      TEXT NOT NULL DEFAULT 'system',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
