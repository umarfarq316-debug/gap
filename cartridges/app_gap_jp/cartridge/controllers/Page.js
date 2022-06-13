"use strict";

/**
 * @namespace Page
 */

var server = require("server");
var cache = require("*/cartridge/scripts/middleware/cache");

server.extend(module.superModule);

/**
 * Page-SetLocale : This end point is used to change the locale, language and currency of the site, it is not used in the base site, but it is in the base cartridge
 * @name Base/Page-SetLocale
 * @function
 * @memberof Page
 * @param {querystringparameter} - action - the end point that it should load after changing the locale
 * @param {querystringparameter} - code - the locale code to switch to
 * @param {querystringparameter} - currencyCode - the currency code to be assigned to the site
 * @param {querystringparameter} - queryString - the query string of the current request so that it be reloaded in the new locale (eg pdp)
 * @param {category} - non-sensitive
 * @param {returns} - json
 * @param {serverfunction} - get
 */
server.replace("SetLocale", function (req, res, next) {
    var URLUtils = require("dw/web/URLUtils");
    var Currency = require("dw/util/Currency");
    var Site = require("dw/system/Site");
    var BasketMgr = require("dw/order/BasketMgr");
    var Transaction = require("dw/system/Transaction");

    var currentBasket = BasketMgr.getCurrentBasket();

    var QueryString = server.querystring;
    var currency;
    var currentSite = Site.getCurrent();
    var allowedCurrencies = currentSite.allowedCurrencies;
    var queryStringObj = new QueryString(req.querystring.queryString || "");

    if (Object.hasOwnProperty.call(queryStringObj, "lang")) {
        delete queryStringObj.lang;
    }

    if (req.setLocale(req.querystring.code)) {
        currency = Currency.getCurrency(req.querystring.CurrencyCode);
        if (
            allowedCurrencies.indexOf(req.querystring.CurrencyCode) > -1 &&
            req.querystring.CurrencyCode !== req.session.currency.currencyCode
        ) {
            req.session.setCurrency(currency);

            if (currentBasket && currency && currentBasket.currencyCode !== currency.currencyCode) {
                Transaction.wrap(function () {
                    currentBasket.updateCurrency();
                });
            }
        }

        var redirectUrl = URLUtils.url(req.querystring.action).toString();

        // BEGIN: Fix for SEO URLs when Pipeline alias is set for Search-Show controller
        if (req.querystring.action === "Search-Show" && Object.hasOwnProperty.call(queryStringObj, "cgid")) {
            redirectUrl = URLUtils.url(req.querystring.action, "cgid", queryStringObj.cgid).toString();
            delete queryStringObj.cgid;
        }
        // END: Fix for SEO URLs when Pipeline alias is set for Search-Show controller

        var qsConnector = redirectUrl.indexOf("?") >= 0 ? "&" : "?";

        redirectUrl =
            Object.keys(queryStringObj).length === 0
                ? (redirectUrl += queryStringObj.toString())
                : (redirectUrl += qsConnector + queryStringObj.toString());

        res.json({
            success: true,
            redirectUrl: redirectUrl,
        });
    } else {
        res.json({ error: true }); // TODO: error message
    }
    next();
});


/**
 * Page-IncludeHeaderMenu : This is a local include that includes the navigation in the header
 * @name Base/Page-IncludeHeaderMenu
 * @function
 * @memberof Page
 * @param {middleware} - server.middleware.include
 * @param {middleware} - cache.applyDefaultCache
 * @param {category} - non-sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.replace(
    "IncludeHeaderMenu",
    server.middleware.include,
    cache.applyDefaultCache,
    function (req, res, next) {
        var catalogMgr = require("dw/catalog/CatalogMgr");
        var Resource = require("dw/web/Resource");
        var collections = require("*/cartridge/scripts/util/collections");
        var Categories = require("*/cartridge/models/categories");
        var siteCategories = catalogMgr.getSiteCatalog().getRoot().getOnlineSubCategories();
        var siteRootCategory = null;
        var defaultCategory = null; //gap is default category
        var viewData = res.getViewData();
        collections.forEach(siteCategories, function (cat) {
            if (cat.getID() == Resource.msg("global.brand.gap", "common", null)) {//get the gap categroy in case barnd is not available on session custom attribute
                defaultCategory = cat;
            } else if (session.custom.brand && cat.getID() == session.custom.brand) {
                siteRootCategory = cat;
            }
        });

        if (!siteRootCategory) {
            siteRootCategory = defaultCategory;
        }

        var topLevelCategories = siteRootCategory.hasOnlineSubCategories() ?
            siteRootCategory.getOnlineSubCategories() : null;
        viewData.mobileHeader = req.querystring.mobileHeader;
        res.setViewData(viewData);

        res.render("/components/header/menu", new Categories(topLevelCategories));
        next();
    }
);

module.exports = server.exports();
