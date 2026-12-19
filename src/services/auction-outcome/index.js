// Auction Outcome service (S5) - wiring + routes. Ports: pOutcome (IOutcome), IAuditLog, IWinnerSelection.
const express = require('express');
const { wrap } = require('../../core/http');
const OutcomeDB = require('./db');
const { AuditManager, WinnerManager, OutcomeManager } = require('./managers');
const { OutcomeController, AuditController, WinnerController } = require('./controllers');

function createAuditLog(pool) {   // created first: the Bid Registry needs IAuditLog
  const outcomeDB = new OutcomeDB(pool);
  return { outcomeDB, auditController: new AuditController(new AuditManager({ outcomeDB })) };
}

function createAuctionOutcome({ outcomeDB, auditController }, { auction, bidQuery, resultRules, currentUser, requireBidder }) {
  const winnerController = new WinnerController(new WinnerManager({ outcomeDB, bidQuery, resultRules, audit: auditController }));
  const outcomeController = new OutcomeController(new OutcomeManager({ outcomeDB, auction, bidQuery }));
  const router = express.Router();
  router.get('/outcome/:vehicleId', currentUser, wrap((q, s) => outcomeController.getOutcomeFor(q, s)));
  router.get('/my-bids', currentUser, requireBidder, wrap((q, s) => outcomeController.getMyBids(q, s)));
  return { router, winnerController };
}

module.exports = { createAuditLog, createAuctionOutcome };
