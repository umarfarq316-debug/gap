"use strict";

var base = module.superModule;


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
    var productSearchCategories = [];
    var plpCount = 0;
    var result = {};
    subCategories.forEach(function (subCategory) {
        var apiSubCategoryProductSearch = new ProductSearchModel();
        var params = { cgid:subCategory.ID};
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
        productSearchCategories.push({productSearch: categoryProductSearch, category: category});
        result = {
            productSearchCategories : productSearchCategories,
            category : category,
            plpCount : plpCount
        };
    }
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
    selectedCategory = selectedCategory && selectedCategory.online ? selectedCategory : null;
    var defaultSortingRule = selectedCategory && selectedCategory.defaultSortingRule ? selectedCategory.defaultSortingRule: null;
    var sortingRule = params.srule ? CatalogMgr.getSortingRule(params.srule) : defaultSortingRule;

    searchModelHelper.setProductProperties(apiProductSearch, params, selectedCategory, sortingRule, httpParameterMap);

    if (params.preferences) {
        searchModelHelper.addRefinementValues(apiProductSearch, params.preferences);
    }

    return apiProductSearch;
};

module.exports = base;
