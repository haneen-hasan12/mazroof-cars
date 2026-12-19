// «model» classes: Outcome and AuditEntry
class Outcome {
  constructor({ auctionId, winnerUserId = null, winningAmount = null, result, decidedAt = new Date() }) {
    Object.assign(this, { auctionId, winnerUserId, winningAmount: winningAmount === null ? null : Number(winningAmount), result, decidedAt });
  }
  getAuctionId() { return this.auctionId; }
  getWinnerUserId() { return this.winnerUserId; }
  getWinningAmount() { return this.winningAmount; }
  getResult() { return this.result; }
  getDecidedAt() { return this.decidedAt; }
}
class AuditEntry {
  constructor({ id = null, vehicleId, auctionId, event, detail = '', actor = 'system', createdAt = new Date() }) {
    Object.assign(this, { id, vehicleId, auctionId, event, detail, actor, createdAt });
  }
  getEvent() { return this.event; }
  getCreatedAt() { return this.createdAt; }
}
module.exports = { Outcome, AuditEntry };
