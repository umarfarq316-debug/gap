"use strict";

var base = module.superModule;
var preferences = require("*/cartridge/scripts/helpers/preference");
var cookieUtils = require("*/cartridge/scripts/helpers/cookieUtils");
var RECENT_SEARCH_COOKIE_MAX_AGE = preferences.getValue("recentSearchCookieMaxAge");
var URLUtils = require("dw/web/URLUtils");
var ACTION_ENDPOINT = 'Search-Show';


/**
 * Retrieves the Category Landing Page, if available in Page Designer
 * @param {Object} categoryID - the category ID as determined from the request
 * @returns {Object} a lookup result with these fields:
 *  * page - the page that is configured for this category, if any
 *  * invisiblePage - the page that is configured for this category if we ignore visibility, if it is different from page
 *  * aspectAttributes - the aspect attributes that should be passed to the PageMgr, null if no page was found
 */
base.getPageDesignerCategoryPage =  function (categoryID) {
    var CatalogMgr = require("dw/catalog/CatalogMgr");
    var PageMgr = require("dw/experience/PageMgr");
    var HashMap = require("dw/util/HashMap");

    var category = CatalogMgr.getCategory(categoryID.toLowerCase());
    var hasPageDesignerTemplate = category && category.getCustom().enablePageDesignerTemplate;

    // Check if Category is not L1 then render normal page.
    // If not L1, does it has Page Designer Template enabled, if yes then check for PD template.
    if (!hasPageDesignerTemplate || category == null) {
        return {
            page: null,
            invisiblePage: null,
            aspectAttributes: null
        };
    }

    var page = PageMgr.getPageByCategory(category, true, "plp");
    var invisiblePage = PageMgr.getPageByCategory(category, false, "plp");

    if (page) {
        var aspectAttributes = new HashMap();
        aspectAttributes.category = category;

        return {
            page: page,
            invisiblePage: page.ID !== invisiblePage.ID ? invisiblePage : null,
            aspectAttributes: aspectAttributes
        };
    }

    return {
        page: null,
        invisiblePage: invisiblePage,
        aspectAttributes: null
    };
};

/**
* Retrieves product search model for the category
* @param {Object} apiProductSearch - productSearchModel
*/
base.getPlpProductSearch = function (apiProductSearch, req, res) {
    var ProductSearchModel = require("dw/catalog/ProductSearchModel"); //api search instance
    var ProductSearch = require("*/cartridge/models/search/productSearch"); //product Search instance
    var CatalogMgr = require("dw/catalog/CatalogMgr");
    var subCategories = apiProductSearch.category.getOnlineSubCategories().toArray();
    var mainCategory = apiProductSearch.category;
    var showOOSProduct = mainCategory.custom.showOOSProduct;
    var showComingSoonProduct = false;
    var comingSoonDetail = "";
    var comingSoonStartDate = "";
    if (!empty(mainCategory) && mainCategory.parent) {
        showComingSoonProduct = mainCategory.parent && mainCategory.parent.custom && mainCategory.parent.custom.showComingSoonProduct ? mainCategory.parent.custom.showComingSoonProduct : false;
    } 
    if (!showComingSoonProduct) {
        showComingSoonProduct = !empty(mainCategory) && mainCategory.custom && mainCategory.custom.showComingSoonProduct ? mainCategory.custom.showComingSoonProduct : false;
    }
    if (!empty(mainCategory) && mainCategory.parent) {
        comingSoonDetail = mainCategory.parent.custom && mainCategory.parent.custom.comingSoonDetail ? mainCategory.parent.custom.comingSoonDetail : "";
    }
    if (empty(comingSoonDetail)) {
        comingSoonDetail = !empty(mainCategory) && mainCategory.custom && mainCategory.custom.comingSoonDetail ? mainCategory.custom.comingSoonDetail : "";
    }
    if (!empty(mainCategory) && mainCategory.parent) {
        comingSoonStartDate = mainCategory.parent.custom && mainCategory.parent.custom.comingSoonStartDate ? mainCategory.parent.custom.comingSoonStartDate : "";
    }
    if (empty(comingSoonStartDate)) {
        comingSoonStartDate = !empty(mainCategory) && mainCategory.custom && mainCategory.custom.comingSoonStartDate ? mainCategory.custom.comingSoonStartDate : "";
    }
    var productSearchCategories = [];
    var plpCount = 0;
    var result = {};
    subCategories.forEach(function (subCategory) {
        var apiSubCategoryProductSearch = new ProductSearchModel();
        var params = { cgid:subCategory.ID};
        params.showOOSProduct = showOOSProduct;
        if (req.querystring) {
            Object.keys(req.querystring).forEach(function (key) {
                if (key === "cgid") {
                    return;
                }

                params[key] = req.querystring[key];
            });
        }
        apiSubCategoryProductSearch = base.setupSearch(apiSubCategoryProductSearch, params);
        var sortingRule = apiSubCategoryProductSearch.category.defaultSortingRule;
        apiSubCategoryProductSearch.search();
        var productSearch =new ProductSearch(
            apiSubCategoryProductSearch,
            params,
            sortingRule,
            CatalogMgr.getSortingOptions(),
            CatalogMgr.getSiteCatalog().getRoot()
        );
        productSearchCategories.push({productSearch: productSearch, category: subCategory});
        plpCount += productSearch.count ;
    });
    result.productSearchCategories = productSearchCategories;
    result.plpCount = plpCount ;
    // when there are no products in the subcategries we search from the same category and give the result
    if (result.plpCount == 0) {
        productSearchCategories = [];
        var categoryProductSearch = base.search(req, res).productSearch;
        var category = apiProductSearch.category;
        plpCount = categoryProductSearch.count;
        productSearchCategories.push({productSearch: categoryProductSearch, category: category, isNotSubCategory: true});
        result = {
            productSearchCategories : productSearchCategories,
            category : category,
            plpCount : plpCount
        };
    }
    result.showComingSoonFlag = showComingSoonProduct;
    result.comingSoonDetail = comingSoonDetail;
    result.catComingSoonStartDate = comingSoonStartDate;
    return result;
};

