// Entry point on Vercel. There is no always-running server there, so every API call first does the work
// that server.js does at start-up (tables, demo data) and the work of the Server Clock (closing due auctions).
const pool = require('../src/db/pool');
const { ensureSchema, resetDemoData } = require('../src/db/seed');
const createApp = require('../src/app');

const { app, closeDueAuctions } = createApp(pool);
const CLOCK_MS = 2000;
let ready = null;
let lastTick = 0;

async function prepare() {
  const lock = await pool.connect();   // two copies may start together: only one creates the tables and loads the data
  try {
    await lock.query('BEGIN');
    await lock.query('SELECT pg_advisory_xact_lock(251)');
    await ensureSchema(pool);
    const { rows } = await pool.query('SELECT count(*)::int AS n FROM users');
    if (rows[0].n === 0) await resetDemoData(pool);
  } finally {
    await lock.query('COMMIT').catch(() => {});
    lock.release();
  }
}

module.exports = async (req, res) => {
  try {
    ready = ready || prepare();
    await ready;
    if (Date.now() - lastTick >= CLOCK_MS) { lastTick = Date.now(); await closeDueAuctions(); }
  } catch (e) {
    ready = null;   // try again on the next call
    console.error(e);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.end(JSON.stringify({ error: 'قاعدة البيانات غير متاحة الآن، حاول مرة أخرى', code: 'DATABASE' }));
  }
  return app(req, res);
};
