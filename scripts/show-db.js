// Shows the important tables live in the terminal, read directly from PostgreSQL (for the demo).
require('dotenv').config();
const { Client } = require('pg');

const url = process.env.DATABASE_URL || 'postgresql://postgres:local@localhost:55432/mazroof';
const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
const time = (column) => `to_char(${column} AT TIME ZONE 'Africa/Cairo', 'DD Mon HH24:MI:SS')`;
const TABLES = {
  'bids (the amount is encrypted)': `SELECT b.id, v.model AS car, b.user_id AS bidder, left(b.cipher, 14) AS cipher, left(b.hash, 12) AS hash, ${time('b.created_at')} AS time
    FROM bids b JOIN auctions a ON a.id = b.auction_id JOIN vehicles v ON v.id = a.vehicle_id ORDER BY b.id DESC LIMIT 6`,
  'outcomes (winners)': `SELECT v.model AS car, o.result, o.winner_user_id AS winner, o.winning_amount AS amount, ${time('o.decided_at')} AS time
    FROM outcomes o JOIN auctions a ON a.id = o.auction_id JOIN vehicles v ON v.id = a.vehicle_id ORDER BY o.decided_at DESC LIMIT 4`,
  vehicles: `SELECT v.id, v.model AS car, v.published, a.status, ${time('a.end_time')} AS ends
    FROM vehicles v LEFT JOIN auctions a ON a.vehicle_id = v.id ORDER BY v.id DESC LIMIT 7`,
  'audit_log (newest first)': `SELECT id, event, vehicle_id AS car, ${time('created_at')} AS time FROM audit_log ORDER BY id DESC LIMIT 5`,
};

(async () => {
  const db = new Client({ connectionString: url, ssl: local ? false : { rejectUnauthorized: false } });
  await db.connect();
  const once = process.argv.includes('--once');
  do {
    const parts = [];
    for (const [name, sql] of Object.entries(TABLES)) parts.push([name, (await db.query(sql)).rows]);
    if (!once) console.clear();
    console.log(`PostgreSQL, live (${new Date().toLocaleTimeString('en-GB')})`);
    for (const [name, rows] of parts) { console.log(`\n${name}`); console.table(rows); }
    if (!once) await new Promise((r) => setTimeout(r, 2000));
  } while (!once);
  await db.end();
})().catch((e) => { console.error(`Cannot read the database: ${e.message || e.code}\nStart the website first.`); process.exit(1); });
