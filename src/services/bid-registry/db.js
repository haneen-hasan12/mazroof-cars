// Adapters: Bid DB (IBidDB) and the AES-256-GCM cipher (IBidCipher) that keeps every amount sealed
const crypto = require('crypto');
const { implement } = require('../../core/interface');
const { IBidDB, IBidCipher } = require('./interfaces');
const { Bid, Tender } = require('./models');

const toBid = (r) => r && new Bid({ id: r.id, auctionId: r.auction_id, userId: r.user_id, cipher: r.cipher, iv: r.iv,
  tag: r.tag, hash: r.hash, createdAt: r.created_at });

class BidDB {
  constructor(pool) { this.pool = pool; implement(this, IBidDB); }
  async saveTender(t) {
    await this.pool.query('INSERT INTO tenders (auction_id, bid_key) VALUES ($1,$2) ON CONFLICT (auction_id) DO NOTHING', [t.getAuctionId(), t.getBidKey()]);
  }
  async findTender(auctionId) {
    const { rows } = await this.pool.query('SELECT * FROM tenders WHERE auction_id=$1', [auctionId]);
    return rows[0] && new Tender({ auctionId: rows[0].auction_id, bidKey: rows[0].bid_key, createdAt: rows[0].created_at });
  }
  async saveBid(b) {
    const { rows } = await this.pool.query(
      'INSERT INTO bids (auction_id, user_id, cipher, iv, tag, hash, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *',
      [b.getAuctionId(), b.getUserId(), b.cipher, b.iv, b.tag, b.getHash(), b.getCreatedAt()]);
    return toBid(rows[0]);
  }
  async findBidsByAuction(auctionId) {
    const { rows } = await this.pool.query('SELECT * FROM bids WHERE auction_id=$1 ORDER BY created_at, id', [auctionId]);
    return rows.map(toBid);
  }
  async findBidsByUser(userId) {
    const { rows } = await this.pool.query('SELECT * FROM bids WHERE user_id=$1 ORDER BY created_at', [userId]);
    return rows.map(toBid);
  }
  async findBid(auctionId, userId) {
    const { rows } = await this.pool.query('SELECT * FROM bids WHERE auction_id=$1 AND user_id=$2', [auctionId, userId]);
    return toBid(rows[0]);
  }
  async countBidsForVehicle(vehicleId) {
    const { rows } = await this.pool.query('SELECT count(*)::int AS n FROM bids b JOIN auctions a ON a.id=b.auction_id WHERE a.vehicle_id=$1', [vehicleId]);
    return rows[0].n;
  }
}

class BidCipher {
  constructor() { implement(this, IBidCipher); }
  newKey() { return crypto.randomBytes(32).toString('base64'); }   // FR9.3 one key per auction
  encrypt(key, amount) {                                           // FR10.2
    const iv = crypto.randomBytes(12);
    const c = crypto.createCipheriv('aes-256-gcm', Buffer.from(key, 'base64'), iv);
    const cipher = Buffer.concat([c.update(String(amount), 'utf8'), c.final()]);
    return { cipher: cipher.toString('base64'), iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64') };
  }
  decrypt(key, { cipher, iv, tag }) {                              // FR10.5
    const d = crypto.createDecipheriv('aes-256-gcm', Buffer.from(key, 'base64'), Buffer.from(iv, 'base64'));
    d.setAuthTag(Buffer.from(tag, 'base64'));
    return Number(Buffer.concat([d.update(Buffer.from(cipher, 'base64')), d.final()]).toString('utf8'));
  }
  hash(auctionId, userId, amount, createdAt) {
    return crypto.createHash('sha256').update(`${auctionId}|${userId}|${Number(amount).toFixed(2)}|${new Date(createdAt).toISOString()}`).digest('hex');
  }
}

module.exports = { BidDB, BidCipher };
