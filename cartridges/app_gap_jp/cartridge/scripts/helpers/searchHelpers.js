"use strict";

var base = module.superModule;


/**
* Retrieves product search model for the category
* @param {Object} apiProductSearch - productSearchModel
*/
base.getPlpProductSearch = function (apiProductSearch) {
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
    return result;
};
module.exports = base;
