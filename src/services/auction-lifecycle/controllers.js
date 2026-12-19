// «controller» classes of the Auction Lifecycle service. Each one only passes the call to its manager.
const { implement } = require('../../core/interface');
const { IScheduleController, IStatusController, IResultRulesController } = require('./interfaces');

class ScheduleController {
  constructor(schedule) { this.schedule = schedule; implement(this, IScheduleController); }   // - schedule: IAuctionSchedule
  scheduleAuction(vehicleId, start, end, minBid) { return this.schedule.scheduleAuction(vehicleId, start, end, minBid); }
  editSchedule(auctionId, start, end, minBid) { return this.schedule.editSchedule(auctionId, start, end, minBid); }
  cancelAuction(auctionId) { return this.schedule.cancelAuction(auctionId); }
  getSchedule(auctionId) { return this.schedule.getSchedule(auctionId); }
}
class StatusController {
  constructor(status) { this.status = status; implement(this, IStatusController); }   // - status: IAuction
  getStatus(id) { return this.status.getStatus(id); }
  getTimeLeft(id) { return this.status.getTimeLeft(id); }
  getEndTime(id) { return this.status.getEndTime(id); }
  getMinimumBid(id) { return this.status.getMinimumBid(id); }
  isBidWindowOpen(id) { return this.status.isBidWindowOpen(id); }
  closeDueAuctions() { return this.status.closeDueAuctions(); }
  getAuctionInfo(id) { return this.status.getAuctionInfo(id); }
}
class ResultRulesController {
  constructor(rules) { this.rules = rules; implement(this, IResultRulesController); }   // - rules: IResultRules
  breakTie(equalBids) { return this.rules.breakTie(equalBids); }
  hasNoWinner(n) { return this.rules.hasNoWinner(n); }
  getRules() { return this.rules.getRules(); }
}

module.exports = { ScheduleController, StatusController, ResultRulesController };
