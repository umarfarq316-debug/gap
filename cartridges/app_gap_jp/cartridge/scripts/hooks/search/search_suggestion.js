"use strict";

var CategoryMgr = require("dw/catalog/CatalogMgr");
var collections = require("*/cartridge/scripts/util/collections");
var Status = require("dw/system/Status");
var URLUtils = require("dw/web/URLUtils");
var ProductFactory = require("*/cartridge/scripts/factories/product");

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
        if (doc && doc.categorySuggestions && doc.categorySuggestions.categories) {
            var allowedCategories = ["5643", "5063", "84528", "84567"];
            // Convert categories ArrayList to a native array
            var categoriesArray = toArray(doc.categorySuggestions.categories);
        
            // Create a new array with enriched category objects
            var enrichedCategories = categoriesArray.map(function (category) {
                var mainCategory = CategoryMgr.getCategory(category.id);
                var parentCategory = null;
                var grandParentCategory = null;
        
                if (mainCategory) {
                    parentCategory = mainCategory.parent; // Get parent category
                    grandParentCategory = parentCategory ? parentCategory.parent : null; // Get grandparent category
        
                    // Exclude if grandparent is "br"
                    if (!(grandParentCategory && grandParentCategory.ID === "br") &&
                        !(grandParentCategory && grandParentCategory.parent && grandParentCategory.parent.ID === "br")) {
                        return {
                            id: category.id,
                            name: category.name,
                            link: category.link,
                            parent_category_name: category.parent_category_name, // Existing parent category name
                            c_parent_category_Id: parentCategory ? parentCategory.ID : null, // Parent category ID
                            c_grand_parent_category_name: (grandParentCategory && grandParentCategory.ID === "gap") ? null : grandParentCategory.displayName, // Grandparent category name
                            c_grand_parent_category_Id: (grandParentCategory && grandParentCategory.ID === "gap") ? null : grandParentCategory.ID // Grandparent category ID
                        };
                    }
                }
        
                return null;

            }).filter(function (category) {
                return category !== null;
            });
            doc.categorySuggestions.categories = enrichedCategories.filter(function (cat) {
                return (
                    allowedCategories.includes(cat.c_parent_category_Id) ||
                    allowedCategories.includes(cat.c_grand_parent_category_Id)
                );
            });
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
