// «controller» classes of the Auction Outcome service
const { implement } = require('../../core/interface');
const { IOutcomeController, IAuditController, IWinnerController } = require('./interfaces');

class OutcomeController {
  constructor(outcome) { this.outcome = outcome; implement(this, IOutcomeController); }   // - outcome: IOutcome
  async getOutcomeFor(req, res) { res.json(await this.outcome.getOutcomeFor(Number(req.params.vehicleId), req.userId)); }   // GET
  async getMyBids(req, res) { res.json({ bids: await this.outcome.getMyBids(req.userId) }); }                              // GET
}
class AuditController {
  constructor(audit) { this.audit = audit; implement(this, IAuditController); }   // - audit: IAuditLog
  record(...a) { return this.audit.record(...a); }
  getAuditLog(vehicleId) { return this.audit.getAuditLog(vehicleId); }
}
class WinnerController {
  constructor(winner) { this.winner = winner; implement(this, IWinnerController); }   // - winner: IWinnerSelection
  selectWinner(auctionId, info) { return this.winner.selectWinner(auctionId, info); }
}
module.exports = { OutcomeController, AuditController, WinnerController };
