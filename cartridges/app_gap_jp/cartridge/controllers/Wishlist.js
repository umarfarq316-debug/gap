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
    var isWishListEnabled = require("*/cartridge/scripts/helpers/preference").isWishlistEnabled();

    if (!isWishListEnabled || (req.currentCustomer && !req.currentCustomer.raw.authenticated)) {
        res.render("wishlist/components/addToWishListButton", {
            isCustomerLoggedIn:false,
            isWishListEnabled: isWishListEnabled
        });

        return next();
    }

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
    var isPDP = req.querystring.isPDP ? req.querystring.isPDP : req.form.isPDP;
    var isVariant = false;
    var product;

    if (isPDP === "true") {
        product = ProductMgr.getProduct(pid);
        isVariant = "variationModel" in product ? !!product.variationModel.selectedVariant : true;
    }

    var httpParams = req.httpParameterMap;
    var isQuickView = httpParams.isQuickView && httpParams.isQuickView.stringValue === "true";

    res.render("wishlist/components/addToWishListButton", {
        isItemExists : isItemExists,
        isCustomerLoggedIn:true,
        pid : pid,
        isVariant : isVariant,
        isPDP : isPDP === "false" ? false : true,
        isQuickView: isQuickView,
        isWishListEnabled: isWishListEnabled
    });

    next();
});

server.append("Show", function (req, res, next) {
    var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
    seoHelper.getSeoPageTitle(req.pageMetaData, "wishlist.show");

    var Site = require("dw/system/Site");
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var metrixUrlPref = Site.current.getCustomPreferenceValue("onlineMertixPrefix");
    var orgJson = preferences.getBrandValueFromJson("fullStoryScriptSettings");
    var sessionID = session.sessionID;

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
    viewData.orgID = orgJson.org_id;
    viewData.sessionID = sessionID;
    viewData.metrixUrlPref = metrixUrlPref;

    res.setViewData(viewData);
    next();
});

server.append("AddProduct", function (req, res, next) {
    var customer = req.currentCustomer.raw; 
    session.custom.addToWhishList = false;
    var cgid = req.querystring.cgid || "";
    if (customer.profile == null) {
        session.custom.addToWhishList = true;
        session.custom.cgid = cgid;
        res.json({
            success: true,
            redirectUrl: URLUtils.url("Login-Show").toString()
        });
        return next();
    } else {
        res.json({
            success: true,
            message: Resource.msg("wishlist.addto.success", "wishlist", null)
        });
    }
    next();
});

module.exports = server.exports();
