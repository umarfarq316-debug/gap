"use strict";

/**
 * @namespace PageDesigner
 */

var server = require("server");

var cache = require("*/cartridge/scripts/middleware/cache");
server.extend(module.superModule);
/**
 * PageDesigner-CommerceAssets_ProductTile : Used to return data for rendering a Page Designer component of type 'commerce_assets.productTile'
 * @name Base/PageDesigner-CommerceAssets_ProductTile
 * @function
 * @memberof PageDesigner
 * @param {middleware} - cache.applyPromotionSensitiveCache
 * @param {querystringparameter} - data - the serialized data for the productTile component
 * @param {querystringparameter} - productID - product ID of a product for the productTile component
 * @param {querystringparameter} - pview - page view attribute to get the attributes for the productTile component from the product factory
 * @param {category} - non-sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.replace("CommerceAssets_ProductTile", cache.applyPromotionSensitiveCache, function (req, res, next) {
    var URLUtils = require("dw/web/URLUtils");
    var Logger = require("dw/system/Logger");
    var ProductFactory = require("*/cartridge/scripts/factories/product");
    var context = {};
    try {
        if (req.querystring.data) {
            context = require("*/cartridge/scripts/helpers/json").parse(req.querystring.data);
        } else if (req.querystring.pview && req.querystring.productID) {
            context.pview = req.querystring.pview;
            context.productID = req.querystring.productID;
        }

        context.product = ProductFactory.get({ pview: context.pview, pid: context.productID });
        context.urls = {
            product: URLUtils.url("Product-Show", "pid", context.product.id).relative().toString()
        };
    } catch (e) {
        Logger.error(e.toString());
    }

    res.render("experience/components/commerce_assets/product/productTile.isml", context);

    next();
});

server.get("ThreadMatrix", function (req, res, next) {
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var Site = require("dw/system/Site");
    var metrixUrlPref = Site.current.getCustomPreferenceValue("onlineMertixPrefix");
    var orgJson = preferences.getBrandValueFromJson("fullStoryScriptSettings");
    var sessionID = session.sessionID;
    var context = {};

    context.action = "Home-Show";
    context.metrixUrlPref = metrixUrlPref;
    context.orgID = orgJson.org_id;
    context.sessionID = sessionID;

    res.render("threadMatrix", context);
    next();
});


module.exports = server.exports();
