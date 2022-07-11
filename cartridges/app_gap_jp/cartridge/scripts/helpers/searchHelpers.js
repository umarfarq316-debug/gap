"use strict";

var base = module.superModule;


/**
* Retrieves product search for the category
* @param {Object} cgid - category ID
*/
base.getProductSearch = function (cgid) {
    var ProductSearchModel = require("dw/catalog/ProductSearchModel"); //api search instance
    var ProductSearch = require("*/cartridge/models/search/productSearch"); //product Search instance 
    var CatalogMgr = require("dw/catalog/CatalogMgr");
    
    var apiProductSearch = new ProductSearchModel();
    var params = { cgid: cgid};
    apiProductSearch = base.setupSearch(apiProductSearch, params);
    var sortingRule = apiProductSearch.category.defaultSortingRule;
    apiProductSearch.search();

    var productSearch = new ProductSearch(
        apiProductSearch,
        params,
        sortingRule,
        CatalogMgr.getSortingOptions(),
        CatalogMgr.getSiteCatalog().getRoot()
    );

    return productSearch;
};

module.exports = base;
