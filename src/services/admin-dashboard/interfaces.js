// Admin Dashboard service (S6, Member 6) - interfaces (names from Level 1 / section 6.1.1)
const { defineInterface } = require('../../core/interface');

const IAdminDashboardController = defineInterface('IAdminDashboardController',
  ['login', 'listVehicles', 'publishListing', 'hideListing', 'previewListing', 'resetDemoData']);
const IAdminDashboard = defineInterface('IAdminDashboard',
  ['login', 'listVehicles', 'publishListing', 'hideListing', 'previewListing', 'resetDemoData',
    'saveVehicle', 'deleteVehicle', 'getVehicleForm', 'getAuditLog', 'getBidRecords', 'openBids']);
const IDemoData = defineInterface('IDemoData', ['reset']);

module.exports = { IAdminDashboardController, IAdminDashboard, IDemoData };
