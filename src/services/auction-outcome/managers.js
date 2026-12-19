// Manager classes of the Auction Outcome service
const { implement } = require('../../core/interface');
const { IOutcome, IAuditLog, IWinnerSelection } = require('./interfaces');
const { Outcome, AuditEntry } = require('./models');

// Audit manager: FR20 (implements IAuditLog)
class AuditManager {
  constructor({ outcomeDB }) { this.outcomeDB = outcomeDB; implement(this, IAuditLog); }
  async record(vehicleId, auctionId, event, detail, actor = 'system') {
    await this.outcomeDB.saveEvent(new AuditEntry({ vehicleId, auctionId, event, detail, actor }));
  }
  async getAuditLog(vehicleId) { return this.outcomeDB.findEvents(vehicleId || null); }
}

// Winner manager: FR17.1-17.3 with the rules of FR16 (implements IWinnerSelection)
class WinnerManager {
  constructor({ outcomeDB, bidQuery, resultRules, audit }) {
    this.outcomeDB = outcomeDB;     // IOutcomeDB
    this.bidQuery = bidQuery;       // IBidQuery (Bid Registry)
    this.resultRules = resultRules; // IResultRules (Auction Lifecycle)
    this.audit = audit;             // IAuditLog
    implement(this, IWinnerSelection);
  }
  async selectWinner(auctionId, info) {
    const existing = await this.outcomeDB.findOutcome(auctionId);
    if (existing) return existing.getWinnerUserId();   // FR17.3 never recalculated
    const ranked = await this.bidQuery.rankValidBids(auctionId, info.getMinimumBid(), info.getEndTime());
    let outcome;
    if (this.resultRules.hasNoWinner(ranked.length)) {
      outcome = new Outcome({ auctionId, result: 'no_winner' });
    } else {
      const top = await this.bidQuery.findHighest(auctionId, info.getMinimumBid(), info.getEndTime());
      const winner = top.length > 1 ? this.resultRules.breakTie(top) : top[0];
      outcome = new Outcome({ auctionId, winnerUserId: winner.getUserId(), winningAmount: winner.getAmount(), result: 'won' });
    }
    if (await this.outcomeDB.saveOutcome(outcome)) {   // recorded once, even if closing had to be tried again
      await this.audit.record(info.getVehicleId(), auctionId, 'auction_closed', 'أغلق المزاد عند وقت النهاية (ساعة الخادم)');
      await this.audit.record(info.getVehicleId(), auctionId, 'winner_selected', outcome.getResult() === 'won'
        ? `الفائز: مستخدم #${outcome.getWinnerUserId()} بمبلغ ${outcome.getWinningAmount()} جنيه`
        : 'انتهى المزاد بدون فائز (لا توجد مزايدة صحيحة)');
    }
    return outcome.getWinnerUserId();
  }
}

// Outcome manager: FR17.4-17.6, FR19 (implements IOutcome)
class OutcomeManager {
  constructor({ outcomeDB, auction, bidQuery }) {
    this.outcomeDB = outcomeDB; this.auction = auction; this.bidQuery = bidQuery;   // IOutcomeDB, IAuction, IBidQuery
    implement(this, IOutcome);
  }
  async getOutcomeFor(vehicleId, userId) {
    const status = await this.auction.getStatus(vehicleId);
    if (status !== 'ended') return { state: status };
    const info = await this.auction.getAuctionInfo(vehicleId);
    const o = await this.outcomeDB.findOutcome(info.getId());
    if (o && userId && o.getWinnerUserId() === userId) return { state: 'won', amount: o.getWinningAmount() };   // FR17.4
    return { state: 'ended' };   // FR17.5, 17.6: no winner identity or amount for anyone else
  }
  async getMyBids(userId) {   // FR19.1-19.3
    const bids = await this.bidQuery.getBidsOf(userId);
    const summaries = await this.outcomeDB.findAuctionSummaries(bids.map((b) => b.getAuctionId()));
    const rows = [];
    for (const b of bids) {
      const s = summaries.find((x) => x.id === b.getAuctionId());
      if (!s) continue;
      const o = await this.outcomeDB.findOutcome(b.getAuctionId());
      const status = !o ? 'open' : (o.getWinnerUserId() === userId ? 'won' : 'not_won');
      rows.push({ vehicleId: s.vehicle_id, vehicleName: s.name, photo: (s.photos || [])[0] || null, amount: b.getAmount(),
        bidAt: b.getCreatedAt(), endTime: s.end_time, status });
    }
    return rows.sort((x, y) => new Date(x.endTime) - new Date(y.endTime));   // FR19.3
  }
}

module.exports = { AuditManager, WinnerManager, OutcomeManager };
