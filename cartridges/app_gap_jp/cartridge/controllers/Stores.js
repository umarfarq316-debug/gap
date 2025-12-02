"use strict";

var server = require("server");
var cache = require('*/cartridge/scripts/middleware/cache');
var consentTracking = require('*/cartridge/scripts/middleware/consentTracking');
var storeHelpers = require('*/cartridge/scripts/helpers/storeHelpers');

server.extend(module.superModule);

server.append("Find", function (req, res, next) {
    var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
    seoHelper.getSeoPageTitle(req.pageMetaData, "stores.find");

    next();
});

/**
 * Stores-Find : This endpoint is used to load the Find Stores page
 * @name Base/Stores-Find
 * @function
 * @memberof Stores
 * @param {middleware} - server.middleware.https
 * @param {middleware} - cache.applyDefaultCache
 * @param {middleware} - consentTracking
 * @param {querystringparameter} - radius - The radius that the shopper selected to refine the search
 * @param {querystringparameter} - postalCode - The postal code that the shopper used to search
 * @param {querystringparameter} - lat - The latitude of the shopper position
 * @param {querystringparameter} - long - The longitude of the shopper position
 * @param {querystringparameter} - showMap - A flag indicating whether or not map is to be shown
 * @param {querystringparameter} - horizontalView - Boolean value to show map in Horizontal View
 * @param {querystringparameter} - isForm - Boolean value to show (or not) the form to Find Stores
 * @param {category} - non-sensitive
 * @param {serverfunction} - replace
 */
server.replace('Find', server.middleware.https, cache.applyDefaultCache, consentTracking.consent, function (req, res, next) {
    var URLUtils = require('dw/web/URLUtils');
    var radius = req.querystring.radius;
    var postalCode = req.querystring.postalCode;
    var lat = req.querystring.lat;
    var long = req.querystring.long;
    var showMap = req.querystring.showMap || false;
    var horizontalView = req.querystring.horizontalView || false;
    var isForm = req.querystring.isForm || false;

    var storeID = req.querystring.storeID || null;
    var stores = storeHelpers.getStores(radius, postalCode, lat, long, req.geolocation, showMap, null, storeID);
    if (empty(stores)) {
        res.redirect(URLUtils.url("Stores-Find"));
    } else if (storeID) {
        var viewData = {
            stores: stores,
            horizontalView: horizontalView,
            isForm: isForm,
            showMap: showMap,
            showSingleStore: true
        };
    } else {
        var viewData = {
            stores: stores,
            horizontalView: horizontalView,
            isForm: isForm,
            showMap: showMap
        };
     }
    res.render('storeLocator/storeLocator', viewData);
    next();
});

/**
 * Stores-CheckBopisInventoryFrag (GET)
 * Renders an ISML fragment with availability summary for a store/brand.
 * qs: storeId=3616&brand=gap
 */
server.get("CheckBopisInventory", server.middleware.https, function (req, res, next) {
    var Logger = require("dw/system/Logger").getLogger("BOPIS");
    var helper = require("*/cartridge/scripts/helpers/bopisInventoryHelper");

    try {
        var qs = req.querystring || {};
        var storeId = qs.storeId ? String(qs.storeId) : "";
        var brand = qs.brand ? String(qs.brand).toLowerCase() : "";

        if (!storeId) {
            res.setStatusCode(400);
            res.render("error/generalerror", { Message: "Missing storeId" });
            return next();
        }

        var result = helper.checkBasketInventory(storeId, brand);

        res.render("cart/components/bopisInventorySummary", { api: result });
        return next();
    } catch (e) {
        Logger.error("Stores-CheckBopisInventoryFrag failed: {0}\n{1}", e.message, e.stack);
        res.setStatusCode(500);
        res.render("error/generalerror", { Message: "Failed to check inventory." });
        return next();
    }
});

