"use strict";

/**
 * @namespace Search
 */

var server = require("server");
var cache = require("*/cartridge/scripts/middleware/cache");
var consentTracking = require("*/cartridge/scripts/middleware/consentTracking");
var pageMetaData = require("*/cartridge/scripts/middleware/pageMetaData");
var URLUtils = require("dw/web/URLUtils");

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
    viewData.persistenceUrl = URLUtils.url("Search-Show", "cgid", req.querystring.cgid);

    viewData.query = !viewData.productSearch.isCategorySearch || viewData.productSearch.isRefinedCategorySearch;
    // plpSubCategoryModel while showing plpProductTiles
    if (!viewData.query && result.apiProductSearch) {
        var plpProductSearch = searchHelper.getPlpProductSearch(result.apiProductSearch, req, res);
        viewData.productSearchCategories = plpProductSearch.productSearchCategories;
        viewData.plpCount = plpProductSearch.plpCount ;
        viewData.showComingSoonFlag  = plpProductSearch.showComingSoonFlag;
        viewData.comingSoonDetail  = plpProductSearch.comingSoonDetail;
        viewData.catComingSoonStartDate = plpProductSearch.catComingSoonStartDate;
    }
    var preferences = require("*/cartridge/scripts/helpers/preference");
    viewData.enableSwatch =  preferences.getBrandValueFromJson("enableSwatch");
    viewData.searchText = req.querystring.q ? req.querystring.q : "";
    viewData.breadcrumbList = BreadcrumbHelper.getBreadcrumbList(req.querystring.cgid);
    viewData.brandId = BrandHelper.getActiveBrandId().toUpperCase();
    viewData.cgid = req.querystring.cgid;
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
server.append("Show", cache.applyInventorySensitiveCache, consentTracking.consent, function (req, res, next) {
    var BreadcrumbHelper = require("*/cartridge/scripts/helpers/breadcrumb");
    var BrandHelper = require("*/cartridge/scripts/helpers/brand");
    var searchHelper = require("*/cartridge/scripts/helpers/searchHelpers");
    var viewData = res.getViewData();
    var isRefinedCategorySearch = viewData.productSearch ? viewData.productSearch.isRefinedCategorySearch : false;
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var CatalogMgr = require("dw/catalog/CatalogMgr");

    viewData.query = req.querystring.q || isRefinedCategorySearch || null;
    var categoryId = req.querystring.cgid;
    if (!empty(categoryId)) {
        var categoryObj = CatalogMgr.getCategory(categoryId);
        var isOnline = categoryObj && categoryObj.isOnline();
        if (isOnline === false) {
            res.render("error/categoryNotFound", {
                pageType: "Search"
            });
        }
    }
    // plpSubCategoryModel while showing plpProductTiles
    if (!viewData.query && viewData.apiProductSearch) {
        var plpProductSearch = searchHelper.getPlpProductSearch(viewData.apiProductSearch, req, res);
        viewData.productSearchCategories = plpProductSearch.productSearchCategories;
        viewData.plpCount = plpProductSearch.plpCount ;
        viewData.showComingSoonFlag  = plpProductSearch.showComingSoonFlag;
        viewData.comingSoonDetail  = plpProductSearch.comingSoonDetail;
        viewData.catComingSoonStartDate = plpProductSearch.catComingSoonStartDate;
    }
    viewData.breadcrumbList = BreadcrumbHelper.getBreadcrumbList(req.querystring.cgid);
    viewData.brandId = BrandHelper.getActiveBrandId().toUpperCase();
    viewData.cgid = req.querystring.cgid;
    viewData.enableSwatch =  preferences.getBrandValueFromJson("enableSwatch");
    viewData.searchText = req.querystring.q ? req.querystring.q : "";

    var tzaAttributes = {};
    try {
        var category = viewData.productSearch.productSearch.category;
        var custom = category.custom;

        tzaAttributes.showOOSProduct = custom.showOOSProduct;
        tzaAttributes.canonicalUrl = makeCanonical(custom.tza_canonical) ;
        tzaAttributes.h1 = custom.tza_h1 ;
        tzaAttributes.metaTitle = custom.tza_metatitle ;
        tzaAttributes.metaDescription = custom.tza_metadescription ;
        tzaAttributes.noIndex = custom.tza_noindex ;
        tzaAttributes.openGraph = replaceImagePlaceholders(custom.tza_opengraph, category) ;

        var schemaOrg = replaceImagePlaceholders(custom.tza_schema_org, category) ;
        schemaOrg = replaceLinkPlaceholders(schemaOrg) ;
        schemaOrg = replaceBreadcrumbPlaceholders(schemaOrg, category) ;
        tzaAttributes.schemaOrg = schemaOrg;

    } catch (e) {
        tzaAttributes.error = e.name + " - " + e.message;
    }
    viewData.persistenceUrl = viewData.canonicalUrl;

    viewData.tzaAttributes = tzaAttributes;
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
    var sizeFilterForm = server.forms.getForm("sizeFilter");
    var query = req.querystring.q ||req.querystring.preferences || null;
    if (!query) {
        sizeFilterForm.clear();
    }
    var viewData = res.getViewData();

    viewData.sizeFilterForm = getFacetIdValues(query, sizeFilterForm, viewData.productSearch);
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

/**
 * Search-UpdateGrid : This endpoint is called when the shopper changes the "Sort Order" or clicks "More Results" on the Product List page
 * @name Base/Search-UpdateGrid
 * @function
 * @memberof Search
 * @param {querystringparameter} - cgid - Category ID
 * @param {querystringparameter} - srule - Sort Rule ID
 * @param {querystringparameter} - start - Offset of the Page
 * @param {querystringparameter} - sz - Number of Products to Show on the List Page
 * @param {querystringparameter} - prefn1, prefn2 ... prefn(n) - Names of the selected preferences e.g. refinementColor. These will be added to the query parameters only when refinements are selected
 * @param {querystringparameter} - prefv1, prefv2 ... prefv(n) - Values of the selected preferences e.g. Blue. These will be added to the query parameters only when refinements are selected
 * @param {querystringparameter} - selectedUrl - The URL generated with the query parameters included
 * @param {category} - non-sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.replace("UpdateGrid", function (req, res, next) {
    var searchHelper = require("*/cartridge/scripts/helpers/searchHelpers");
    var CatalogMgr = require("dw/catalog/CatalogMgr");

    var persistenceUrl = URLUtils.url("Search-Show");
    var result = searchHelper.search(req, res);

    if (result.searchRedirect) {
        res.redirect(result.searchRedirect);
        return next();
    }
    var cgid = req.querystring.cgid;
    if (result.productSearch.isCategorySearch && !req.querystring.preferences) {
        result.productSearch.category = CatalogMgr.getCategory(cgid);
    }
    var comingSoonDetail = "";
    var comingSoonStartDate = "";
    var showComingSoonFlag = false;
    var viewData = res.getViewData();
    var preferences = require("*/cartridge/scripts/helpers/preference");
    viewData.enableSwatch =  preferences.getBrandValueFromJson("enableSwatch");
    viewData.searchText = req.querystring.q ? req.querystring.q : "";
    var catCustomAttr = (!empty(result.productSearch.category) && (result.productSearch.category.custom) && (result.productSearch.category.custom.showOOSProduct)) === true ? true : false;
    if (!empty(result.productSearch.category) && result.productSearch.category.parent) {
        showComingSoonFlag = result.productSearch.category.parent && result.productSearch.category.parent.custom && result.productSearch.category.parent.custom.showComingSoonProduct ? result.productSearch.category.parent.custom.showComingSoonProduct : false;
    } 
    if (!showComingSoonFlag) {
        showComingSoonFlag = !empty(result.productSearch.category) && result.productSearch.category.custom && result.productSearch.category.custom.showComingSoonProduct ? result.productSearch.category.custom.showComingSoonProduct : false;
    }
    if (!empty(result.productSearch.category) && result.productSearch.category.parent) {
        comingSoonDetail = result.productSearch.category.parent && result.productSearch.category.parent.custom && result.productSearch.category.parent.custom.comingSoonDetail ? result.productSearch.category.parent.custom.comingSoonDetail : "";
    }
    if (empty(comingSoonDetail)) {
        comingSoonDetail = !empty(result.productSearch.category) && result.productSearch.category.custom && result.productSearch.category.custom.comingSoonDetail ? result.productSearch.category.custom.comingSoonDetail : "";
    }
    if (!empty(result.productSearch.category) && result.productSearch.category.parent) {
        comingSoonStartDate = result.productSearch.category.parent && result.productSearch.category.parent.custom && result.productSearch.category.parent.custom.comingSoonStartDate ? result.productSearch.category.parent.custom.comingSoonStartDate : "";
    }
    if (empty(comingSoonDetail)) {
        comingSoonStartDate = !empty(result.productSearch.category) && result.productSearch.category.custom && result.productSearch.category.custom.comingSoonStartDate ? result.productSearch.category.custom.comingSoonStartDate : "";
    }

    res.render("search/searchResultsNoDecorator", {
        apiProductSearch: result.apiProductSearch,
        comingSoonDetail: comingSoonDetail,
        catComingSoonStartDate: comingSoonStartDate,
        showComingSoonFlag: showComingSoonFlag,
        productSearch: result.productSearch,
        maxSlots: result.maxSlots,
        reportingURLs: result.reportingURLs,
        refineurl: result.refineurl,
        persistenceLink: persistenceUrl,
        query : req.querystring || null,
        catCustomAttr : catCustomAttr
    });

    next();
});

