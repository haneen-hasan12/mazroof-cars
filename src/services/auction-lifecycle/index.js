// Auction Lifecycle service (S4) - wiring + routes. Ports: pSchedule, pAuction, pRules, pClock.
const express = require('express');
const { wrap } = require('../../core/http');
const { AuctionDB, ServerClock } = require('./db');
const { EndAfterStartRule, EndInFutureRule, MinimumBidRule, ValidDatesRule } = require('./rules');
const { ScheduleManager, StatusManager, ResultRulesManager } = require('./managers');
const { ScheduleController, StatusController, ResultRulesController } = require('./controllers');

function createAuctionLifecycle(pool) {
  const auctionDB = new AuctionDB(pool);
  const clock = new ServerClock();
  const statusManager = new StatusManager({ auctionDB, clock });
  const scheduleController = new ScheduleController(new ScheduleManager({ auctionDB, clock,
    rules: [new ValidDatesRule(), new EndAfterStartRule(), new EndInFutureRule(), new MinimumBidRule()] }));
  const statusController = new StatusController(statusManager);
  const resultRulesController = new ResultRulesController(new ResultRulesManager());

  const router = express.Router();
  router.get('/time', (req, res) => res.json({ now: clock.now().toISOString() }));   // server time for countdowns
  router.get('/auctions/:vehicleId/status', wrap(async (req, res) => {
    const id = Number(req.params.vehicleId);
    res.json({ status: await statusController.getStatus(id), timeLeftMs: await statusController.getTimeLeft(id),
      endTime: await statusController.getEndTime(id), minimumBid: await statusController.getMinimumBid(id) });
  }));

  // the Server Clock closes due auctions (FR13.12)
  let timer = null;
  const startClock = (ms = 5000) => {
    const tick = () => statusController.closeDueAuctions().catch((e) => console.error('closeDueAuctions', e.message));
    tick(); timer = setInterval(tick, ms);
  };
  const stopClock = () => timer && clearInterval(timer);

  return { router, scheduleController, statusController, resultRulesController, statusManager, startClock, stopClock };
}

module.exports = createAuctionLifecycle;