server.get("BopisStores", server.middleware.https, function (req, res, next) {
    var Logger = require("dw/system/Logger").getLogger("BopisStores");
    var storeHelper = require("*/cartridge/scripts/helpers/storeHelpers");

    try {

        var qs = req.querystring || {};
        var brandCode = (qs.brand || "").toLowerCase();
        // Check if valid coordinates were provided
        var options;
        var hasValidCoordinates = (qs.lat != null && !isNaN(qs.lat) && !empty(qs.lat)) && (qs.long != null && !isNaN(qs.long) && !empty(qs.long));
        if (hasValidCoordinates) {
             options = {
                brand: brandCode,
                lat: (qs.lat != null && !isNaN(qs.lat) && !empty(qs.lat)) ? parseFloat(qs.lat) : null,
                long: (qs.long != null && !isNaN(qs.long) && !empty(qs.long)) ? parseFloat(qs.long) : null,
                radius: qs.radius ? parseInt(qs.radius, 10) : 10,  //radius is hard coded for now, it should be coming from custom preference
                limit: qs.limit ? parseInt(qs.limit, 10) : 3
            };

            var stores = storeHelper.findNearestBopisStores(options);
        } else {
             options = {
                brand: qs.brand ? qs.brand : ""
            };

            stores = storeHelper.getAllBopisEnabledStores(options);
        }

        res.render("cart/components/bopisStoresMini", {
            brand: brandCode || "all",
            stores: stores,
            baseLatitude: options.lat,
            baseLongitude: options.long
        });
        return next();
    } catch (e) {
        Logger.error("Stores-BopisStores error: {0}\n{1}", e.message, e.stack);
        res.setStatusCode(500);
        res.render("error/generalerror", { Message: "Failed to load BOPIS stores." });
        return next();
    }
});

server.get('SelectBopisStore', server.middleware.https, function (req, res, next) {
    var BasketMgr = require('dw/order/BasketMgr');
    var URLUtils  = require('dw/web/URLUtils');
    var Transaction = require('dw/system/Transaction');

    var invHelper  = require('*/cartridge/scripts/helpers/bopisInventoryHelper');
    // var invChecker = require('*/cartridge/scripts/helpers/bopisInventory'); // your checker
    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
    var cartHelpers = require('*/cartridge/scripts/cart/cartHelpers'); // brand method selector (default shipment)

    var storeId = req.querystring.storeId || '';
    var brand   = (req.querystring.brand || '').toLowerCase();

    if (!storeId) {
        res.redirect(URLUtils.url('Cart-Show'));
        return next();
    }

    var summary = invHelper.checkBasketInventory(storeId, brand);
    if (!summary || !summary.ok) {
        res.redirect(URLUtils.url('Cart-Show'));
        return next();
    }
    // var cartHelpers = require('*/cartridge/scripts/cart/cartHelpers');
    var basket = BasketMgr.getCurrentBasket();
    if (basket) {
        Transaction.wrap(function () {
            invHelper.setBopisSelection(basket, storeId, brand);
            invHelper.applyBopisAvailabilityToPLIs(basket, summary);
            cartHelpers.syncShipmentsForBopis(basket);
            // invHelper.ensureShippingStoreAddress(basket);
            //just in case, recalculate basket
            basketCalculationHelpers.calculateTotals(basket);
        });
    }
    res.redirect(URLUtils.url('Cart-Show'));
    return next();
});

server.get("GetStoreDistance", server.middleware.https, function (req, res, next) {
    var Logger = require("dw/system/Logger").getLogger("BopisStores");
    var StoreMgr = require('dw/catalog/StoreMgr');
    var storeHelper = require("*/cartridge/scripts/helpers/storeHelpers");
    var qs = req.querystring || {};
    try {
        var customerLat = parseFloat(qs.lat);
        var customerLong = parseFloat(qs.long);
        var storeId=qs.storeId ? String(qs.storeId) : "";
        if (isNaN(customerLat) || isNaN(customerLong)) {
            throw new Error("Invalid customer coordinates");
        }
        var store = StoreMgr.getStore(storeId);
        if (!store) {
            throw new Error("Store not found");
        }
        var storeLat = parseFloat(store.latitude);
        var storeLong = parseFloat(store.longitude);
        if (isNaN(storeLat) || isNaN(storeLong)) {
            throw new Error("Store coordinates missing");
        }
        var distance = storeHelper.calculateDistance(customerLat, customerLong, storeLat, storeLong);
        res.json({ success: true, storeId: storeId, distance: distance });
    } catch (e) {
        Logger.error("Stores-GetStoreDistance failed: {0}\n{1}", e.message, e.stack);
        res.setStatusCode(500);
        res.render("error/generalerror", { Message: "Failed to fetch the distance." });
        return next();
    }
    next();
});

module.exports = server.exports();
