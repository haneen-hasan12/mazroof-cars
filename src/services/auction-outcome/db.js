// Adapter for the Outcome DB (IOutcomeDB)
const { implement } = require('../../core/interface');
const { IOutcomeDB } = require('./interfaces');
const { Outcome, AuditEntry } = require('./models');

class OutcomeDB {
  constructor(pool) { this.pool = pool; implement(this, IOutcomeDB); }
  async saveOutcome(o) {   // FR17.2-17.3: written once, never changed
    const { rowCount } = await this.pool.query(`INSERT INTO outcomes (auction_id, winner_user_id, winning_amount, result) VALUES ($1,$2,$3,$4)
      ON CONFLICT (auction_id) DO NOTHING`, [o.getAuctionId(), o.getWinnerUserId(), o.getWinningAmount(), o.getResult()]);
    return rowCount === 1;
  }
  async findOutcome(auctionId) {
    const { rows } = await this.pool.query('SELECT * FROM outcomes WHERE auction_id=$1', [auctionId]);
    const r = rows[0];
    return r && new Outcome({ auctionId: r.auction_id, winnerUserId: r.winner_user_id, winningAmount: r.winning_amount, result: r.result, decidedAt: r.decided_at });
  }
  async saveEvent(e) {
    await this.pool.query('INSERT INTO audit_log (vehicle_id, auction_id, event, detail, actor) VALUES ($1,$2,$3,$4,$5)',
      [e.vehicleId, e.auctionId, e.event, e.detail, e.actor]);
  }
  async findEvents(vehicleId) {
    const { rows } = vehicleId
      ? await this.pool.query('SELECT l.*, v.name AS vehicle_name FROM audit_log l LEFT JOIN vehicles v ON v.id = l.vehicle_id WHERE l.vehicle_id=$1 ORDER BY l.created_at DESC, l.id DESC LIMIT 300', [vehicleId])
      : await this.pool.query('SELECT l.*, v.name AS vehicle_name FROM audit_log l LEFT JOIN vehicles v ON v.id = l.vehicle_id ORDER BY l.created_at DESC, l.id DESC LIMIT 300');
    return rows.map((r) => Object.assign(new AuditEntry({ id: r.id, vehicleId: r.vehicle_id, auctionId: r.auction_id, event: r.event,
      detail: r.detail, actor: r.actor, createdAt: r.created_at }), { vehicleName: r.vehicle_name }));
  }
  // read-only view used by Track My Bids: vehicle name, end time and status of the given auctions
  async findAuctionSummaries(auctionIds) {
    if (!auctionIds.length) return [];
    const { rows } = await this.pool.query(`SELECT a.id, a.vehicle_id, a.end_time, a.status, v.name, v.photos
      FROM auctions a JOIN vehicles v ON v.id = a.vehicle_id WHERE a.id = ANY($1::int[])`, [auctionIds]);
    return rows;
  }
}
module.exports = OutcomeDB;
