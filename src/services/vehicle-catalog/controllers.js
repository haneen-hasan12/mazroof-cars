// «controller» classes of the Vehicle Catalog service
const { implement } = require('../../core/interface');
const { ISearchController, IDetailsController, IInventoryController } = require('./interfaces');
const { filtersFrom } = require('./filters');

class SearchController {
  constructor(search) { this.searchService = search; implement(this, ISearchController); }   // - search: ISearch
  async cards(vehicles) {
    return Promise.all(vehicles.map(async (v) => ({ ...v.toJSON(), status: await this.searchService.getStatus(v.getId()),
      timeLeftMs: await this.searchService.getTimeLeft(v.getId()) })));
  }
  async listVehicles(req, res) { res.json({ vehicles: await this.cards(await this.searchService.listVehicles()) }); }                    // GET
  async search(req, res) { res.json({ vehicles: await this.cards(await this.searchService.search(req.query.name, filtersFrom(req.query))) }); }   // GET
  async getTimeLeft(req, res) { res.json({ timeLeftMs: await this.searchService.getTimeLeft(Number(req.params.id)) }); }                 // GET
  async getStatus(req, res) { res.json({ status: await this.searchService.getStatus(Number(req.params.id)) }); }                        // GET
}

class DetailsController {
  constructor(details) { this.details = details; implement(this, IDetailsController); }   // - details: IVehicleDetails
  async getDetails(req, res, opts) {
    const id = Number(req.params.id);
    const v = await this.details.getDetails(id, opts);
    res.json({ vehicle: v.toJSON(), minimumBid: await this.details.getMinimumBid(id), closingTime: await this.details.getClosingTime(id) });
  }
  async getMinimumBid(req, res) { res.json({ minimumBid: await this.details.getMinimumBid(Number(req.params.id)) }); }
  async getClosingTime(req, res) { res.json({ closingTime: await this.details.getClosingTime(Number(req.params.id)) }); }
}

// Used in-process by the Admin Dashboard service through port pInventory
class InventoryController {
  constructor(inventory) { this.inventory = inventory; implement(this, IInventoryController); }   // - inventory: IVehicleInventory
  addVehicle(f) { return this.inventory.addVehicle(f.name, f.model, f.year, f.mileage, f.damageType, f.running, f.photos, f.description); }
  editVehicle(id, f) { return this.inventory.editVehicle(id, f.name, f.model, f.year, f.mileage, f.damageType, f.running, f.photos, f.description); }
  deleteVehicle(id) { return this.inventory.deleteVehicle(id); }
  getVehicle(id) { return this.inventory.getVehicle(id); }
  listAll() { return this.inventory.listAll(); }
  setPublished(id, p) { return this.inventory.setPublished(id, p); }
}

module.exports = { SearchController, DetailsController, InventoryController };
