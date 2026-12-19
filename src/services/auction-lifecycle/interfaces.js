// Auction Lifecycle service (S4, Member 4) - interfaces of the Level 3 class diagram
const { defineInterface } = require('../../core/interface');

const IScheduleController = defineInterface('IScheduleController', ['scheduleAuction', 'editSchedule', 'cancelAuction', 'getSchedule']);
const IStatusController = defineInterface('IStatusController',
  ['getStatus', 'getTimeLeft', 'getEndTime', 'getMinimumBid', 'isBidWindowOpen', 'closeDueAuctions']);
const IResultRulesController = defineInterface('IResultRulesController', ['breakTie', 'hasNoWinner', 'getRules']);

const IAuctionSchedule = defineInterface('IAuctionSchedule', ['scheduleAuction', 'editSchedule', 'cancelAuction', 'getSchedule']);
const IAuction = defineInterface('IAuction', ['getStatus', 'getTimeLeft', 'getEndTime', 'getMinimumBid', 'isBidWindowOpen', 'closeDueAuctions']);
const IResultRules = defineInterface('IResultRules', ['breakTie', 'hasNoWinner', 'getRules']);

const IScheduleRule = defineInterface('IScheduleRule', ['check']);   // OCP

// required interfaces (sockets)
const IClock = defineInterface('IClock', ['now']);
const IAuctionDB = defineInterface('IAuctionDB', ['save', 'update', 'findById', 'findByVehicle', 'findDue', 'delete']);
const IWinnerSelection = defineInterface('IWinnerSelection', ['selectWinner']);

module.exports = { IScheduleController, IStatusController, IResultRulesController, IAuctionSchedule, IAuction,
  IResultRules, IScheduleRule, IClock, IAuctionDB, IWinnerSelection };
