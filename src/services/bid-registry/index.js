// Bid Registry service (S3) - wiring + routes. Ports: pBid (ISealedBid), IBidAdmin, IBidQuery.
const express = require('express');
const { wrap, AppError } = require('../../core/http');
const { BidDB, BidCipher } = require('./db');
const { SealedBidManager, BidAdminManager, BidQueryManager } = require('./managers');
const { SealedBidController, BidAdminController, BidQueryController } = require('./controllers');

function createBidRegistry(pool, { auction, audit, currentUser, requireBidder }) {
  const bidDB = new BidDB(pool);
  const cipher = new BidCipher();
  const sealedBidController = new SealedBidController(new SealedBidManager({ bidDB, cipher, auction, audit }));
  const bidAdminController = new BidAdminController(new BidAdminManager({ bidDB, cipher, auction, audit }));
  const bidQueryController = new BidQueryController(new BidQueryManager({ bidDB, cipher, auction }));

  const onlyBidders = (req, res, next) => (req.role === 'bidder' ? next() : next(new AppError(403, 'المزايدة متاحة لحسابات المزايدين فقط', 'BIDDERS_ONLY')));
  const router = express.Router();
  router.post('/bids', currentUser, requireBidder, onlyBidders, wrap((q, s) => sealedBidController.submitBid(q, s)));
  router.get('/bids/mine/:vehicleId', currentUser, requireBidder, wrap((q, s) => sealedBidController.getMyBid(q, s)));
  return { router, bidAdminController, bidQueryController };
}
module.exports = createBidRegistry;
