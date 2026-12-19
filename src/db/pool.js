// One PostgreSQL connection pool shared by the database adapters of all services.
const { Pool } = require('pg');

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is missing. Copy .env.example to .env and set it (see README).');
  process.exit(1);
}
// SSL is used for cloud databases (Neon, Supabase, Render external URL) and switched off for a local
// PostgreSQL or a Render internal URL (host without a dot). PGSSL=disable / PGSSL=require forces it.
let host = '';
try { host = new URL(url).hostname; } catch (e) { host = ''; }
const noSsl = process.env.PGSSL === 'disable' || (process.env.PGSSL !== 'require' &&
  (!host || host === 'localhost' || host === '127.0.0.1' || !host.includes('.') || /host=\//.test(url)));
const pool = new Pool({ connectionString: url, ssl: noSsl ? false : { rejectUnauthorized: false } });
// A cloud database closes idle connections; without this listener that would stop the whole server.
pool.on('error', (e) => console.error('idle database connection closed:', e.message));

module.exports = pool;
