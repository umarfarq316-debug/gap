"use strict";

var CategoryMgr = require("dw/catalog/CatalogMgr");
var collections = require("*/cartridge/scripts/util/collections");
var Status = require("dw/system/Status");
var URLUtils = require("dw/web/URLUtils");
var ProductFactory = require("*/cartridge/scripts/factories/product");
var SuggestModel = require("dw/suggest/SuggestModel");
var preference = require("*/cartridge/scripts/helpers/preference");

/**
 * Converts a dw.util.ArrayList to a native JavaScript array.
 *
 * @param {dw.util.ArrayList} arrayList - The ArrayList to convert
 * @returns {Array} - A native JavaScript array
 */
function toArray(arrayList) {
    var result = [];
    collections.forEach(arrayList, function (item) {
        result.push(item);
    });
    return result;
}

/**
 * Hook to modify the Search Suggestion API response.
 *
 * @param {Object} doc - The original API response
 * @returns {Object} - The modified response
 */
function modifyGETResponse(doc) {
    try {
        var suggestion =JSON.parse(preference.getValue("search_suggestion"));
    
        // Parse JSON from custom preference (stored as array of {source_id, destination_id})
        var idMapping = {};
        if (suggestion) {
            suggestion.forEach(function (item) {
                idMapping[item.source_id] = item.destination_id;
            });
        }
        
        if (doc && doc.categorySuggestions && doc.categorySuggestions.categories) {
            // Convert categories ArrayList to a native array
            var allowedCategories = ["5643", "5063", "84528", "84567", "6170"];
            var searchTerms = doc.query;
            var maxItems = 10;
            var suggestions;
            suggestions = new SuggestModel();
            suggestions.setFilteredByFolder(false);
            suggestions.setSearchPhrase(searchTerms);
            suggestions.setCategoryID("gap");
        
            if (!suggestions.categorySuggestions) {
                this.available = false;
                return;
            }
        
            var categories = [];
            var catSuggestions = suggestions.categorySuggestions;
            var iter = catSuggestions.suggestedCategories;
        
            for (var i = 0; i < maxItems && iter.hasNext(); i++) {
                var category = iter.next().category;
                var currentCategory = category;
                var level2Category = null;
                var level3Category = null;
                var level4Category = null;
        
                while (currentCategory.parent && currentCategory.parent.ID) {
                    level2Category = currentCategory;
                    currentCategory = CategoryMgr.getCategory(currentCategory.parent.ID);
                    if (currentCategory.topLevel === true || currentCategory.topLevel === "true") {
                        break;
                    } else {
                        level4Category = level3Category;
                        level3Category = level2Category;
                    }
                }
        
                if (level4Category && 
                    level4Category.custom && 
                    level4Category.custom.showCategorySuggestion && 
                    level4Category.custom.showInMenu &&
                    level4Category.online &&
                    (!level4Category.onlineFrom || new Date(level4Category.onlineFrom) <= new Date()) && 
                    (!level4Category.onlineTo || new Date(level4Category.onlineTo) >= new Date())) {
                    var mappedCategoryId = !empty(idMapping[level4Category.ID]) ? idMapping[level4Category.ID] : level4Category.ID;

                    var mappedCategory = !empty(mappedCategoryId) && mappedCategoryId !== level4Category.ID
                        ? CategoryMgr.getCategory(mappedCategoryId)
                        : level4Category;
                    
                    var parentCategory = !empty(mappedCategory) && !empty(mappedCategory.parent) ? mappedCategory.parent : null;
                    var grandParentCategory = !empty(parentCategory) && !empty(parentCategory.parent) ? parentCategory.parent : null;
                    
                    categories.push({
                        id: !empty(mappedCategoryId) ? mappedCategoryId : "",
                        c_name: !empty(mappedCategory) ? mappedCategory.displayName : "",
                        link: !empty(mappedCategoryId)
                            ? URLUtils.https("Search-Show", "cgid", mappedCategoryId)
                            : "",
                        c_parent_category_name: parentCategory ? parentCategory.displayName : "",
                        c_parent_category_Id: parentCategory ? parentCategory.ID : "",
                        c_grand_parent_category_name:
                            grandParentCategory && grandParentCategory.ID === "gap" ? null : grandParentCategory.displayName, // Grandparent category name
                        c_grand_parent_category_Id:
                            grandParentCategory && grandParentCategory.ID === "gap" ? null : grandParentCategory.ID, // Grandparent category ID
                    });
                }
            }
        
            // Filter categories based on allowed category IDs for parent and grandparent
            doc.categorySuggestions.categories = categories.filter(function (cat) {
                return (
                    allowedCategories.includes(cat.c_parent_category_Id) ||
                    allowedCategories.includes(cat.c_grand_parent_category_Id)
                );
            });
        
            // Replace the original categories with the filtered version
            if (doc.categorySuggestions.categories.length === 0) {
                doc.categorySuggestions.categories = [];
            }
        }

        if (doc && doc.productSuggestions && doc.productSuggestions.products) {
            var productsArray = toArray(doc.productSuggestions.products);
            var products = productsArray.map(function (product) {
                var prod = ProductFactory.get({pid:product.productId});
                if (prod && prod.brand !== "br") { 
                    return {
                        currency: product.currency,
                        link: product.link,
                        price: product.price,
                        product_id: product.productId,
                        product_name: product.productName,
                        c_web_link_url: URLUtils.https("Product-Show", "pid", product.productId).toString(),
                        c_product_image: prod.images["hi-res"][0].url
                    };
                } 
                return null; 
            }).filter(function (product) {
                return product !== null;
            });
            doc.productSuggestions.products = products;
        }

        return new Status(Status.OK);
    } catch (e) {
        var Logger = require("dw/system/Logger");
        Logger.error("Error in search suggestion hook: " + e.message);

        return doc;
    }
}

module.exports = {
    modifyGETResponse: modifyGETResponse
};
