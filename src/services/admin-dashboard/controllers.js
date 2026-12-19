// «controller» of the Admin Dashboard service (port pAdmin). Every route needs an admin session (FR7.2).
const { implement } = require('../../core/interface');
const { IAdminDashboardController } = require('./interfaces');

class AdminDashboardController {
  constructor(dashboard) { this.dashboard = dashboard; implement(this, IAdminDashboardController); }   // - dashboard: IAdminDashboard
  async login(req, res) {   // POST
    const { token, user } = await this.dashboard.login(req.body.username, req.body.password);
    res.json({ token, user: { id: user.getId(), username: user.getUsername(), role: user.getRole() } });
  }
  async listVehicles(req, res) { res.json({ vehicles: await this.dashboard.listVehicles() }); }                                       // GET
  async publishListing(req, res) { res.json({ vehicle: await this.dashboard.publishListing(Number(req.params.id), req.adminName) }); }   // POST
  async hideListing(req, res) { res.json({ vehicle: await this.dashboard.hideListing(Number(req.params.id), req.adminName) }); }         // POST
  async previewListing(req, res) { res.json(await this.dashboard.previewListing(Number(req.params.id))); }                           // GET
  async resetDemoData(req, res) { await this.dashboard.resetDemoData(); res.json({ ok: true }); }                                     // POST
  async getVehicleForm(req, res) { res.json(await this.dashboard.getVehicleForm(Number(req.params.id))); }                           // GET
  async saveVehicle(req, res) {                                                                                                      // POST / PUT
    const v = await this.dashboard.saveVehicle(req.params.id ? Number(req.params.id) : null, req.body, req.adminName);
    res.status(req.params.id ? 200 : 201).json({ vehicle: v.toJSON() });
  }
  async deleteVehicle(req, res) { await this.dashboard.deleteVehicle(Number(req.params.id), req.adminName); res.json({ ok: true }); }     // DELETE
  async getAuditLog(req, res) { res.json({ events: await this.dashboard.getAuditLog(req.query.vehicleId ? Number(req.query.vehicleId) : null) }); }
  async getBidRecords(req, res) { res.json(await this.dashboard.getBidRecords(Number(req.params.id))); }
  async openBids(req, res) { res.json({ bids: await this.dashboard.openBids(Number(req.params.id), req.adminName) }); }
}
module.exports = { AdminDashboardController };
