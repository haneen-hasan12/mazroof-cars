// Composition root: builds the six services of the Level 1 diagram and connects them through their interfaces.
const path = require('path');
const express = require('express');
const { errorHandler } = require('./core/http');
const createUserAccess = require('./services/user-access');
const createAuctionLifecycle = require('./services/auction-lifecycle');
const createBidRegistry = require('./services/bid-registry');
const { createAuditLog, createAuctionOutcome } = require('./services/auction-outcome');
const createVehicleCatalog = require('./services/vehicle-catalog');
const createAdminDashboard = require('./services/admin-dashboard');

function createApp(pool) {
  // S2 User Access (no required services)
  const userAccess = createUserAccess(pool);
  const { currentUser, requireBidder, requireAdmin } = userAccess;
  // S4 Auction Lifecycle (requires IClock, IWinnerSelection - connected below)
  const lifecycle = createAuctionLifecycle(pool);
  const auction = lifecycle.statusController;   // IAuction
  // S5 audit part first, because S3 records every bid in the audit log
  const auditPart = createAuditLog(pool);
  // S3 Bid Registry (requires ISession, IAuction, IAuditLog)
  const bids = createBidRegistry(pool, { auction, audit: auditPart.auditController, currentUser, requireBidder });
  // S5 Auction Outcome (requires ISession, IBidQuery, IResultRules)
  const outcome = createAuctionOutcome(auditPart, { auction, bidQuery: bids.bidQueryController,
    resultRules: lifecycle.resultRulesController, currentUser, requireBidder });
  lifecycle.statusManager.setWinnerSelection(outcome.winnerController);   // S4 -> S5 IWinnerSelection
  // S1 Vehicle Catalog (requires IAuction, IBidQuery)
  const catalog = createVehicleCatalog(pool, { auction, bidQuery: bids.bidQueryController });
  // S6 Admin Dashboard (requires IAccessControl, IVehicleInventory, IAuctionSchedule, IBidAdmin, IAuditLog)
  const admin = createAdminDashboard(pool, {
    access: userAccess.accessController, inventory: catalog.inventoryController, schedule: lifecycle.scheduleController,
    auction, bidAdmin: bids.bidAdminController, audit: auditPart.auditController, details: catalog.detailsController.details,
    currentUser, requireAdmin,
    userName: async (id) => { const { rows } = await pool.query('SELECT username, phone FROM users WHERE id=$1', [id]); return rows[0] ? (rows[0].username || rows[0].phone) : 'admin'; },
  });

  const app = express();
  app.use(express.json({ limit: '1mb' }));
  const api = express.Router();
  for (const r of [userAccess.router, lifecycle.router, bids.router, outcome.router, catalog.router, admin.router]) api.use(r);
  app.use('/api', api);
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
  app.use(express.static(path.join(__dirname, '..', 'public'), { extensions: ['html'] }));
  app.use(errorHandler);
  return { app, startClock: lifecycle.startClock, stopClock: lifecycle.stopClock,
    closeDueAuctions: () => lifecycle.statusController.closeDueAuctions() };
}

module.exports = createApp;
