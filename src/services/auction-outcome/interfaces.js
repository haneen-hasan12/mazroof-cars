// Auction Outcome service (S5, Member 5) - interfaces (names from Level 1 / section 6.1.1)
const { defineInterface } = require('../../core/interface');

const IOutcomeController = defineInterface('IOutcomeController', ['getOutcomeFor', 'getMyBids']);
const IAuditController = defineInterface('IAuditController', ['record', 'getAuditLog']);
const IWinnerController = defineInterface('IWinnerController', ['selectWinner']);

const IOutcome = defineInterface('IOutcome', ['getOutcomeFor', 'getMyBids']);       // FR17, FR19
const IAuditLog = defineInterface('IAuditLog', ['record', 'getAuditLog']);          // FR20
const IWinnerSelection = defineInterface('IWinnerSelection', ['selectWinner']);     // FR17.1-17.3

const IOutcomeDB = defineInterface('IOutcomeDB', ['saveOutcome', 'findOutcome', 'saveEvent', 'findEvents', 'findAuctionSummaries']);

module.exports = { IOutcomeController, IAuditController, IWinnerController, IOutcome, IAuditLog, IWinnerSelection, IOutcomeDB };
