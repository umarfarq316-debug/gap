"use strict";

/**
 * @namespace Search
 */

var server = require("server");
var cache = require("*/cartridge/scripts/middleware/cache");
var consentTracking = require("*/cartridge/scripts/middleware/consentTracking");
var pageMetaData = require("*/cartridge/scripts/middleware/pageMetaData");

server.extend(module.superModule);

/**
 * Search-UpdateGrid : This endpoint is called when the shopper changes the "Sort Order" or clicks "More Results" on the Product List page
 * @name Base/Search-UpdateGrid
 * @function
 * @memberof Search
 * {query} - for SRP, get searchkeywords and for PLP, get querystring preferences e.g prefv1, prefv2 ... prefv(n) - Values of the selected preferences e.g. Blue.
 * @param {serverfunction} - append - to send extra required data in template for getting breadcrumbs and for creating different versions of PLP
 */
server.append("UpdateGrid", function (req, res, next) {
    var viewData = res.getViewData();
    // for SRP, get searchkeywords and for PLP, get querystring preferences
    viewData.query = !viewData.productSearch.isCategorySearch ? viewData.productSearch.searchKeywords : (req.querystring.preferences || null);
    res.setViewData(viewData);

    next();
});

/**
 * Search-ShowAjax : This endpoint is called when a shopper click on any of the refinement eg. color, size, categories
 * @memberof Search
 * @param {middleware} - cache.applyShortPromotionSensitiveCache
 * @param {middleware} - consentTracking.consent
 * {brandId} - brand id of the current site for eg. (BR,GAP)
 * {breadcrumbList} - It has a list which contains category ID name and the category redirect URL
 * {apiProductSearch} - contains data for the product search model
 * {query} - for SRP, get searchkeywords and for PLP, get querystring preferences e.g prefv1, prefv2 ... prefv(n) - Values of the selected preferences e.g. Blue.
 * @param {serverfunction} - append - to send extra required data in template for getting breadcrumbs and for creating different versions of PLP
 */
server.append("ShowAjax", cache.applyShortPromotionSensitiveCache, consentTracking.consent, function (req, res, next) {
    var searchHelper = require("*/cartridge/scripts/helpers/searchHelpers");
    var BreadcrumbHelper = require("*/cartridge/scripts/helpers/breadcrumb");
    var BrandHelper = require("*/cartridge/scripts/helpers/brand");
    var result = searchHelper.search(req, res);
    var viewData = res.getViewData();

    // for SRP, get searchkeywords and for PLP, get querystring preferences
    viewData.query = !viewData.productSearch.isCategorySearch ? viewData.productSearch.searchKeywords : (req.querystring.preferences || null);
    viewData.apiProductSearch = result.apiProductSearch;
    viewData.breadcrumbList = BreadcrumbHelper.getBreadcrumbList(req.querystring.cgid);
    viewData.brandId = BrandHelper.getActiveBrandId().toUpperCase();
    res.setViewData(viewData);

    next();
}, pageMetaData.computedPageMetaData);

/**
 * Search-Show : This endpoint is called when a shopper type a query string in the search box or navigates to a category
 * @param {middleware} - cache.applyShortPromotionSensitiveCache
 * @param {middleware} - consentTracking.consent
 * {brandId} - brand id of the current site for eg. (BR,GAP)
 * {breadcrumbList} - It has a list which contains category ID name and the category redirect URL
 * {query} - the query has a value when the user has used the search box to search a product

 * @param {serverfunction} - prepend - to send extra required data in template for getting breadcrumbs and for creating different versions of PLP
 */
server.prepend("Show", cache.applyShortPromotionSensitiveCache, consentTracking.consent, function (req, res, next) {
    var BreadcrumbHelper = require("*/cartridge/scripts/helpers/breadcrumb");
    var BrandHelper = require("*/cartridge/scripts/helpers/brand");
    var viewData = res.getViewData();

    viewData.query = req.querystring.q || null;
    viewData.breadcrumbList = BreadcrumbHelper.getBreadcrumbList(req.querystring.cgid);
    viewData.brandId = BrandHelper.getActiveBrandId().toUpperCase();
    res.setViewData(viewData);

    next();
}, pageMetaData.computedPageMetaData);

/**
* Search-ShowResetLink : This end point is used to re-render (ajax) the reset link button on the PLP page.
 *
 * @name GAP_JP/Search-ShowResetLink
 * @function
 * @memberof Search
 * @param {querystringparameter} - cgid - Category ID
 * @param {querystringparameter} - q - query string a shopper is searching for
 * @param {querystringparameter} - prefn1, prefn2 ... prefn(n) - Names of the selected preferences e.g. refinementColor. These will be added to the query parameters only when refinements are selected
 * @param {querystringparameter} - prefv1, prefv2 ... prefv(n) - Values of the selected preferences e.g. Blue. These will be added to the query parameters only when refinements are selected
 * @param {querystringparameter} - pmin - preference for minimum amount
 * @param {querystringparameter} - pmax - preference for maximum amount
 * @param {querystringparameter} - resetUrl - URL to reset all the applied filters
 * @param {serverfunction} - get
 */
server.get("ShowResetLink", function (req, res, next) {
    var searchHelper = require("*/cartridge/scripts/helpers/searchHelpers");
    var refinementsHelper = require("*/cartridge/scripts/helpers/refinements");

    var result = searchHelper.search(req, res);
    var resetUrl = req.querystring.resetUrl;
    var isResetLinkVisible = refinementsHelper.isResetLinkVisible(result.productSearch, resetUrl);

    res.render("search/components/resetLink", {
        productSearch: result.productSearch,
        isResetLinkVisible: isResetLinkVisible
    });

    return next();
});

module.exports = server.exports();
