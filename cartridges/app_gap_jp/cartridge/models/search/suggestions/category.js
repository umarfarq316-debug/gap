'use strict';

var URLUtils = require('dw/web/URLUtils');
var endpoint = 'Search-Show';
 var catalogMgr = require("dw/catalog/CatalogMgr");

/**
 * @constructor
 * @classdesc CategorySuggestions class
 *
 * @param {dw.suggest.SuggestModel} suggestions - Suggest Model
 * @param {number} maxItems - Maximum number of categories to retrieve
 */
function CategorySuggestions(suggestions, maxItems) {
    this.categories = [];

    if (!suggestions.categorySuggestions) {
        this.available = false;
        return;
    }

    var categorySuggestions = suggestions.categorySuggestions;
    var iter = categorySuggestions.suggestedCategories;

    for (var i = 0; i < maxItems; i++) {
        var category = null;

        if (iter.hasNext()) {
            category = iter.next().category;
            var currentCategory = category;
            var level2Category = null;
            var level3Category = null;
            while (currentCategory.parent && currentCategory.parent.ID) {
                level2Category = currentCategory;
                currentCategory = catalogMgr.getCategory(currentCategory.parent.ID);
                if (currentCategory.topLevel || !currentCategory.topLevel === "true") {
                    break;
                } else {
                    level3Category = level2Category;
                }
            }
            if (level3Category && level3Category.custom && level3Category.custom.showInMenu) {
                this.available = categorySuggestions.hasSuggestions();
                this.categories.push({
                    name: level3Category.displayName,
                    imageUrl: level3Category.image ? level3Category.image.url : '',
                    url: URLUtils.url(endpoint, 'cgid', level3Category.ID),
                    parentID: level3Category.parent.ID,
                    parentCategoryName: level2Category ? level2Category.displayName || level2Category.ID :  "",
                    parentName: level3Category.parent.displayName ? level3Category.parent.displayName : ""
                });
            }
        }
    }
}

module.exports = CategorySuggestions;
