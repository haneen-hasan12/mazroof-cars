// Adapters for the required interfaces: Auction DB (IAuctionDB) and the «external» Server Clock (IClock)
const { implement } = require('../../core/interface');
const { IAuctionDB, IClock } = require('./interfaces');
const { Auction } = require('./models');

const toAuction = (r) => r && new Auction({ id: r.id, vehicleId: r.vehicle_id, startTime: r.start_time, endTime: r.end_time,
  minimumBid: r.minimum_bid, status: r.status, closedAt: r.closed_at });

class AuctionDB {
  constructor(pool) { this.pool = pool; implement(this, IAuctionDB); }
  async save(a) {
    const { rows } = await this.pool.query(
      'INSERT INTO auctions (vehicle_id, start_time, end_time, minimum_bid) VALUES ($1,$2,$3,$4) RETURNING *',
      [a.getVehicleId(), a.getStartTime(), a.getEndTime(), a.getMinimumBid()]);
    return toAuction(rows[0]);
  }
  async update(a) {
    const { rows } = await this.pool.query(
      'UPDATE auctions SET start_time=$2, end_time=$3, minimum_bid=$4, status=$5, closed_at=$6 WHERE id=$1 RETURNING *',
      [a.getId(), a.getStartTime(), a.getEndTime(), a.getMinimumBid(), a.getStatus(), a.closedAt]);
    return toAuction(rows[0]);
  }
  async findById(id) { const { rows } = await this.pool.query('SELECT * FROM auctions WHERE id=$1', [id]); return toAuction(rows[0]); }
  async findByVehicle(vehicleId) { const { rows } = await this.pool.query('SELECT * FROM auctions WHERE vehicle_id=$1', [vehicleId]); return toAuction(rows[0]); }
  async findDue(now) {
    const { rows } = await this.pool.query("SELECT * FROM auctions WHERE status <> 'closed' AND end_time <= $1 ORDER BY end_time", [now]);
    return rows.map(toAuction);
  }
  async delete(id) { await this.pool.query('DELETE FROM auctions WHERE id=$1', [id]); }
}

// «external» Server Clock: the server's own UTC time (FR13.10, FR13.12)
class ServerClock {
  constructor() { implement(this, IClock); }
  now() { return new Date(); }
}

module.exports = { AuctionDB, ServerClock };
