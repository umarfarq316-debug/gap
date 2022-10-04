"use strict";

var server = require("server");
var consentTracking = require("*/cartridge/scripts/middleware/consentTracking");
var URLUtils = require("dw/web/URLUtils");
var Resource = require("dw/web/Resource");

server.extend(module.superModule);

/**
 * Wishlist-AddToWislistIcon
 * @name Base/Wishlist-AddToWislistIcon
 * @function
 * @memberof Wishlist
 * @param {middleware} - consentTracking.consent
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.get("AddToWislistIcon", consentTracking.consent, function (req, res, next) {
    var productListHelper = require("*/cartridge/scripts/productList/productListHelpers");
    var ProductMgr = require("dw/catalog/ProductMgr");

    // get the list of wishlist items for the current customer
    var list = productListHelper.getCurrentOrNewList(req.currentCustomer.raw, { type: 10 });
    var pid = req.querystring.pid ? req.querystring.pid : req.form.pid;
    var config = {
        qty: 1,
        req: req,
        type: 10
    };

    var isItemExists = productListHelper.itemExists(list, pid, config) ? true : false;
    var product = ProductMgr.getProduct(pid);
    var isVariant = "variationModel" in product ? !!product.variationModel.selectedVariant : true;
    var isPDP = req.querystring.isPDP ? req.querystring.isPDP : req.form.isPDP;

    res.render("wishlist/components/addToWishListButton", {
        isItemExists : isItemExists,
        isCustomerLoggedIn:req.currentCustomer && req.currentCustomer.raw.authenticated,
        pid : pid,
        isVariant : isVariant,
        isPDP : isPDP === "false" ? false : true
    });
    next();
});

server.append("Show", function (req, res, next) {
    var viewData = res.getViewData();
    viewData.breadcrumbs = [];

    if (req.currentCustomer.profile) {
        viewData.breadcrumbs.push({
            htmlValue: Resource.msg("dashboard.header.title", "account", null),
            url: URLUtils.url("Account-Show").toString()
        });
    }

    viewData.breadcrumbs.push({
        htmlValue: Resource.msg("dashboard.favourites.title", "account", null),
        url: URLUtils.home().toString()
    });

    res.setViewData(viewData);
    next();
});

module.exports = server.exports();