/**
 * Set search configuration values
 *
 * @param {dw.catalog.ProductSearchModel} apiProductSearch - API search instance
 * @param {Object} params - Provided HTTP query parameters
 * @return {dw.catalog.ProductSearchModel} - API search instance
 * @param {Object} httpParameterMap - Query params
 */
base.setupSearch = function (apiProductSearch, params, httpParameterMap) {
    var CatalogMgr = require("dw/catalog/CatalogMgr");
    var searchModelHelper = require("*/cartridge/scripts/search/search");

    var selectedCategory = CatalogMgr.getCategory(params.cgid);
    var parentCat = !empty(selectedCategory) ? selectedCategory.getParent() : null;
    
    var showOOSProduct = (selectedCategory !== null && selectedCategory.custom.showOOSProduct);
    if (!empty(params.showOOSProduct) && params.showOOSProduct) {
        showOOSProduct = params.showOOSProduct;
    } else if (parentCat !== null && !empty(parentCat.custom.showOOSProduct) && parentCat.custom.showOOSProduct) {
        showOOSProduct = parentCat.custom.showOOSProduct;
    }

    if (!empty(params.q)) {
        showOOSProduct = false;
    }
    var isEnableShowoos = preferences.getValue("enableShowoos");
    if (showOOSProduct && isEnableShowoos) {
        apiProductSearch.setOrderableProductsOnly(false);
    }
    selectedCategory = selectedCategory && selectedCategory.online ? selectedCategory : null;
    var defaultSortingRule = selectedCategory && selectedCategory.defaultSortingRule ? selectedCategory.defaultSortingRule: null;
    var sortingRule = params.srule ? CatalogMgr.getSortingRule(params.srule) : defaultSortingRule;

    searchModelHelper.setProductProperties(apiProductSearch, params, selectedCategory, sortingRule, httpParameterMap);

    if (params.preferences) {
        searchModelHelper.addRefinementValues(apiProductSearch, params.preferences);
    }

    return apiProductSearch;
};

// Save cookies
base.updateRecentSearchSuggestions = function (req) {
    var preferenceConfig = require("*/cartridge/config/preferences.js");
    var queryStr = req.querystring.q;
    if (queryStr) {
        var recentSearchPhrasesCookie = cookieUtils.getCookie("recentSearchPhrases");
        var recentSearchPhrasesCookieValue = !empty(recentSearchPhrasesCookie) ? decodeURI(recentSearchPhrasesCookie.value) : null;
        var recentSearchPhrases = [];
        if (recentSearchPhrasesCookie && recentSearchPhrasesCookieValue) {
            try {
                recentSearchPhrases = JSON.parse(recentSearchPhrasesCookieValue) || [];
            } catch (e) {
                recentSearchPhrases = [];
            }
        }
        if (recentSearchPhrases.length && recentSearchPhrases.indexOf(queryStr) > -1) {
            recentSearchPhrases.splice(recentSearchPhrases.indexOf(queryStr), 1);
        }
        recentSearchPhrases.splice(0, 0, queryStr);
        if (recentSearchPhrases.length > preferenceConfig.maxSuggestions) {
            recentSearchPhrases.length = preferenceConfig.maxSuggestions;
        }
        cookieUtils.storeHistoryCookie("recentSearchPhrases", JSON.stringify(recentSearchPhrases), RECENT_SEARCH_COOKIE_MAX_AGE);
    }
};

