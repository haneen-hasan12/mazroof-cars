// Manager classes of the Vehicle Catalog service
const { implement } = require('../../core/interface');
const { AppError } = require('../../core/http');
const { ISearch, IVehicleDetails, IVehicleInventory } = require('./interfaces');
const { Vehicle } = require('./models');

// Search manager: FR1.1-1.11 (implements ISearch)
class SearchManager {
  constructor({ vehicleDB, auction }) { this.vehicleDB = vehicleDB; this.auction = auction; implement(this, ISearch); }   // IVehicleDB, IAuction
  async listVehicles() { return (await this.vehicleDB.findAll()).filter((v) => v.isPublished()); }   // FR1.1, FR1.4
  async search(name, filters) {   // FR1.5-1.10
    const words = String(name || '').trim().toLowerCase();
    const results = [];
    for (const v of await this.listVehicles()) {
      if (words && !`${v.getName()} ${v.getModel()}`.toLowerCase().includes(words)) continue;
      const status = await this.auction.getStatus(v.getId());
      if (filters.every((f) => f.matches(v, status))) results.push(v);
    }
    return results;
  }
  getTimeLeft(vehicleId) { return this.auction.getTimeLeft(vehicleId); }   // FR1.2
  getStatus(vehicleId) { return this.auction.getStatus(vehicleId); }       // FR1.3
}

// Details manager: FR1.12-1.17 (implements IVehicleDetails)
class DetailsManager {
  constructor({ vehicleDB, auction }) { this.vehicleDB = vehicleDB; this.auction = auction; implement(this, IVehicleDetails); }
  async getDetails(vehicleId, { includeHidden = false } = {}) {
    const v = await this.vehicleDB.findById(vehicleId);
    if (!v || (!v.isPublished() && !includeHidden)) throw new AppError(404, 'السيارة غير موجودة', 'NOT_FOUND');
    return v;
  }
  getMinimumBid(vehicleId) { return this.auction.getMinimumBid(vehicleId); }   // FR1.16
  getClosingTime(vehicleId) { return this.auction.getEndTime(vehicleId); }    // FR1.17
}

const REQUIRED = (v) => {
  const missing = [];
  if (!v.getName()) missing.push('الاسم');
  if (!v.getModel()) missing.push('الموديل');
  if (!v.getYear()) missing.push('سنة الصنع');
  if (v.getMileage() === null || Number.isNaN(v.getMileage())) missing.push('عدد الكيلومترات');
  if (!v.getDamageType()) missing.push('نوع الضرر');
  if (v.getPhotos().length < 3) missing.push('3 صور على الأقل');
  return missing;
};

// Inventory manager: FR4.1-4.6 (implements IVehicleInventory)
class InventoryManager {
  constructor({ vehicleDB, bids }) { this.vehicleDB = vehicleDB; this.bids = bids; implement(this, IVehicleInventory); }   // IVehicleDB, IBidQuery
  async addVehicle(name, model, year, mileage, damageType, running, photos, description = '') {
    const v = new Vehicle({ name, model, year, mileage, damageType, running, photos, description });
    if (!v.getName()) throw new AppError(400, 'اسم السيارة مطلوب', 'MISSING_FIELD');
    return this.vehicleDB.save(v);   // FR4.3 saved as draft (not published)
  }
  async editVehicle(id, name, model, year, mileage, damageType, running, photos, description = '') {
    const old = await this.getVehicle(id);
    const v = new Vehicle({ id, name, model, year, mileage, damageType, running, photos, description, published: old.isPublished() });
    if (!v.getName()) throw new AppError(400, 'اسم السيارة مطلوب', 'MISSING_FIELD');
    return this.vehicleDB.update(v);
  }
  async deleteVehicle(id) {
    if (await this.bids.hasBids(id)) throw new AppError(400, 'لا يمكن حذف سيارة عليها مزايدات', 'HAS_BIDS');   // FR4.6
    await this.vehicleDB.delete(id); return true;
  }
  async getVehicle(id) {
    const v = await this.vehicleDB.findById(id);
    if (!v) throw new AppError(404, 'السيارة غير موجودة', 'NOT_FOUND');
    return v;
  }
  listAll() { return this.vehicleDB.findAll(); }
  async setPublished(id, published) {
    const v = await this.getVehicle(id);
    if (published) {
      const missing = REQUIRED(v);
      if (missing.length) throw new AppError(400, `لا يمكن النشر، بيانات ناقصة: ${missing.join('، ')}`, 'MISSING_FIELD');   // FR23.2
    }
    v.published = Boolean(published);
    return this.vehicleDB.update(v);
  }
}

module.exports = { SearchManager, DetailsManager, InventoryManager };
