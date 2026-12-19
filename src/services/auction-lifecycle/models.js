// «model» classes: Auction (IAuctionInfo) and RuleSet (IRuleSet)
class Auction {
  constructor({ id = null, vehicleId, startTime, endTime, minimumBid, status = 'scheduled', closedAt = null }) {
    Object.assign(this, { id, vehicleId, startTime: new Date(startTime), endTime: new Date(endTime), minimumBid: Number(minimumBid), status, closedAt });
  }
  getId() { return this.id; }
  getVehicleId() { return this.vehicleId; }
  getStartTime() { return this.startTime; }
  getEndTime() { return this.endTime; }
  getMinimumBid() { return this.minimumBid; }
  getStatus() { return this.status; }
}

class RuleSet {
  constructor() {
    this.tieRule = 'earliest bid wins';          // FR16.1
    this.noWinnerRule = 'ends unsold';           // FR16.2, FR16.3
    this.updatedAt = new Date();
  }
  getTieRule() { return this.tieRule; }
  getNoWinnerRule() { return this.noWinnerRule; }
  getUpdatedAt() { return this.updatedAt; }
}

module.exports = { Auction, RuleSet };
