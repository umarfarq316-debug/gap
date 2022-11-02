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
 * {query} - Indicates whether there is any search keyword or at least one refinement is part of the query or sort rule or load more action.
 * @param {serverfunction} - append - to send extra required data in template for getting breadcrumbs and for creating different versions of PLP
 */
server.append("UpdateGrid", function (req, res, next) {
    var CatalogMgr = require("dw/catalog/CatalogMgr");
    var viewData = res.getViewData();
    // category only when in PLP without refinements
    var cgid = req.querystring.cgid;
    if (viewData.productSearch.isCategorySearch && !req.querystring.preferences) {
        viewData.category = CatalogMgr.getCategory(cgid);
    }
    viewData.query = req.querystring || null;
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
 * {query} - Indicates whether it is the plp page at least one refinement is part of the query or search result page.
 * @param {serverfunction} - append - to send extra required data in template for getting breadcrumbs and for creating different versions of PLP
 */
server.append("ShowAjax", cache.applyShortPromotionSensitiveCache, consentTracking.consent, function (req, res, next) {
    var searchHelper = require("*/cartridge/scripts/helpers/searchHelpers");
    var BreadcrumbHelper = require("*/cartridge/scripts/helpers/breadcrumb");
    var BrandHelper = require("*/cartridge/scripts/helpers/brand");
    var result = searchHelper.search(req, res);
    var viewData = res.getViewData();

    viewData.apiProductSearch = result.apiProductSearch;
    viewData.query = !viewData.productSearch.isCategorySearch || viewData.productSearch.isRefinedCategorySearch;
    // plpSubCategoryModel while showing plpProductTiles
    if (!viewData.query && viewData.productSearch.count == 0) {
        var plpProductSearch = searchHelper.getPlpProductSearch(result.apiProductSearch, req, res);
        viewData.productSearchCategories = plpProductSearch.productSearchCategories;
        viewData.plpCount = plpProductSearch.plpCount ;
    } else {
        viewData.productSearchCategories = [{productSearch: viewData.productSearch, category: viewData.apiProductSearch.category}];
        viewData.plpCount = viewData.productSearch.count;
    }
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
 * {query} - Indicates whether it is search result page.

 * @param {serverfunction} - append - to send extra required data in template for getting breadcrumbs and for creating different versions of PLP
 */
server.append("Show", cache.applyShortPromotionSensitiveCache, consentTracking.consent, function (req, res, next) {
    var BreadcrumbHelper = require("*/cartridge/scripts/helpers/breadcrumb");
    var BrandHelper = require("*/cartridge/scripts/helpers/brand");
    var searchHelper = require("*/cartridge/scripts/helpers/searchHelpers");
    var viewData = res.getViewData();

    viewData.query = req.querystring.q || null;
    // plpSubCategoryModel while showing plpProductTiles
    if (!viewData.query && viewData.productSearch.count == 0) {
        var plpProductSearch = searchHelper.getPlpProductSearch(viewData.apiProductSearch, req, res);
        viewData.productSearchCategories = plpProductSearch.productSearchCategories;
        viewData.plpCount = plpProductSearch.plpCount ;
    } else {
        viewData.productSearchCategories = [{productSearch: viewData.productSearch, category: viewData.apiProductSearch.category}];
        viewData.plpCount = viewData.productSearch.count ;
    }
    viewData.breadcrumbList = BreadcrumbHelper.getBreadcrumbList(req.querystring.cgid);
    viewData.brandId = BrandHelper.getActiveBrandId().toUpperCase();
    viewData.cgid = req.querystring.cgid;
    res.setViewData(viewData);

    next();
}, pageMetaData.computedPageMetaData);

/**
 * Search-Refinebar : The endpoint Search-Refinebar render the refinement bar on product list page, PLP (i.e. the search result page and category listing page)
 * @param {middleware} - cache.applyDefaultCache
 * {applyFilterUrl} - refine url for apply filter button
 *
 * @param {serverfunction} - append - to send extra required data in template for getting refine url for apply filter button
 */
server.append("Refinebar", cache.applyDefaultCache, function (req, res, next) {
    var viewData = res.getViewData();

    viewData.applyFilterUrl = require("*/cartridge/scripts/helpers/search").createApplyFilterUrl(req.querystring);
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
