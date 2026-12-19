// Admin Dashboard service (S6) - wiring + routes under /api/admin
const express = require('express');
const { wrap } = require('../../core/http');
const { implement } = require('../../core/interface');
const { IDemoData } = require('./interfaces');
const { DashboardManager } = require('./managers');
const { AdminDashboardController } = require('./controllers');
const { resetDemoData } = require('../../db/seed');

function createAdminDashboard(pool, deps) {
  const demoData = implement({ reset: () => resetDemoData(pool) }, IDemoData);
  const controller = new AdminDashboardController(new DashboardManager({ ...deps, demoData }));
  const { currentUser, requireAdmin, userName } = deps;
  const admin = [currentUser, requireAdmin, wrap(async (req, res, next) => { req.adminName = await userName(req.userId); next(); })];

  const router = express.Router();
  router.post('/admin/login', wrap((q, s) => controller.login(q, s)));
  router.get('/admin/vehicles', ...admin, wrap((q, s) => controller.listVehicles(q, s)));
  router.post('/admin/vehicles', ...admin, wrap((q, s) => controller.saveVehicle(q, s)));
  router.get('/admin/vehicles/:id', ...admin, wrap((q, s) => controller.getVehicleForm(q, s)));
  router.put('/admin/vehicles/:id', ...admin, wrap((q, s) => controller.saveVehicle(q, s)));
  router.delete('/admin/vehicles/:id', ...admin, wrap((q, s) => controller.deleteVehicle(q, s)));
  router.post('/admin/vehicles/:id/publish', ...admin, wrap((q, s) => controller.publishListing(q, s)));
  router.post('/admin/vehicles/:id/hide', ...admin, wrap((q, s) => controller.hideListing(q, s)));
  router.get('/admin/vehicles/:id/preview', ...admin, wrap((q, s) => controller.previewListing(q, s)));
  router.get('/admin/vehicles/:id/bids', ...admin, wrap((q, s) => controller.getBidRecords(q, s)));
  router.post('/admin/vehicles/:id/bids/open', ...admin, wrap((q, s) => controller.openBids(q, s)));
  router.get('/admin/audit', ...admin, wrap((q, s) => controller.getAuditLog(q, s)));   // FR20.4 bidders are denied
  router.post('/admin/reset-demo', ...admin, wrap((q, s) => controller.resetDemoData(q, s)));
  return { router };
}
module.exports = createAdminDashboard;
