'use strict';

var URLUtils = require('dw/web/URLUtils');
var endpoint = 'Search-Show';
var catalogMgr = require('dw/catalog/CatalogMgr');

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

    for (var i = 0; i < maxItems && iter.hasNext(); i++) {
        var category = iter.next().category;
        var currentCategory = category;
        var level2Category = null;
        var level3Category = null;
        var level4Category = null;
        while (currentCategory.parent && currentCategory.parent.ID) {
            level2Category = currentCategory;
            currentCategory = catalogMgr.getCategory(currentCategory.parent.ID);
            if (currentCategory.topLevel === true || currentCategory.topLevel === 'true') {
                break;
            } else {
                level4Category = level3Category;
                level3Category = level2Category;
            }
        }

        if (level4Category && 
            level4Category.custom && 
            level4Category.custom.showInMenu && 
            level4Category.custom.showCategorySuggestion && 
            level4Category.onlineFlag &&
            (!level4Category.onlineFrom || new Date(level4Category.onlineFrom) <= new Date()) && 
            (!level4Category.onlineTo || new Date(level4Category.onlineTo) >= new Date())) { 
            
            this.available = categorySuggestions.hasSuggestions();
            this.categories.push({
                name: level4Category.displayName,
                imageUrl: level4Category.image ? level4Category.image.url : '',
                url: URLUtils.url(endpoint, 'cgid', level4Category.ID),
                parentID: level4Category.parent.ID,
                parentCategoryName: level3Category ? level3Category.displayName || level3Category.ID : '',
                parentName: level4Category.parent.displayName ? level4Category.parent.displayName : ''
            });
        }
    }
}

module.exports = CategorySuggestions;
