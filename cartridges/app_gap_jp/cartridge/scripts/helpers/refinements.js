"use strict";
/*global request*/

/**
 * @module refinements.js
 * Helper module for search refinements.
 */

module.exports = {
    /**
     * @method isResetLinkVisible
     * @description Returns a boolean indicating if the clear filter button should be visible.
     * @param {Object} productSearch
     * @param {URL || String} clearFilterUrl
     * @returns {Boolean}
     */
    isResetLinkVisible: function (productSearch, resetUrl) {
        // checks if no search hit found, if so, the link is visible
        if (productSearch.count == 0) {
            return true;
        }

        var urlHelper = require("./url");
        var selectedRefinements = this.getSelectedRefinements(productSearch.refinements);
        var selectedCategoryID = urlHelper.getQueryVal(request.httpQueryString, "cgid");
        var currentCategoryID = urlHelper.getQueryVal(resetUrl, "cgid");
        var searchTerm = urlHelper.getQueryVal(resetUrl, "q");

        //The reset link button is visible or hidden, depending on the following conditions:
        //1. If there is no refinement selected, the button is not visible.
        //2. If there is one refinement selected, the button is visible if the refinement is not a category or not the category that user is on.
        //3. If there are more than one refinement selected, the button is visible.
        switch (selectedRefinements.length) {
            case 0:
                return false;
            case 1:
                return (!empty(searchTerm) && !empty(selectedCategoryID))
                    || (productSearch.iCategorySearch && currentCategoryID != selectedCategoryID);
            default:
                return true;
        }
    },
    /**
     * @method getSelectedSizes
     * @description Returns the selected size refinements for the current search.
     * @param {Object} refinement
     * @return {ArrayList} - List of selected size Refinements
     */
    getSelectedSizes: function (refinement) {
        var ArrayList = require("dw/util/ArrayList");
        var selectedSizeValues = new ArrayList();
        refinement.values.filter(function (item) {
            item.refinementCategories.filter(function (sizeRefinementCategory) {
                var selectedValue = sizeRefinementCategory.refinementValues.filter(function (refinementValue) {
                    return refinementValue.selected;
                });
                selectedSizeValues.add(selectedValue);
            });
        });
        return selectedSizeValues;
    },
    /**
     * @method getSelectedRefinements
     * @description Returns the selected refinements for the current search.
     * @param {Array.<CategoryRefinementValue|AttributeRefinementValue|PriceRefinementValue>} refinements
     * @return {Array} - List of selected Refinements
     */
    getSelectedRefinements: function (refinements) {
        var selectedRefinements = [];
        var selectedValues = [];

        for (var refinement of refinements) {
            if (refinement.isCategoryRefinement) {
                this.getSelectedRefinementsForCategories(refinement.values, selectedRefinements);
            } else {
                if (refinement.isSizeValueRefinement) {
                    // get selected size values for size value refinement
                    selectedValues = this.getSelectedSizes(refinement);
                } else {
                    selectedValues = refinement.values.filter(function (value) { return value.selected; });
                }

                if (selectedValues.length) {
                    selectedRefinements.push.apply(selectedRefinements, selectedValues);
                }
            }
        }

        return selectedRefinements;
    },
    /**
     * @method getSelectedRefinementsForCategories
     * @description Finds the selected category refinements and adds to the selectedRefinements array.
     * @param {Object} refinementValues
     */
    getSelectedRefinementsForCategories: function (refinementValues, selectedRefinements) {
        for (var refinementValue of refinementValues) {
            this.getSelectedRefinementsForSubCategory(refinementValue, selectedRefinements);
        }
    },
    /**
     * @method getSelectedRefinementsForSubCategory
     * @description Recursively checks all subcategories and finds the active refined category.
     * @param {Object} refinementValue
     */
    getSelectedRefinementsForSubCategory: function (refinementValue, selectedRefinements) {
        if (refinementValue.selected) {
            var Resource = require("dw/web/Resource");
            var excludedRootCategories = [Resource.msg("global.brand.gap", "common", null), Resource.msg("global.brand.bananarepublic", "common", null)];
            if (refinementValue.type == "category" && excludedRootCategories.indexOf(refinementValue.id) == -1) {
                // excluding refinement value of root categories from selected filters
                selectedRefinements.push(refinementValue);
            }
            
        } else if (!empty(refinementValue.subCategories)) {
            this.getSelectedRefinementsForCategories(refinementValue.subCategories, selectedRefinements);
        }
    }
};
