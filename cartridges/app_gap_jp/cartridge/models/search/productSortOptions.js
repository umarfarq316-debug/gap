"use strict";

var base = module.superModule;

/**
 * Retrieves refined or default category sort ID
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - Product search instance
 * @param {dw.catalog.Category} rootCategory - Catalog's root category
 * @return {string} - Sort rule ID or null if no default sorting rule specified
 */
function getSortRuleDefault(productSearch, rootCategory) {
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var Resource = require("dw/web/Resource");

    var defaultSortingRuleID = preferences.getValueFromBrandSpecificJson("defaultSortingRuleID");

    var sortingRuleID = defaultSortingRuleID != null ? defaultSortingRuleID : Resource.msg("default.brand.specific.sorting.id", "product", null);
    var category = productSearch.category ? productSearch.category : rootCategory;

    return category.defaultSortingRule ? category.defaultSortingRule.ID : sortingRuleID;
}

/**
 * @constructor
 * @classdesc Model that encapsulates product sort options
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - Product search instance
 * @param {string|null} sortingRuleId - HTTP Param srule value
 * @param {dw.util.List.<dw.catalog.SortingOption>} sortingOptions - Sorting rule options
 * @param {dw.catalog.Category} rootCategory - Catalog's root category
 * @param {dw.web.PagingModel} pagingModel - The paging model for the current search context
 */
function ProductSortOptions(
    productSearch,
    sortingRuleId,
    sortingOptions,
    rootCategory,
    pagingModel
) {
    base.call(this, productSearch, sortingRuleId, sortingOptions, rootCategory, pagingModel);
    this.ruleId = sortingRuleId || getSortRuleDefault(productSearch, rootCategory);
}

module.exports = ProductSortOptions;
