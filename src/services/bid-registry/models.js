// «model» classes: Bid (IBidInfo) and Tender (ITender)
class Bid {
  constructor({ id = null, auctionId, userId, amount = null, cipher, iv, tag, hash, createdAt = new Date() }) {
    Object.assign(this, { id, auctionId, userId, amount, cipher, iv, tag, hash, createdAt });
  }
  getId() { return this.id; }
  getAuctionId() { return this.auctionId; }
  getUserId() { return this.userId; }
  getAmount() { return this.amount; }   // only known after the bid is opened / for its own bidder
  getHash() { return this.hash; }
  getCreatedAt() { return this.createdAt; }
}
class Tender {
  constructor({ auctionId, bidKey, createdAt = new Date() }) { Object.assign(this, { auctionId, bidKey, createdAt }); }
  getAuctionId() { return this.auctionId; }
  getBidKey() { return this.bidKey; }
}
module.exports = { Bid, Tender };
