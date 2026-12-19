// Mazroof Cars - entry point
require('dotenv').config();
const pool = require('./src/db/pool');
const { ensureSchema, resetDemoData } = require('./src/db/seed');
const createApp = require('./src/app');

(async () => {
  await ensureSchema(pool);
  const { rows } = await pool.query('SELECT count(*)::int AS n FROM users');
  if (rows[0].n === 0) { await resetDemoData(pool); console.log('Empty database: demo data loaded.'); }
  const { app, startClock } = createApp(pool);
  startClock(Number(process.env.CLOCK_MS) || 5000);   // the Server Clock closes due auctions
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`Mazroof Cars running on http://localhost:${port}`));
})().catch((e) => { console.error(e); process.exit(1); });
