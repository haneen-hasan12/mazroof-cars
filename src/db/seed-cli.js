// npm run seed  -> creates the tables and loads the demo data
require('dotenv').config();
const pool = require('./pool');
const { resetDemoData } = require('./seed');

resetDemoData(pool).then(() => { console.log('Demo data loaded.'); return pool.end(); })
  .catch((e) => { console.error(e); process.exit(1); });
