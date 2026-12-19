// «controller» classes of the Bid Registry service
const { implement } = require('../../core/interface');
const { ISealedBidController, IBidAdminController, IBidQueryController } = require('./interfaces');

class SealedBidController {
  constructor(sealedBid) { this.sealedBid = sealedBid; implement(this, ISealedBidController); }   // - sealedBid: ISealedBid
  async submitBid(req, res) { res.status(201).json(await this.sealedBid.submitBid(req.userId, Number(req.body.vehicleId), req.body.amount)); }   // POST
  async getMyBid(req, res) { res.json({ bid: await this.sealedBid.getMyBid(req.userId, Number(req.params.vehicleId)) }); }                    // GET
}
class BidAdminController {
  constructor(bidAdmin) { this.bidAdmin = bidAdmin; implement(this, IBidAdminController); }   // - bidAdmin: IBidAdmin
  setUpTender(auctionId) { return this.bidAdmin.setUpTender(auctionId); }
  openBids(vehicleId, adminName) { return this.bidAdmin.openBids(vehicleId, adminName); }
  getRecords(vehicleId) { return this.bidAdmin.getRecords(vehicleId); }
}
class BidQueryController {
  constructor(bidQuery) { this.bidQuery = bidQuery; implement(this, IBidQueryController); }   // - bidQuery: IBidQuery
  rankValidBids(a, m, e) { return this.bidQuery.rankValidBids(a, m, e); }
  findHighest(a, m, e) { return this.bidQuery.findHighest(a, m, e); }
  getBidsOf(userId) { return this.bidQuery.getBidsOf(userId); }
  hasBids(vehicleId) { return this.bidQuery.hasBids(vehicleId); }
}
module.exports = { SealedBidController, BidAdminController, BidQueryController };
