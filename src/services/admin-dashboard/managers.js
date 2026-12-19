// Dashboard manager (FR4 forwarding, FR7 login, FR9, FR12, FR13 forwarding, FR20 view, FR23, FR24) - implements IAdminDashboard.
// It owns no business data: it calls the other services only through their interfaces.
const { implement } = require('../../core/interface');
const { AppError } = require('../../core/http');
const { IAdminDashboard } = require('./interfaces');

// The form's date fields have no seconds, so a stored time sent back untouched arrives cut to the minute.
const sameTime = (sent, stored) => { const t = +new Date(sent), s = +stored; return t === s || t === s - (s % 60000); };

class DashboardManager {
  constructor({ access, inventory, schedule, auction, bidAdmin, audit, details, demoData }) {
    this.access = access;         // IAccessControl (User Access)
    this.inventory = inventory;   // IVehicleInventory (Vehicle Catalog)
    this.schedule = schedule;     // IAuctionSchedule (Auction Lifecycle)
    this.auction = auction;       // IAuction (Auction Lifecycle)
    this.bidAdmin = bidAdmin;     // IBidAdmin (Bid Registry)
    this.audit = audit;           // IAuditLog (Auction Outcome)
    this.details = details;       // IVehicleDetails (Vehicle Catalog) for the preview
    this.demoData = demoData;     // IDemoData
    implement(this, IAdminDashboard);
  }
  login(username, password) { return this.access.adminLogin(username, password); }   // FR7.1
  async listVehicles() {   // FR23.1
    const out = [];
    for (const v of await this.inventory.listAll()) {
      const info = await this.auction.getAuctionInfo(v.getId());
      const auctionStatus = await this.auction.getStatus(v.getId());
      out.push({ ...v.toJSON(), auctionStatus, listing: v.isPublished() ? auctionStatus : 'draft',
        startTime: info && info.getStartTime(), endTime: info && info.getEndTime(), minimumBid: info && info.getMinimumBid() });
    }
    return out;
  }
  async guardBeforeOpen(vehicleId, action) {   // FR23.3, FR23.4 only before the auction opens
    const status = await this.auction.getStatus(vehicleId);
    if (status === 'open' || status === 'ended') throw new AppError(400, `لا يمكن ${action} بعد بدء المزاد`, 'AUCTION_STARTED');
  }
  async publishListing(vehicleId, admin) {
    await this.guardBeforeOpen(vehicleId, 'النشر');
    if (!(await this.auction.getAuctionInfo(vehicleId))) throw new AppError(400, 'حدد موعد المزاد وأقل مزايدة قبل النشر', 'MISSING_FIELD');
    const v = await this.inventory.setPublished(vehicleId, true);
    await this.audit.record(vehicleId, null, 'listing_published', 'تم نشر الإعلان', admin);
    return v;
  }
  async hideListing(vehicleId, admin) {
    await this.guardBeforeOpen(vehicleId, 'الإخفاء');
    const v = await this.inventory.setPublished(vehicleId, false);
    await this.audit.record(vehicleId, null, 'listing_hidden', 'تم إخفاء الإعلان', admin);
    return v;
  }
  async previewListing(vehicleId) {   // FR23.5 as users will see it
    const v = await this.details.getDetails(vehicleId, { includeHidden: true });
    return { vehicle: v.toJSON(), minimumBid: await this.details.getMinimumBid(vehicleId), closingTime: await this.details.getClosingTime(vehicleId) };
  }
  async getVehicleForm(vehicleId) {
    const v = await this.inventory.getVehicle(vehicleId);
    const info = await this.auction.getAuctionInfo(vehicleId);
    return { vehicle: v.toJSON(), auction: info && { id: info.getId(), startTime: info.getStartTime(), endTime: info.getEndTime(),
      minimumBid: info.getMinimumBid(), status: await this.auction.getStatus(vehicleId) } };
  }
  async saveVehicle(vehicleId, form, admin) {   // FR4.1-4.3 + FR13.1-13.5 + FR9 (tender key)
    let v;
    if (vehicleId) {
      await this.inventory.getVehicle(vehicleId);
      if (!form.name) throw new AppError(400, 'اسم السيارة مطلوب', 'MISSING_FIELD');
      // the schedule is checked and saved first: if it is rejected, nothing of the form is saved
      const info = await this.auction.getAuctionInfo(vehicleId);
      if (info) {
        const status = await this.auction.getStatus(vehicleId);
        const changed = !sameTime(form.startTime, info.getStartTime()) || !sameTime(form.endTime, info.getEndTime()) || Number(form.minimumBid) !== info.getMinimumBid();
        if (changed) {
          if (status !== 'scheduled') throw new AppError(400, 'لا يمكن تغيير موعد المزاد بعد بدايته', 'AUCTION_STARTED');
          await this.schedule.editSchedule(info.getId(), form.startTime, form.endTime, form.minimumBid);
        }
      } else {
        const a = await this.schedule.scheduleAuction(vehicleId, form.startTime, form.endTime, form.minimumBid);
        await this.bidAdmin.setUpTender(a.getId());
      }
      v = await this.inventory.editVehicle(vehicleId, form);
      await this.audit.record(v.getId(), null, 'vehicle_edited', 'تم تعديل بيانات السيارة', admin);
    } else {
      v = await this.inventory.addVehicle(form);
      try {
        const a = await this.schedule.scheduleAuction(v.getId(), form.startTime, form.endTime, form.minimumBid);
        await this.bidAdmin.setUpTender(a.getId());
      } catch (e) { await this.inventory.deleteVehicle(v.getId()); throw e; }
      await this.audit.record(v.getId(), null, 'vehicle_added', 'تمت إضافة سيارة جديدة (مسودة)', admin);
    }
    return v;
  }
  async deleteVehicle(vehicleId, admin) {
    await this.inventory.deleteVehicle(vehicleId);
    await this.audit.record(vehicleId, null, 'vehicle_deleted', 'تم حذف السيارة', admin);
    return true;
  }
  getAuditLog(vehicleId) { return this.audit.getAuditLog(vehicleId); }   // FR20.3
  getBidRecords(vehicleId) { return this.bidAdmin.getRecords(vehicleId); }   // FR12
  openBids(vehicleId, admin) { return this.bidAdmin.openBids(vehicleId, admin); }   // FR10.4-10.6
  resetDemoData() { return this.demoData.reset(); }   // FR24.4
}

module.exports = { DashboardManager };