/**
 * returns recent search suggestions
 * @param {number} maxLength - maximum number of suggestions to return
 * @returns {Object} object with phrases property
 */
base.getRecentSearchSuggestions = function (maxLength) {
    var URLUtils = require('dw/web/URLUtils');
    var recentSearchPhrasesCookie = cookieUtils.getCookie('recentSearchPhrases');
    var recentSearchPhrasesCookieValue = !empty(recentSearchPhrasesCookie) ? decodeURI(recentSearchPhrasesCookie.value) : null;
    var recentSearchPhrases = [];
    if (recentSearchPhrasesCookie && recentSearchPhrasesCookieValue) {
        try {
            recentSearchPhrases = JSON.parse(recentSearchPhrasesCookieValue) || [];
        } catch (e) {
            recentSearchPhrases = [];
        }
    }
    if (recentSearchPhrases.length > maxLength) {
        recentSearchPhrases = recentSearchPhrases.slice(0, maxLength);
    }
    recentSearchPhrases = recentSearchPhrases.map(function(phrase) {
        return {
            url: URLUtils.url("Search-Show", 'q', phrase).toString(),
            value: phrase
        };
    });
    return {
        available: !!recentSearchPhrases.length,
        phrases: recentSearchPhrases
    };
};

/**
 * delete recent search suggestion cookie with search query string from request
 * @param {Object} req - Provided HTTP query parameters
 */
base.deleteRecentSearchSuggestion = function (req) {
    var queryStr = req.querystring.deleteKeyword;
    if (queryStr) {
        var recentSearchPhrasesCookie = cookieUtils.getCookie('recentSearchPhrases');
        var recentSearchPhrasesCookieValue = !empty(recentSearchPhrasesCookie) ? decodeURI(recentSearchPhrasesCookie.value) : null;
        var recentSearchPhrases = [];
        if (recentSearchPhrasesCookie && recentSearchPhrasesCookieValue) {
            try {
                recentSearchPhrases = JSON.parse(recentSearchPhrasesCookieValue) || [];
            } catch (e) {
                recentSearchPhrases = [];
            }
        }
        if (recentSearchPhrases.length && recentSearchPhrases.indexOf(queryStr) !== -1) {
            recentSearchPhrases = recentSearchPhrases.filter(function(phrase) {
                return phrase !== queryStr;
            });
        }
        return cookieUtils.storeHistoryCookie("recentSearchPhrases", JSON.stringify(recentSearchPhrases), RECENT_SEARCH_COOKIE_MAX_AGE);
    }
};

/**
 * Set search configuration values
 *
 * @param {dw.catalog.ProductSearchModel} apiProductSearch - API search instance
 * @param {Object} params - Provided HTTP query parameters
 * @return {dw.catalog.ProductSearchModel} - API search instance
 * @param {Object} httpParameterMap - Query params
 */
function setupSearch(apiProductSearch, params, httpParameterMap) {
    var CatalogMgr = require("dw/catalog/CatalogMgr");
    var searchModelHelper = require("*/cartridge/scripts/search/search");

    var sortingRule = params.srule ? CatalogMgr.getSortingRule(params.srule) : null;
    var selectedCategory = CatalogMgr.getCategory(params.cgid);
    selectedCategory = selectedCategory && selectedCategory.online ? selectedCategory : null;

    var parentCat = !empty(selectedCategory) ? selectedCategory.getParent() : null;
    var selectedCate = (selectedCategory !== null && selectedCategory.custom.showOOSProduct);
    let showOOSProduct = !empty(params.showOOSProduct) ? params.showOOSProduct : ((parentCat !== null) && !empty(parentCat.custom.showOOSProduct) && (parentCat.custom.showOOSProduct !== false)? parentCat.custom.showOOSProduct : selectedCate);
    if (!empty(params.preferences) || !empty(params.q)) {
        showOOSProduct = false;
    }
    var isEnableShowoos = preferences.getValue("enableShowoos");
    if (showOOSProduct && isEnableShowoos) {
        apiProductSearch.setOrderableProductsOnly(false);
    }

    searchModelHelper.setProductProperties(apiProductSearch, params, selectedCategory, sortingRule, httpParameterMap);

    if (params.preferences) {
        searchModelHelper.addRefinementValues(apiProductSearch, params.preferences);
    }

    return apiProductSearch;
}

