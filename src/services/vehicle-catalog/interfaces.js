// Vehicle Catalog service (S1, Member 1) - interfaces of the Level 3 class diagram
const { defineInterface } = require('../../core/interface');

const ISearchController = defineInterface('ISearchController', ['listVehicles', 'search', 'getTimeLeft', 'getStatus']);
const IDetailsController = defineInterface('IDetailsController', ['getDetails', 'getMinimumBid', 'getClosingTime']);
const IInventoryController = defineInterface('IInventoryController', ['addVehicle', 'editVehicle', 'deleteVehicle', 'getVehicle']);

const ISearch = defineInterface('ISearch', ['listVehicles', 'search', 'getTimeLeft', 'getStatus']);
const IVehicleDetails = defineInterface('IVehicleDetails', ['getDetails', 'getMinimumBid', 'getClosingTime']);
const IVehicleInventory = defineInterface('IVehicleInventory', ['addVehicle', 'editVehicle', 'deleteVehicle', 'getVehicle', 'listAll', 'setPublished']);

const IVehicleFilter = defineInterface('IVehicleFilter', ['matches']);   // OCP
const IVehicleDB = defineInterface('IVehicleDB', ['findAll', 'findById', 'save', 'update', 'delete']);

module.exports = { ISearchController, IDetailsController, IInventoryController, ISearch, IVehicleDetails, IVehicleInventory, IVehicleFilter, IVehicleDB };
