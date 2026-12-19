// Demo data (FR24): 6 vehicles with photos, demo accounts and sample bids. Also used by "Reset demo data" in the Admin Dashboard.
const fs = require('fs');
const path = require('path');
const { hashPassword } = require('../services/user-access/managers');
const { BidCipher } = require('../services/bid-registry/db');

const H = 3600 * 1000;
const photos = (n) => [1, 2, 3].map((k) => `/img/cars/v${n}-${k}.svg`);

const VEHICLES = [
  { name: 'تويوتا كورولا', model: 'Corolla XLi', year: 2019, mileage: 86000, damage: 'أمامي', running: true, start: -24 * H, end: 48 * H, min: 150000,
    desc: 'صدمة أمامية خفيفة، الكبوت والصدام الأمامي يحتاجان تغيير. المحرك سليم.' },
  { name: 'هيونداي إلنترا', model: 'Elantra HD', year: 2016, mileage: 142000, damage: 'جانبي', running: true, start: -10 * H, end: 6 * H, min: 90000,
    desc: 'خبطة في الباب الأمامي والخلفي من ناحية السائق. الشاسيه سليم.' },
  { name: 'كيا سيراتو', model: 'Cerato K3', year: 2021, mileage: 39000, damage: 'خلفي', running: false, start: -2 * H, end: 0.25 * H, min: 210000,
    desc: 'صدمة خلفية قوية، الشنطة والصدام الخلفي. لا تعمل حالياً.' },
  { name: 'نيسان صني', model: 'Sunny N17', year: 2018, mileage: 120000, damage: 'غرق', running: false, start: -72 * H, end: -24 * H, min: 60000,
    desc: 'تعرضت لمياه أمطار حتى مستوى المقاعد. تحتاج كشف كهرباء.' },
  { name: 'شيفروليه أوبترا', model: 'Optra', year: 2017, mileage: 98000, damage: 'حريق', running: false, start: -48 * H, end: -2 * H, min: 45000,
    desc: 'حريق جزئي في غرفة المحرك. الكابينة بحالة جيدة.' },
  { name: 'ميتسوبيشي لانسر', model: 'Lancer Shark', year: 2020, mileage: 61000, damage: 'أمامي', running: true, start: 24 * H, end: 72 * H, min: 175000,
    desc: 'صدمة أمامية متوسطة، الرادياتير والفانوس الأيمن.', draft: true },
];

async function ensureSchema(pool) {
  await pool.query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
}

async function resetDemoData(pool) {
  await ensureSchema(pool);
  const client = await pool.connect();
  const cipher = new BidCipher();
  try {
    await client.query('BEGIN');
    await client.query('TRUNCATE audit_log, outcomes, bids, tenders, auctions, vehicles, sessions, demo_codes, users RESTART IDENTITY CASCADE');
    // FR24.2 demo accounts
    await client.query("INSERT INTO users (username, password_hash, role) VALUES ('admin', $1, 'admin')", [hashPassword('admin123')]);
    const bidders = [];
    for (const phone of ['01000000001', '01000000002', '01000000003']) {
      const { rows } = await client.query("INSERT INTO users (phone, role) VALUES ($1, 'bidder') RETURNING id", [phone]);
      bidders.push(rows[0].id);
    }
    const now = Date.now();
    const auctions = [];
    for (let i = 0; i < VEHICLES.length; i++) {
      const v = VEHICLES[i];
      const { rows: [veh] } = await client.query(`INSERT INTO vehicles (name, model, year, mileage, damage_type, running, photos, description, published)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`, [v.name, v.model, v.year, v.mileage, v.damage, v.running, JSON.stringify(photos(i + 1)), v.desc, !v.draft]);
      const { rows: [a] } = await client.query('INSERT INTO auctions (vehicle_id, start_time, end_time, minimum_bid) VALUES ($1,$2,$3,$4) RETURNING id',
        [veh.id, new Date(now + v.start), new Date(now + v.end), v.min]);
      const key = cipher.newKey();
      await client.query('INSERT INTO tenders (auction_id, bid_key) VALUES ($1,$2)', [a.id, key]);
      auctions.push({ id: a.id, vehicleId: veh.id, key, start: now + v.start });
    }
    // FR24.3 sample bids: vehicle 4 -> bidder 1 wins; vehicle 5 -> tie, earliest (bidder 2) wins so bidder 1 loses; vehicle 1 -> an open bid of bidder 2
    const sample = [[3, 0, 85000, 2], [3, 1, 80000, 3], [4, 1, 120000, 1], [4, 0, 120000, 4], [0, 1, 165000, 1]];
    for (const [ai, bi, amount, hoursAfterStart] of sample) {
      const a = auctions[ai];
      const createdAt = new Date(a.start + hoursAfterStart * H);
      const sealed = cipher.encrypt(a.key, amount);
      await client.query('INSERT INTO bids (auction_id, user_id, cipher, iv, tag, hash, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [a.id, bidders[bi], sealed.cipher, sealed.iv, sealed.tag, cipher.hash(a.id, bidders[bi], amount, createdAt), createdAt]);
      await client.query("INSERT INTO audit_log (vehicle_id, auction_id, event, detail, actor, created_at) VALUES ($1,$2,'bid_submitted','مزايدة مشفرة (بيانات تجريبية)',$3,$4)",
        [a.vehicleId, a.id, `مستخدم #${bidders[bi]}`, createdAt]);
    }
    await client.query("INSERT INTO audit_log (event, detail, actor) VALUES ('demo_reset', 'تم تحميل البيانات التجريبية', 'system')");
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK'); throw e;
  } finally { client.release(); }
}

module.exports = { ensureSchema, resetDemoData };
