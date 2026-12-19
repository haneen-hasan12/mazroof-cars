// Manager classes of the Bid Registry service
const { implement } = require('../../core/interface');
const { AppError } = require('../../core/http');
const { ISealedBid, IBidAdmin, IBidQuery } = require('./interfaces');
const { Bid, Tender } = require('./models');

// helper used by the managers: open one bid with its auction key and check its hash
function openBid(cipher, key, b) {
  const amount = cipher.decrypt(key, b);
  const intact = cipher.hash(b.getAuctionId(), b.getUserId(), amount, b.getCreatedAt()) === b.getHash();
  const opened = new Bid({ ...b, amount });
  opened.intact = intact;
  return opened;
}

// Sealed bid manager: FR10.1-10.3 (implements ISealedBid)
class SealedBidManager {
  constructor({ bidDB, cipher, auction, audit }) {
    this.bidDB = bidDB; this.cipher = cipher;   // IBidDB, IBidCipher
    this.auction = auction;                     // IAuction (Auction Lifecycle)
    this.audit = audit;                         // IAuditLog (Auction Outcome)
    implement(this, ISealedBid);
  }
  async submitBid(userId, vehicleId, amount) {
    const info = await this.auction.getAuctionInfo(vehicleId);
    if (!info) throw new AppError(404, 'لا يوجد مزاد لهذه السيارة', 'NO_AUCTION');
    if (!(await this.auction.isBidWindowOpen(vehicleId))) {   // FR13.13 server time
      await this.audit.record(vehicleId, info.getId(), 'bid_rejected', 'محاولة مزايدة خارج وقت المزاد', `مستخدم #${userId}`);
      throw new AppError(400, 'المزاد غير مفتوح الآن', 'AUCTION_CLOSED');
    }
    const value = Number(amount);
    const min = await this.auction.getMinimumBid(vehicleId);
    if (!Number.isFinite(value) || value < min) {   // FR10.1
      await this.audit.record(vehicleId, info.getId(), 'bid_rejected', 'مبلغ أقل من أقل مزايدة', `مستخدم #${userId}`);
      throw new AppError(400, `المبلغ يجب أن يكون ${min} جنيه أو أكثر`, 'BELOW_MINIMUM');
    }
    if (await this.bidDB.findBid(info.getId(), userId)) throw new AppError(400, 'لقد قدمت مزايدة على هذه السيارة بالفعل', 'ALREADY_BID');
    const tender = await this.bidDB.findTender(info.getId());
    const createdAt = new Date();
    const sealed = this.cipher.encrypt(tender.getBidKey(), value);
    const bid = await this.bidDB.saveBid(new Bid({ auctionId: info.getId(), userId, ...sealed, createdAt,
      hash: this.cipher.hash(info.getId(), userId, value, createdAt) })).catch((e) => {
      if (e.code === '23505') throw new AppError(400, 'لقد قدمت مزايدة على هذه السيارة بالفعل', 'ALREADY_BID');   // two requests at the same moment
      throw e;
    });
    await this.audit.record(vehicleId, info.getId(), 'bid_submitted', `مزايدة مشفرة #${bid.getId()} (hash ${bid.getHash().slice(0, 12)}…)`, `مستخدم #${userId}`);   // FR20.1
    return { bidId: bid.getId(), amount: value, createdAt: bid.getCreatedAt() };   // FR11/12 receipt: only the bidder sees the amount
  }
  async getMyBid(userId, vehicleId) {
    const info = await this.auction.getAuctionInfo(vehicleId);
    if (!info) return null;
    const b = await this.bidDB.findBid(info.getId(), userId);
    if (!b) return null;
    const tender = await this.bidDB.findTender(info.getId());
    return { amount: this.cipher.decrypt(tender.getBidKey(), b), createdAt: b.getCreatedAt() };
  }
}

// Bid admin manager: FR9, FR10.4-10.6, FR12 (implements IBidAdmin)
class BidAdminManager {
  constructor({ bidDB, cipher, auction, audit }) { this.bidDB = bidDB; this.cipher = cipher; this.auction = auction; this.audit = audit; implement(this, IBidAdmin); }
  async setUpTender(auctionId) { await this.bidDB.saveTender(new Tender({ auctionId, bidKey: this.cipher.newKey() })); }
  async openBids(vehicleId, adminName) {   // FR10.4 only after the deadline, FR10.6 who opened them
    const info = await this.auction.getAuctionInfo(vehicleId);
    if (!info) throw new AppError(404, 'لا يوجد مزاد لهذه السيارة', 'NO_AUCTION');
    if ((await this.auction.getStatus(vehicleId)) !== 'ended') throw new AppError(400, 'لا يمكن فتح المزايدات قبل انتهاء المزاد', 'SEALED');
    const tender = await this.bidDB.findTender(info.getId());
    const bids = (await this.bidDB.findBidsByAuction(info.getId())).map((b) => openBid(this.cipher, tender.getBidKey(), b));
    await this.audit.record(vehicleId, info.getId(), 'bids_opened', `تم فتح ${bids.length} مزايدة`, adminName);
    return bids.map((b) => ({ id: b.getId(), userId: b.getUserId(), amount: b.getAmount(), createdAt: b.getCreatedAt(), hash: b.getHash(), intact: b.intact }));
  }
  async getRecords(vehicleId) {   // FR12: records without amounts while sealed
    const info = await this.auction.getAuctionInfo(vehicleId);
    if (!info) return { sealed: true, bids: [] };
    const bids = await this.bidDB.findBidsByAuction(info.getId());
    return { sealed: (await this.auction.getStatus(vehicleId)) !== 'ended',
      bids: bids.map((b) => ({ id: b.getId(), userId: b.getUserId(), createdAt: b.getCreatedAt(), hash: b.getHash() })) };
  }
}

// Bid query manager: FR11 (implements IBidQuery)
class BidQueryManager {
  constructor({ bidDB, cipher, auction }) { this.bidDB = bidDB; this.cipher = cipher; this.auction = auction; implement(this, IBidQuery); }
  async rankValidBids(auctionId, minimumBid, endTime) {   // FR11.1 valid = intact, >= minimum, on time; highest first
    const tender = await this.bidDB.findTender(auctionId);
    if (!tender) return [];
    return (await this.bidDB.findBidsByAuction(auctionId))
      .map((b) => openBid(this.cipher, tender.getBidKey(), b))
      .filter((b) => b.intact && b.getAmount() >= minimumBid && new Date(b.getCreatedAt()) <= new Date(endTime))
      .sort((x, y) => y.getAmount() - x.getAmount() || new Date(x.getCreatedAt()) - new Date(y.getCreatedAt()));
  }
  async findHighest(auctionId, minimumBid, endTime) {   // FR11.2 all bids that share the highest amount
    const ranked = await this.rankValidBids(auctionId, minimumBid, endTime);
    return ranked.filter((b) => b.getAmount() === (ranked[0] && ranked[0].getAmount()));
  }
  async getBidsOf(userId) {   // used by Track My Bids (FR19)
    const out = [];
    for (const b of await this.bidDB.findBidsByUser(userId)) {
      const tender = await this.bidDB.findTender(b.getAuctionId());
      out.push(openBid(this.cipher, tender.getBidKey(), b));
    }
    return out;
  }
  async hasBids(vehicleId) { return (await this.bidDB.countBidsForVehicle(vehicleId)) > 0; }   // FR4.6
}

module.exports = { SealedBidManager, BidAdminManager, BidQueryManager };
