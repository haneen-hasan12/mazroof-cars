// Vehicle Catalog service (S1) - wiring + routes. Ports: pCatalog (ISearch + IVehicleDetails), pInventory.
const express = require('express');
const { wrap } = require('../../core/http');
const VehicleDB = require('./db');
const { SearchManager, DetailsManager, InventoryManager } = require('./managers');
const { SearchController, DetailsController, InventoryController } = require('./controllers');

function createVehicleCatalog(pool, { auction, bidQuery }) {
  const vehicleDB = new VehicleDB(pool);
  const searchController = new SearchController(new SearchManager({ vehicleDB, auction }));
  const detailsController = new DetailsController(new DetailsManager({ vehicleDB, auction }));
  const inventoryController = new InventoryController(new InventoryManager({ vehicleDB, bids: bidQuery }));

  const router = express.Router();
  router.get('/vehicles', wrap((q, s) => searchController.listVehicles(q, s)));
  router.get('/vehicles/search', wrap((q, s) => searchController.search(q, s)));
  router.get('/vehicles/:id/time-left', wrap((q, s) => searchController.getTimeLeft(q, s)));
  router.get('/vehicles/:id/status', wrap((q, s) => searchController.getStatus(q, s)));
  router.get('/vehicles/:id/minimum-bid', wrap((q, s) => detailsController.getMinimumBid(q, s)));
  router.get('/vehicles/:id/closing-time', wrap((q, s) => detailsController.getClosingTime(q, s)));
  router.get('/vehicles/:id', wrap((q, s) => detailsController.getDetails(q, s)));
  return { router, inventoryController, detailsController, searchController };
}
module.exports = createVehicleCatalog;
