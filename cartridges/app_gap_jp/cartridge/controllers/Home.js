"use strict";

/**
 * @namespace Home
 */

var server = require("server");
var cache = require("*/cartridge/scripts/middleware/cache");
var consentTracking = require("*/cartridge/scripts/middleware/consentTracking");
var pageMetaData = require("*/cartridge/scripts/middleware/pageMetaData");

server.extend(module.superModule);

/**
 * Any customization on this endpoint, also requires update for Default-Start endpoint
 */
/**
 * Home-Show : This endpoint is called when a shopper navigates to the home page
 * @name Base/Home-Show
 * @function
 * @memberof Home
 * @param {middleware} - consentTracking.consent
 * @param {middleware} - cache.applyDefaultCache
 * @param {category} - non-sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.replace("Show", consentTracking.consent, cache.applyDefaultCache, function (req, res, next) {
    var Site = require("dw/system/Site");
    var PageMgr = require("dw/experience/PageMgr");
    var pageMetaHelper = require("*/cartridge/scripts/helpers/pageMetaHelper");
    var brandHelper = require("*/cartridge/scripts/helpers/brand");

    pageMetaHelper.setPageMetaTags(req.pageMetaData, Site.current);
    var pageID = "homepage";
    var page = PageMgr.getPage(pageID);
    var brandPageID = brandHelper.getPageId(pageID);
    var brandPage = PageMgr.getPage(brandPageID);

    if (brandPage && brandPage.isVisible()) {
        res.page(brandPageID);
    } else if (page && page.isVisible()) {
        res.page(pageID);
    } else {
        res.render("home/homePage", {
            isHome: true
        });
    }

    next();
}, pageMetaData.computedPageMetaData);

server.replace("ErrorNotFound", function (req, res, next) {
    res.setStatusCode(404);

    res.render("error/notFound", {
        pageType: "Home"
    });

    next();
});

module.exports = server.exports();
