"use strict";

var base = module.superModule;

/**
 * Searches for stores and creates a plain object of the stores returned by the search
 * @param {string} radius - selected radius
 * @param {string} postalCode - postal code for search
 * @param {string} lat - latitude for search by latitude
 * @param {string} long - longitude for search by longitude
 * @param {Object} geolocation - geloaction object with latitude and longitude
 * @param {boolean} showMap - boolean to show map
 * @param {dw.web.URL} url - a relative url
 * @returns {Object} a plain object containing the results of the search
 */
base.getStores = function (radius, postalCode, lat, long, geolocation, showMap, url, storeID) {
    var StoresModel = require("*/cartridge/models/stores");
    var StoreMgr = require("dw/catalog/StoreMgr");
    var Site = require("dw/system/Site");
    var URLUtils = require("dw/web/URLUtils");
    var LinkedHashMap = require('dw/util/LinkedHashMap');

    var countryCode = "JP";
    var distanceUnit = countryCode === "US" ? "mi" : "km";
    var resolvedRadius = Site.getCurrent().getCustomPreferenceValue("storeLocatorRadius")  ? Site.getCurrent().getCustomPreferenceValue("storeLocatorRadius") : 10;
    var standAloneRadius = Site.getCurrent().getCustomPreferenceValue("storeStandAloneMapDistance")  ? Site.getCurrent().getCustomPreferenceValue("storeStandAloneMapDistance") : 10;

    var searchKey = {};
    var storeMgrResult = null;
    var stores;
    var location = {};
    var actionUrl = url || URLUtils.url("Stores-FindStores", "showMap", true).toString();
    var apiKey = Site.getCurrent().getCustomPreferenceValue("mapAPI");

    var distanceFromSearch = [];
    if (storeID) {
        var store = StoreMgr.getStore(storeID);
        if (!store) {
            return null;
        }
        searchKey = {
            lat: !empty(store.latitude) ? store.latitude : geolocation.latitude,
            long: !empty(store.longitude) ? store.longitude : geolocation.longitude
        };
        var resdistance = calculateDistance(geolocation.latitude,geolocation.longitude,store.latitude,store.longitude);
        distanceFromSearch[0] = resdistance;

        storeMgrResult = new LinkedHashMap();
        storeMgrResult.put(store, 0);
        stores = new StoresModel(storeMgrResult.keySet(), searchKey, standAloneRadius, actionUrl, apiKey, distanceFromSearch);
    } else {
        // find by coordinates (detect location)
        location.lat = lat && long ? parseFloat(lat) : geolocation.latitude;
        location.long = long && lat ? parseFloat(long) : geolocation.longitude;
        storeMgrResult = StoreMgr.searchStoresByCoordinates(location.lat, location.long, distanceUnit, resolvedRadius);
        searchKey = { lat: location.lat, long: location.long };
        distanceFromSearch = storeMgrResult.values();
        stores = new StoresModel(storeMgrResult.keySet(), searchKey, resolvedRadius, actionUrl, apiKey, distanceFromSearch);
    }

    return stores;
};

function calculateDistance(lat1, lon1, lat2, lon2) {
    var Radius = 6371; // Radius of Earth in km (use 3958.8 for miles)
    var toRadians = (degrees) => (degrees * Math.PI) / 180;

    var dLat = toRadians(lat2 - lat1);
    var dLon = toRadians(lon2 - lon1);

    var diff =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRadians(lat1)) *
        Math.cos(toRadians(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);

        var distanceDiff = 2 * Math.atan2(Math.sqrt(diff), Math.sqrt(1 - diff));

     var distance = Radius * distanceDiff;
    return distance.toFixed(2);
}

module.exports = base;