/**
 * Set search configuration values
 *
 * @param {dw.catalog.ProductSearchModel} apiProductSearch - API search instance
 * @param {Object} params - Provided HTTP query parameters
 * @return {dw.catalog.ProductSearchModel} - API search instance
 * @param {Object} httpParameterMap - Query params
 */
function setupSortingRule(apiProductSearch, params, httpParameterMap) {
    var CatalogMgr = require("dw/catalog/CatalogMgr");
    var searchModelHelper = require("*/cartridge/scripts/search/search");
    var setupSortingRuleOpt = require("*/cartridge/scripts/helpers/setupSortingRuleOpt");
    
    var selectedCategory = CatalogMgr.getCategory(params.cgid);
    var parentCat = !empty(selectedCategory) ? selectedCategory.getParent() : null;
    var selectedCate = (selectedCategory !== null && selectedCategory.custom.showOOSProduct);
    let showOOSProduct = !empty(params.showOOSProduct) ? params.showOOSProduct : ((parentCat !== null) && !empty(parentCat.custom.showOOSProduct) && (parentCat.custom.showOOSProduct !== false)? parentCat.custom.showOOSProduct : selectedCate);
    if (!empty(params.q)) {
        showOOSProduct = false;
    }
    var isEnableShowoos = preferences.getValue("enableShowoos");
    if (showOOSProduct && isEnableShowoos) {
        apiProductSearch.setOrderableProductsOnly(false);
    }

    var sortId = setupSortingRuleOpt.setSortingRuleOpt(params.q);
    var sortingRule; 
    if (sortId) {
        sortingRule = sortId ? CatalogMgr.getSortingRule(sortId) : null;
    } else {
        sortingRule = params.srule ? CatalogMgr.getSortingRule(params.srule) : null;
    }
    var selectedCategory = CatalogMgr.getCategory(params.cgid);
    selectedCategory = selectedCategory && selectedCategory.online ? selectedCategory : null;

    searchModelHelper.setProductProperties(apiProductSearch, params, selectedCategory, sortingRule, httpParameterMap);

    if (params.preferences) {
        searchModelHelper.addRefinementValues(apiProductSearch, params.preferences);
    }

    return apiProductSearch;
}

/**
 * Set the cache values
 *
 * @param {Object} res - The response object
 */
function applyCache(res) {
    res.cachePeriod = 1; // eslint-disable-line no-param-reassign
    res.cachePeriodUnit = "hours"; // eslint-disable-line no-param-reassign
    res.personalized = true; // eslint-disable-line no-param-reassign
}

/**
 * Retrieve a category's template filepath if available
 *
 * @param {dw.catalog.ProductSearchModel} apiProductSearch - API search instance
 * @return {string} - Category's template filepath
 */
function getCategoryTemplate(apiProductSearch) {
    return apiProductSearch.category ? apiProductSearch.category.template : "";
}

/**
 * performs a search
 *
 * @param {Object} req - Provided HTTP query parameters
 * @param {Object} res - Provided HTTP query parameters
 * @return {Object} - an object with relevant search information
 * @param {Object} httpParameterMap - Query params
 */
