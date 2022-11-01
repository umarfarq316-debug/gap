"use strict";

var base = module.superModule;

var StoreModel = require("*/cartridge/models/store");
var Site = require("dw/system/Site");
var storeHelpers = require("*/cartridge/scripts/helpers/storeHelpers");
var brandHelper = require("*/cartridge/scripts/helpers/brand");

/**
 * Creates an array of objects containing store information
 * @param {dw.util.Set} storesObject - a set of <dw.catalog.Store> objects
 * @returns {Array} an array of objects that contains store information
 */
function createStoresObject(storesObject, distanceFromSearch) {
    var results = [];
    Object.keys(storesObject).map(function (key) {
        if (!empty(storesObject[key].custom.brand) && brandHelper.getActiveBrandId() == storesObject[key].custom.brand.toLowerCase()) {
            var store = storesObject[key];
            var distance = distanceFromSearch[key];
            var storeModel = new StoreModel(store, distance);
            results.push(storeModel) ;
            return storeModel;
        }
    });
    return results;
}

/**
 * Creates an array of objects containing the coordinates of the store's returned by the search
 * @param {dw.util.Set} storesObject - a set of <dw.catalog.Store> objects
 * @returns {Array} an array of coordinates objects with store info
 */
function createGeoLocationObject(storesObject) {
    var renderTemplateHelper = require("*/cartridge/scripts/renderTemplateHelper");
    var context;
    var results=[];
    var template = "storeLocator/storeMarkerContent";
    Object.keys(storesObject).map(function (key) {
        if (!empty(storesObject[key].custom.brand) && brandHelper.getActiveBrandId() == storesObject[key].custom.brand.toLowerCase()) {
            var store = storesObject[key];
            var storeModel = new StoreModel(store);
            context = { store: storeModel };
            var geoLocationObject ={
                name: store.name,
                latitude: store.latitude,
                longitude: store.longitude,
                infoWindowHtml: renderTemplateHelper.getRenderedHtml(context, template),
            };
            results.push(geoLocationObject);
            return geoLocationObject;
        }
    });
    return results;
}

module.exports = function stores(storesResultsObject, searchKey, searchRadius, actionUrl, apiKey, distanceFromSearch) {
    base.call(this, storesResultsObject, searchKey, searchRadius, actionUrl, apiKey);
    this.stores = createStoresObject(storesResultsObject, distanceFromSearch);
    this.radius = Site.getCurrent().getCustomPreferenceValue("storeLocatorRadius")  ? Site.getCurrent().getCustomPreferenceValue("storeLocatorRadius") : 10;
    this.storesResultsHtml = this.stores ? storeHelpers.createStoresResultsHtml(this.stores) : null;
    this.locations = JSON.stringify(createGeoLocationObject(storesResultsObject));
};
