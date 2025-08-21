"use strict";

var collections = require("*/cartridge/scripts/util/collections");
var URLUtils = require("dw/web/URLUtils");
var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
var mLink = preferenceHelper.getBrandValueFromJson("mLinkTracking");

/**
 * Get category url
 * @param {dw.catalog.Category} category - Current category
 * @returns {string} - Url of the category
 */
function getCategoryUrl(category) {
    return category.custom && "alternativeUrl" in category.custom && category.custom.alternativeUrl
        ? (category.custom.alternativeUrl.toString()).replace(/&amp;/g, "&")
        : URLUtils.url("Search-Show", "cgid", category.getID()).toString();
}

/**
 * Converts a given category from dw.catalog.Category to plain object
 * @param {dw.catalog.Category} category - A single category
 * @param {Number} categoryLevel - Category level(L1, L2, L3) in the catalog
 * @returns {Object} plain object that represents a category
 */
function categoryToObject(category, categoryLevel) {
    if (!category.custom || !category.custom.showInMenu) {
        return null;
    }
    var result = {
        name: category.getDisplayName(),
        url: (categoryLevel === 1) ? getCategoryUrl(category) + mLink + (category.custom ? category.custom.gapIncCategoryName : "") : getCategoryUrl(category),
        id: category.ID
    };

    result.isSaleCategory = category.custom.isSaleCategory;
    result.disableClickOnCategory = category.custom.disableClickOnCategory;
    result.defaultCategoryAccordionClose = category.custom.defaultCategoryAccordionClose;

    if (categoryLevel < 3) {//allows only upto level 2 categories to search for subcategories. Only Level 1,2 and 3 categories should be displayed on the megamenu.
        var subCategories = category.hasOnlineSubCategories() ?
            category.getOnlineSubCategories() : null;

        if (subCategories) {
            collections.forEach(subCategories, function (subcategory) {
                var converted = null;
                if (subcategory.hasOnlineSubCategories() || subcategory.hasOnlineProducts()) {
                    converted = categoryToObject(subcategory, categoryLevel + 1);
                }
                if (converted) {
                    if (!result.subCategories) {
                        result.subCategories = [];
                    }
                    result.subCategories.push(converted);
                }
            });

            if (result.subCategories) {
                result.complexSubCategories = result.subCategories.some(function (item) {
                    return !!item.subCategories;
                });
            }
        }
    }

    return result;
}


/**
 * Represents a single category with all of it's children
 * @param {dw.util.ArrayList<dw.catalog.Category>} items - Top level categories
 * @constructor
 */
function categories(items) {
    this.categories = [];
    collections.forEach(items, function (item) {
        if (item.custom && item.custom.showInMenu &&
                (item.hasOnlineSubCategories() || item.hasOnlineProducts())) {
            this.categories.push(categoryToObject(item, 1)); //level 1(top level) category
        }
    }, this);
}

module.exports = categories;
