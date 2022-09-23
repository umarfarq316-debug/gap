"use strict";

var base = module.superModule;

var StoreModel = require("*/cartridge/models/store");
var Site = require("dw/system/Site");
var storeHelpers = require("*/cartridge/scripts/helpers/storeHelpers");

/**
 * Creates an array of objects containing store information
 * @param {dw.util.Set} storesObject - a set of <dw.catalog.Store> objects
 * @returns {Array} an array of objects that contains store information
 */
function createStoresObject(storesObject, distanceFromSearch) {

    return Object.keys(storesObject).map(function (key) {
        var store = storesObject[key];
        var distance = distanceFromSearch[key];
        var storeModel = new StoreModel(store, distance);
        return storeModel;
    });
}

module.exports = function stores(storesResultsObject, searchKey, searchRadius, actionUrl, apiKey, distanceFromSearch) {
    base.call(this, storesResultsObject, searchKey, searchRadius, actionUrl, apiKey);
    this.stores = createStoresObject(storesResultsObject, distanceFromSearch);
    this.radius = Site.getCurrent().getCustomPreferenceValue("storeLocatorRadius")  ? Site.getCurrent().getCustomPreferenceValue("storeLocatorRadius") : 10;
    this.storesResultsHtml = this.stores ? storeHelpers.createStoresResultsHtml(this.stores) : null;
};