function makeCanonical(target) {
    var canonical;
    if (target) {
        if (target.indexOf("https://") == 0 || target.indexOf("http://") == 0) {
            canonical = target;
        } else {
            //if canonical is not an absolute url, treat it as a category id
            canonical = URLUtils.https("Search-Show", "cgid", target).toString();
        }
    }

    return canonical;
}

function replaceImagePlaceholders(text, category) {
    if (!text) return text;

    var placeholderPattern = /\[\[image::category::(.*?)\]\]/g ;

    var defaultImage;
    try {
        if (category.getImage()) {
            defaultImage = category.getImage().getHttpsURL().toString();
        } else {
            defaultImage = "imageNotFound.jpg";
        }
    } finally {
        if (!defaultImage) defaultImage = "imageNotFound.jpg";
    }

    return text.replace(placeholderPattern, function (match, image) {
        if (image) {
            if (image.indexOf("/images/") != -1 && defaultImage.indexOf("/images/") != -1) {
                var imageName = image.substring(image.indexOf("/images"));
                var imageUrl = defaultImage.substring(0, defaultImage.indexOf("/images/"));
                return imageUrl + imageName;
            }

        }
        return defaultImage;
    });
}

function replaceLinkPlaceholders(text) {
    if (!text) return text;

    var placeholderPattern = /\[\[link::(category|product)::(.*?)\]\]/g ;

    return text.replace(placeholderPattern, function (match, objtype, objid) {
        if (objtype == "category" && objid) {
            return URLUtils.https("Search-Show", "cgid", objid).toString();
        } else if (objtype == "product" && objid) {
            return URLUtils.https("Product-Show", "pid", objid).toString();
        }

        //unknown type - clear placeholder
        return "";
    });
}

