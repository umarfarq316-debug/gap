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
            // Convert categories ArrayList to a native array
            var categoriesArray = toArray(doc.categorySuggestions.categories);

            // Create a new array with enriched category objects
            var enrichedCategories = categoriesArray.map(function (category) {
                var mainCategory = CategoryMgr.getCategory(category.id);

                // Initialize parent and grandparent fields
                var parentCategory = null;
                var grandParentCategory = null;

                if (mainCategory) {
                    parentCategory = mainCategory.parent; // Get parent category
                    grandParentCategory = parentCategory ? parentCategory.parent : null; // Get grandparent category

                    // Skip the root category (e.g., "gap" or "br")
                    if ((grandParentCategory && grandParentCategory.ID === "gap") || (grandParentCategory && grandParentCategory.ID ==="br")) {
                        grandParentCategory = null;
                    }
                }

                return {
                    id: category.id,
                    name: category.name,
                    link: category.link,
                    parent_category_name: category.parent_category_name, // Existing parent category name
                    c_parent_category_Id: parentCategory ? parentCategory.ID : null, // Parent category ID
                    c_grand_parent_category_name: grandParentCategory ? grandParentCategory.displayName : null, // Grandparent category name
                    c_grand_parent_category_Id: grandParentCategory ? grandParentCategory.ID : null, // Grandparent category ID
                };
            });

            // Replace the original categories with the enriched version
            doc.categorySuggestions.categories = enrichedCategories;
        }

        if (doc && doc.productSuggestions && doc.productSuggestions.products) {
            var productsArray = toArray(doc.productSuggestions.products);
            var products = productsArray.map(function (product) {
                var prod = ProductFactory.get({pid:product.productId});

                return {
                    currency: product.currency,
                    link: product.link,
                    price: product.price,
                    product_id: product.productId,
                    product_name: product.productName,
                    c_web_link_url: URLUtils.https("Product-Show", "pid", product.productId).toString(),
                    c_product_image: prod.images["hi-res"][0].url
                };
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
