// Manager classes of the Auction Lifecycle service
const { implement } = require('../../core/interface');
const { AppError } = require('../../core/http');
const { IAuctionSchedule, IAuction, IResultRules } = require('./interfaces');
const { Auction, RuleSet } = require('./models');

// Schedule manager: FR13.1-13.8 (implements IAuctionSchedule)
class ScheduleManager {
  constructor({ auctionDB, clock, rules }) {
    this.auctionDB = auctionDB; this.clock = clock; this.rules = rules;   // IAuctionDB, IClock, List<IScheduleRule>
    implement(this, IAuctionSchedule);
  }
  validate(auction) {
    const now = this.clock.now();
    for (const rule of this.rules) {
      const problem = rule.check(auction, now);
      if (problem) throw new AppError(400, problem, 'SCHEDULE_RULE');
    }
  }
  async scheduleAuction(vehicleId, start, end, minBid) {
    const auction = new Auction({ vehicleId, startTime: start, endTime: end, minimumBid: minBid });
    this.validate(auction);
    return this.auctionDB.save(auction);   // stored in UTC (FR13.7)
  }
  async editSchedule(auctionId, start, end, minBid) {
    const old = await this.auctionDB.findById(auctionId);
    if (!old) throw new AppError(404, 'المزاد غير موجود', 'NOT_FOUND');
    if (old.getStatus() === 'closed') throw new AppError(400, 'لا يمكن تعديل مزاد انتهى', 'CLOSED');
    const auction = new Auction({ id: auctionId, vehicleId: old.getVehicleId(), startTime: start, endTime: end, minimumBid: minBid });
    this.validate(auction);
    return this.auctionDB.update(auction);
  }
  async cancelAuction(auctionId) { await this.auctionDB.delete(auctionId); return true; }
  async getSchedule(auctionId) { return this.auctionDB.findById(auctionId); }
}

// Status manager: FR13.6, FR13.9-13.14 (implements IAuction)
class StatusManager {
  constructor({ auctionDB, clock }) {
    this.auctionDB = auctionDB; this.clock = clock;   // IAuctionDB, IClock
    this.winner = null;                               // IWinnerSelection (set when Auction Outcome starts)
    implement(this, IAuction);
  }
  setWinnerSelection(winner) { this.winner = winner; }
  static statusOf(a, now) {
    if (!a) return 'none';
    if (a.getStatus() === 'closed' || now >= a.getEndTime()) return 'ended';
    if (now >= a.getStartTime()) return 'open';   // FR13.6
    return 'scheduled';
  }
  async getStatus(vehicleId) { return StatusManager.statusOf(await this.auctionDB.findByVehicle(vehicleId), this.clock.now()); }
  async getTimeLeft(vehicleId) {
    const a = await this.auctionDB.findByVehicle(vehicleId);
    return a ? Math.max(0, a.getEndTime() - this.clock.now()) : 0;   // FR13.10 from server time
  }
  async getEndTime(vehicleId) { const a = await this.auctionDB.findByVehicle(vehicleId); return a ? a.getEndTime() : null; }
  async getMinimumBid(vehicleId) { const a = await this.auctionDB.findByVehicle(vehicleId); return a ? a.getMinimumBid() : null; }
  async isBidWindowOpen(vehicleId) { return (await this.getStatus(vehicleId)) === 'open'; }   // FR13.13
  async getAuctionInfo(vehicleId) { return this.auctionDB.findByVehicle(vehicleId); }
  async closeDueAuctions() {   // FR13.12, FR13.14 - run by the Server Clock every few seconds
    const due = await this.auctionDB.findDue(this.clock.now());
    for (const a of due) {
      try {   // the winner is saved before the auction is marked closed, so a failure is tried again on the next tick
        if (this.winner) await this.winner.selectWinner(a.getId(), a);
        a.status = 'closed'; a.closedAt = this.clock.now();
        await this.auctionDB.update(a);
      } catch (e) { console.error(`closing auction ${a.getId()} failed, will retry:`, e.message); }
    }
    return due.length;
  }
}

// Result rules manager: FR16 (implements IResultRules)
class ResultRulesManager {
  constructor() { this.ruleSet = new RuleSet(); implement(this, IResultRules); }
  breakTie(equalBids) {   // FR16.1 earliest recorded bid wins
    return [...equalBids].sort((x, y) => new Date(x.getCreatedAt()) - new Date(y.getCreatedAt()))[0];
  }
  hasNoWinner(validBidCount) { return validBidCount === 0; }   // FR16.2, FR16.3
  getRules() { return this.ruleSet; }
}

module.exports = { ScheduleManager, StatusManager, ResultRulesManager };