function replaceBreadcrumbPlaceholders(text, category) {
    if (!text) return text;

    var placeholderPattern = /"?\[\[breadcrumb\]\]"?/g ;

    return text.replace(placeholderPattern, function () {
        var breadcrumb = {};
        var itemList = [];
        if (category) {
            itemList.push({name: category.displayName, url: URLUtils.https("Search-Show", "cgid", category.ID).toString()});
            var parentCategory = category.parent;
            while (parentCategory && parentCategory.ID !== "root") {
                itemList.push({ name: parentCategory.displayName, url: URLUtils.https("Search-Show", "cgid", parentCategory.ID).toString()});
                parentCategory = parentCategory.parent;
            }
        }

        if (itemList.length > 1) {
            breadcrumb["@context"] = "https://schema.org/";
            breadcrumb["@type"] = "BreadcrumbList" ;
            breadcrumb["itemListElement"] = [];

            var position = 1;
            for (var i = itemList.length - 1; i >= 0; i--) {
                var item = { "@type": "ListItem", "position":position++, "item":{"@id":itemList[i].url, "name":itemList[i].name}};
                breadcrumb["itemListElement"].push(item);
            }
        }

        return JSON.stringify(breadcrumb);
    });
}

function refinementFacetIdValues(productSearch) {
    var facetIdValues = [];
    var refinements = productSearch.refinements;
    refinements.forEach(refinement => {
        if (refinement.isSizeValueRefinement) {
            var sizeRefinements = refinement.values ;
            sizeRefinements.forEach(sizeRefinement => {
                var sizeRefinementCategories = sizeRefinement.refinementCategories;
                sizeRefinementCategories.forEach(sizeRefinementCategory => {
                    var sizeRefinementValues = sizeRefinementCategory.refinementValues ;
                    sizeRefinementValues.forEach(sizeRefinementValue => {
                        if (sizeRefinementValue.selectable) {
                            facetIdValues.push(sizeRefinementValue.id);
                        }
                    });
                });
            });
        }
    });

    return facetIdValues;
}
        
function getFacetIdValues(query, sizeFilterForm, productSearch) {
    if (!query) {
        sizeFilterForm.clear();
        var facetIdValues = refinementFacetIdValues(productSearch);
        sizeFilterForm.persistenceSizeFilter.value = facetIdValues.toString();
        sizeFilterForm.base.persistenceSizeFilter.setValue(facetIdValues.toString());
    }
    if (empty(sizeFilterForm.base.persistenceSizeFilter.value)) {
        var CatalogMgr = require("dw/catalog/CatalogMgr");
        var ProductSearchModel = require("dw/catalog/ProductSearchModel");
        var ProductSearch = require("*/cartridge/models/search/productSearch");
        var cgid = productSearch.category.id;
        var apiProductSearch = new ProductSearchModel();
        apiProductSearch.setCategoryID(cgid);
        apiProductSearch.search();
        productSearch = new ProductSearch(
            apiProductSearch,
            cgid,
            null,
            CatalogMgr.getSortingOptions(),
            CatalogMgr.getSiteCatalog().getRoot()
        );
        var newFacetIdValues = refinementFacetIdValues(productSearch);
        sizeFilterForm.persistenceSizeFilter.value = newFacetIdValues.toString();         
        sizeFilterForm.base.persistenceSizeFilter.setValue(newFacetIdValues.toString());
    }
    
    return sizeFilterForm;
}

module.exports = server.exports();
