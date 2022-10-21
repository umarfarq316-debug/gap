"use strict";

var collections = require("*/cartridge/scripts/util/collections");
var { SearchFilters } = require("*/cartridge/scripts/helpers/enum");

/**
 * Retrieves attribute refinement value model
 *
 * @param {dw.catalog.ProductSearchRefinementDefinition} refinementDefinition - Refinement
 *     definition for which we wish to retrieve refinement values for
 * @return {Object} - Attribute refinement value model module
 */
function getAttributeRefinementValueModel(refinementDefinition) {
    if (refinementDefinition.priceRefinement) {
        return require("*/cartridge/models/search/attributeRefinementValue/price");
    } else if (refinementDefinition.categoryRefinement) {
        return require("*/cartridge/models/search/attributeRefinementValue/category");
    } else if (refinementDefinition.promotionRefinement) {
        return require("*/cartridge/models/search/attributeRefinementValue/promotion");
    } else if (SearchFilters.color.id.test(refinementDefinition.attributeID)) { // checks if attribute is of type color
        return require(SearchFilters.color.model);
    } else if (!empty(SearchFilters[refinementDefinition.attributeID])) { // checks if attribute is defined in enum
        return require(SearchFilters[refinementDefinition.attributeID].model);
    } else if (refinementDefinition.valueTypeCode == 3) { // checks if attribute has type string then display with checkbox styling
        return require("*/cartridge/models/search/attributeRefinementValue/checkbox");
    } else if (refinementDefinition.valueTypeCode == 8) { // checks if attribute has type boolean then display with toggle switch styling
        return require("*/cartridge/models/search/attributeRefinementValue/toggle");
    }

    return require("*/cartridge/models/search/attributeRefinementValue/boolean");
}

/**
 * Creates an array of category refinements for category search
 * @param {dw.catalog.ProductSearchModel} productSearch - Product search object
 * @param {dw.catalog.ProductSearchRefinementDefinition} refinementDefinition - Refinement
 *     definition for which we wish to retrieve refinement values for
 * @param {CategoryAttributeValue} Model - model of the category class
 * @return {Array} - List of categories
 */
function createCategorySearchRefinement(productSearch, refinementDefinition, Model) {
    var childCategory = null;
    var currentCategory = productSearch.category;
    var topCategory = null;
    var insertPoint = null;
    if (currentCategory.root || currentCategory.parent.root) {
        topCategory = new Model(productSearch, refinementDefinition, currentCategory, true);
        insertPoint = topCategory.subCategories;
    } else {
        topCategory = new Model(productSearch, refinementDefinition, currentCategory.parent);
        childCategory = new Model(productSearch, refinementDefinition, currentCategory, true);
        topCategory.subCategories.push(childCategory);
        insertPoint = topCategory.subCategories[0].subCategories;
    }
    collections.forEach(currentCategory.subCategories, function (category) {
        if (category.online) {
            insertPoint.push(new Model(productSearch, refinementDefinition, category, false));
        }
    });
    return [topCategory];
}

/**
 * Creates an array of category refinements for category search
 * @param {dw.catalog.ProductSearchModel} productSearch - Product search object
 * @param {dw.catalog.ProductSearchRefinementDefinition} refinementDefinition - Refinement
 *     definition for which we wish to retrieve refinement values for
 * @param {dw.util.Collection.<dw.catalog.ProductSearchRefinementValue>} refinementValues -
 *     Collection of refinement values
 * @param {CategoryAttributeValue} Model - model of the category class
 * @return {Array} - List of categories
 */
function createProductSearchRefinement(productSearch,
    refinementDefinition,
    refinementValues,
    Model) {
    var catalogMgr = require("dw/catalog/CatalogMgr");
    var tree = [];
    var mappedList = {};
    collections.forEach(refinementValues, function (value) {
        var category = catalogMgr.getCategory(value.value);
        mappedList[value.value] = new Model(
            productSearch,
            refinementDefinition,
            category,
            productSearch.categoryID === value.value);
        mappedList[value.value].parent = category.parent.ID;
    });

    Object.keys(mappedList).forEach(function (key) {
        var category = mappedList[key];
        if (category.parent !== "root") {
            if (mappedList[category.parent]) {
                mappedList[category.parent].subCategories.push(category);
            }
        } else {
            tree.push(category);
        }
    });
    return tree;
}

/**
 * Retrieve refinement values based on refinement type
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - Product search object
 * @param {dw.catalog.ProductSearchRefinementDefinition} refinementDefinition - Refinement
 *     definition for which we wish to retrieve refinement values for
 * @param {dw.util.Collection.<dw.catalog.ProductSearchRefinementValue>} refinementValues -
 *     Collection of refinement values
 * @return {Array} - List of refinement values
 */
function get(productSearch, refinementDefinition, refinementValues) {
    var ArrayList = require("dw/util/ArrayList");
    var Model = getAttributeRefinementValueModel(refinementDefinition);

    if (refinementDefinition.categoryRefinement) {
        if (productSearch.categorySearch) {
            // return only current category, direct children and direct parent
            return createCategorySearchRefinement(productSearch, refinementDefinition, Model);
        }
        return createProductSearchRefinement(
            productSearch,
            refinementDefinition,
            refinementValues,
            Model);
    }

    //Filter the category refinement value list based on the main category's immediate subcategories
    if (refinementDefinition.attributeID == "assignedCategoryIds") {
        var onlineSubCategories = productSearch.category.getOnlineSubCategories();
        var subcategoryIDs = collections.map(onlineSubCategories, function (subcat) {
            return subcat.ID;
        });
        subcategoryIDs = new ArrayList(subcategoryIDs);
        var result = new ArrayList();

        //filter all the category refinements based on the subcategories of the category
        refinementValues.toArray().forEach(function (refinementValue) {
            if (subcategoryIDs.contains(refinementValue.value)) {
                result.add(refinementValue);
            }
        });
        refinementValues = result;
    }

    return collections.map(refinementValues, function (value) {
        return new Model(productSearch, refinementDefinition, value);
    });
}

module.exports = {
    get: get
};