base.search = function (req, res) {
    var CatalogMgr = require("dw/catalog/CatalogMgr");
    var URLUtils = require("dw/web/URLUtils");
    var ProductSearchModel = require("dw/catalog/ProductSearchModel");

    var pageMetaHelper = require("*/cartridge/scripts/helpers/pageMetaHelper");
    var ProductSearch = require("*/cartridge/models/search/productSearch");
    var reportingUrlsHelper = require("*/cartridge/scripts/reportingUrls");
    var schemaHelper = require("*/cartridge/scripts/helpers/structuredDataHelper");
    var brandHelper = require("*/cartridge/scripts/helpers/brand");

    var apiProductSearch = new ProductSearchModel();
    var categoryTemplate = "";
    var maxSlots = 4;
    var productSearch;
    var reportingURLs;
    var searchTerm = req.querystring.q;
    let suffix = brandHelper.isGAPBrand() ? "-gap" : "-br";
    let keyWord = searchTerm + suffix;
    let searchRedirect = keyWord ? apiProductSearch.getSearchRedirect(keyWord) : null;
    if (empty(searchRedirect)) {
        searchRedirect = req.querystring.q ? apiProductSearch.getSearchRedirect(req.querystring.q) : null;
    }
    if (searchRedirect) {
        return { searchRedirect: searchRedirect.getLocation() };
    }
    
    var actionUrl = res.viewData.action; 
    this.updateRecentSearchSuggestions(req);
    
    if (actionUrl == "Search-Show") {
        apiProductSearch = setupSortingRule(apiProductSearch, req.querystring, req.httpParameterMap);
    } else {
        apiProductSearch = setupSearch(apiProductSearch, req.querystring, req.httpParameterMap);
    }
   
    apiProductSearch.search();

    if (!apiProductSearch.personalizedSort) {
        applyCache(res);
    }
    categoryTemplate = getCategoryTemplate(apiProductSearch);
    productSearch = new ProductSearch(
        apiProductSearch,
        req.querystring,
        req.querystring.srule,
        CatalogMgr.getSortingOptions(),
        CatalogMgr.getSiteCatalog().getRoot()
    );

    pageMetaHelper.setPageMetaTags(req.pageMetaData, productSearch);

    var canonicalUrl = URLUtils.url("Search-Show", "cgid", req.querystring.cgid);
    var refineurl = URLUtils.url("Search-Refinebar");
    var allowedParams = ["q", "cgid", "pmin", "pmax", "srule", "pmid"];
    var isRefinedSearch = false;

    Object.keys(req.querystring).forEach(function (element) {
        if (allowedParams.indexOf(element) > -1) {
            refineurl.append(element, req.querystring[element]);
        }

        if (["pmin", "pmax"].indexOf(element) > -1) {
            isRefinedSearch = true;
        }

        if (element === "preferences") {
            var i = 1;
            isRefinedSearch = true;
            Object.keys(req.querystring[element]).forEach(function (preference) {
                refineurl.append("prefn" + i, preference);
                refineurl.append("prefv" + i, req.querystring[element][preference]);
                i++;
            });
        }
    });

    if (productSearch.searchKeywords !== null && !isRefinedSearch) {
        reportingURLs = reportingUrlsHelper.getProductSearchReportingURLs(productSearch);
    }

    var result = {
        productSearch: productSearch,
        maxSlots: maxSlots,
        reportingURLs: reportingURLs,
        refineurl: refineurl,
        canonicalUrl: canonicalUrl,
        apiProductSearch: apiProductSearch
    };

    if (productSearch.isCategorySearch && !productSearch.isRefinedCategorySearch && categoryTemplate && apiProductSearch.category.parent.ID === "root") {
        pageMetaHelper.setPageMetaData(req.pageMetaData, productSearch.category);
        result.category = apiProductSearch.category;
        result.categoryTemplate = categoryTemplate;
    }

    if (!categoryTemplate || categoryTemplate === "rendering/category/categoryproducthits") {
        result.schemaData = schemaHelper.getListingPageSchema(productSearch.productIds);
    }

    return result;
};

base.getFilteredSuggestions = function (popularSuggestions, regex) {
    // Get max number of suggestions from preferences
    var maxFilteredPopularSuggestions = preferences.getValue("maxFilteredPopularSuggestions");
    var filteredPopularSuggestions = [];
    var phrases = (popularSuggestions && popularSuggestions.phrases) || [];
    
    for (var i = 0; i < phrases.length && filteredPopularSuggestions.length < maxFilteredPopularSuggestions; i++) {
        var suggestion = phrases[i].value;

        regex.lastIndex = 0;
        if (!regex.test(suggestion)) continue; 

        // Reset and build highlighted string
        regex.lastIndex = 0;
        var highlighted = "";
        var last = 0, match;
        
        while ((match = regex.exec(suggestion))) {  
            highlighted += "<b>" + suggestion.slice(last, match.index) + "</b>"; // 
            highlighted += match[0];    // matched part normal
            last = regex.lastIndex;
        }

        // Add remaining part
        highlighted += "<b>" + suggestion.slice(last) + "</b>";

        filteredPopularSuggestions.push({
            url: phrases[i].url,
            value: highlighted
           
        });
    }

    filteredPopularSuggestions.available = filteredPopularSuggestions.length > 0;
    return filteredPopularSuggestions;
};

module.exports = base;
