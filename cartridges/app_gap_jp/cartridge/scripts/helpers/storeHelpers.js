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


function toArray(dwCollection) {
    if (!dwCollection) return [];
    try {
        if (typeof dwCollection.toArray === "function") return dwCollection.toArray();
        if (typeof dwCollection.iterator === "function") {
            var it = dwCollection.iterator();
            var arr = [];
            while (it.hasNext && it.hasNext()) arr.push(it.next());
            return arr;
        }
    } catch (e) { /* ignore */ }
    return [];
}

function distanceKm(lat1, lon1, lat2, lon2) {
    var R = 6371;
    function toRad(d){ return (d * Math.PI) / 180; }
    var dLat = toRad(lat2 - lat1);
    var dLon = toRad(lon2 - lon1);
    var a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
    return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}

function lower(v){ return (v && String(v).toLowerCase()) || ""; }

/**
 * @param {Object} options
 * @param {String=} options.brand        // 'gap' | 'br' (optional)
 * @param {Number=} options.lat          // fallback Tokyo if not provided
 * @param {Number=} options.long         // fallback Tokyo if not provided
 * @param {Number=} options.radius       // km (default 10)
 * @param {Number=} options.limit        // default 3
 * @returns {Array<{id:string,name:string,city:string,distanceKm:number|null}>}
 */
function findNearestBopisStores(options) {
    var StoreMgr = require("dw/catalog/StoreMgr");

    var brandCode = options && options.brand ? String(options.brand).toLowerCase() : "";
    var lat = (options && typeof options.lat === "number") ? options.lat : 35.6762;
    var lon = (options && typeof options.long === "number") ? options.long : 139.6503;
    var radius = (options && typeof options.radius === "number") ? options.radius : 10;
    var limit = (options && typeof options.limit === "number") ? options.limit : 3;

    var distanceUnit = "km";
    var searchResult = null;
    try {
        searchResult = StoreMgr.searchStoresByCoordinates(lat, lon, distanceUnit, radius);
    } catch (e) {
        searchResult = null;
    }

    var stores = (searchResult && typeof searchResult.keySet === "function")
        ? toArray(searchResult.keySet())
        : [];

    var filtered = stores.filter(function (s) {
        if (!s || !s.custom) return false;
        // Only BOPIS-enabled stores
        if (s.custom && empty(s.custom.isBopisEnabled) && s.custom.isBopisEnabled !== true) return false;

        // Optional brand filter — uncomment if you store brand on store.custom.brand
        if (brandCode) {
            var sb = s.custom.brand ? lower(s.custom.brand) : "";
            if (sb && sb !== brandCode) return false;
        }
        return true;
    });

    var minimal = filtered.map(function (s) {
        var hasGeo = typeof s.latitude === "number" && typeof s.longitude === "number";
        return {
            id: s.ID,
            name: s.name,
            city: s.city,
            distanceKm: hasGeo ? distanceKm(lat, lon, s.latitude, s.longitude) : null,
            address1: s.address1,
            address2: s.address2,
            storeHours: s.storeHours,
            storeBrand: s.custom.brand
        };
    });

    minimal.sort(function (a, b) {
        if (a.distanceKm == null && b.distanceKm == null) return a.name.localeCompare(b.name);
        if (a.distanceKm == null) return 1;
        if (b.distanceKm == null) return -1;
        if (a.distanceKm === b.distanceKm) return a.name.localeCompare(b.name);
        return a.distanceKm - b.distanceKm;
    });

    return limit > 0 ? minimal.slice(0, limit) : minimal;
}

/**
 * @param {Object} options
 * @param {String=} options.brand        // 'gap' | 'br' (optional)
 * @returns {Array<{id:string,name:string,city:string,distanceKm:number|null}>}
 */
function getAllBopisEnabledStores(options) {
    var SystemObjectMgr = require("dw/object/SystemObjectMgr");
    var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
    var stores = [];
    var brandCode = options && options.brand ? String(options.brand).toLowerCase() : "";
    var lat = (options && typeof options.lat === "number") ? options.lat : null;
    var lon = (options && typeof options.long === "number") ? options.long : null;
    try {
        var query;
        var storeList;

        if (brandCode) {
            // BOPIS-enabled + brand filter
            query = "custom.isBopisEnabled = {0} AND custom.brand ILIKE {1}";
            storeList = SystemObjectMgr.querySystemObjects("Store", query, null, true, brandCode);
        } else {
            // Only BOPIS-enabled
            query = "custom.isBopisEnabled = {0}";
            storeList = SystemObjectMgr.querySystemObjects("Store", query, null, true);
        }

        while (storeList.hasNext()) {
            var s = storeList.next();

            if (!s || !s.custom || !s.custom.isBopisEnabled) {
                continue;
            }

            if (brandCode) {
                var storeBrand = s.custom.brand ? lower(s.custom.brand): "";
                if (storeBrand != brandCode) {
                    continue;
                }
            }
            var hasGeo = typeof s.latitude === "number" && typeof s.longitude === "number";
            var distance = (lat !== null && lon !== null && hasGeo) ? distanceKm(lat, lon, s.latitude, s.longitude) : null;

            stores.push({
                id: s.ID,
                name: s.name,
                city: s.city,
                distanceKm: distance,
                address1: s.address1,
                address2: s.address2,
                storeHours: s.storeHours,
                storeBrand: s.custom.brand,
                storeRegion: s.custom.region
            });
        }
        storeList.close();
        if (Array.isArray(stores) && stores.length > 0) {
            if (lat !== null && lon !== null) {
                stores.sort(function (a, b) {
                    if (a.distanceKm == null && b.distanceKm == null) return a.name.localeCompare(b.name);
                    if (a.distanceKm == null) return 1;
                    if (b.distanceKm == null) return -1;
                    if (a.distanceKm === b.distanceKm) return a.name.localeCompare(b.name);
                    return a.distanceKm - b.distanceKm;
                });
            } else {
                var regionOrder = preferenceHelper.getValue("bopisRegionOrderObj") || {};
                if (typeof regionOrder === "string") {
                    regionOrder = JSON.parse(regionOrder);
                }
                stores.sort(function (a, b) {
                    const regionA = regionOrder[a.storeRegion] || 999;
                    const regionB = regionOrder[b.storeRegion] || 999;

                    // Sort by region order
                    if (regionA !== regionB) {
                        return regionA - regionB;
                    }

                    // If same region, sort by store ID
                    return Number(a.id) - Number(b.id);
                });
            }
        }
    } catch (e) {
        stores = [];
    }
    return stores;
}

/** Build a standard SFCC address object (values only) from a BM store */
function buildFromStore(storeId) {
    if (!storeId) return null;

    var StoreMgr = require("dw/catalog/StoreMgr");
    var s = StoreMgr.getStore(String(storeId));
    
    if (!s) return null;

    return {
        firstName:  s.name || 'Store',
        lastName:   '',
        address1:   s.address1 || '',
        address2:   s.address2 || '',
        city:       s.city || '',
        stateCode:  s.stateCode || '',
        postalCode: s.postalCode || '',
        countryCode: s.countryCode || 'JP',
        phone:      s.phone || ''
    };
}

module.exports = {
    findNearestBopisStores: findNearestBopisStores,
    getAllBopisEnabledStores: getAllBopisEnabledStores,
    buildFromStore: buildFromStore,
    calculateDistance: calculateDistance,
    base: base
};
