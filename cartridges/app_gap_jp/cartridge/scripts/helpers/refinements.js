"use strict";

/**
 * @module refinements.js
 * Helper module for search refinements.
 */

module.exports = {
    /**
     * @method isResetLinkVisible
     * @description Returns a boolean indicating if the clear filter button should be visible.
     * @param {Array.<CategoryRefinementValue|AttributeRefinementValue|PriceRefinementValue>} refinements
     * @param {URL || String} clearFilterUrl
     * @returns {Boolean}
     */
    isResetLinkVisible: function (productSearch, resetUrl) {
        var urlHelper = require("./url");
        var selectedRefinements = this.getSelectedRefinements(productSearch.refinements);
        var currentCategoryID = urlHelper.getQueryVal(resetUrl, "cgid");
        var isVisible = true; // Default to true. the reset link should be visible, if there are no hits and there is no refinement available.

        //checks if there is only one refinement selected and it is based on category, if it is current PLP category, then the reset link is not visible
        //if there is more than one refinement selected, then the reset link is visible
        if (productSearch.isCategorySearch && selectedRefinements.length == 1 && selectedRefinements[0].type === "category") {
            isVisible = currentCategoryID != productSearch.category.id;
        }

        return isVisible;
    },
    /**
     * @method getSelectedRefinements
     * @description Returns the selected refinements for the current search.
     * @param {Array.<CategoryRefinementValue|AttributeRefinementValue|PriceRefinementValue>} refinements
     * @return {Array} - List of selected Refinements
     */
    getSelectedRefinements: function (refinements) {
        var selectedRefinements = [];

        for (var refinement of refinements) {
            if (refinement.isCategoryRefinement) {
                this.getSelectedRefinementsForCategories(refinement.values, selectedRefinements);
            } else {
                var selectedValues = refinement.values.filter(function (value) { return value.selected; });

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
            selectedRefinements.push(refinementValue);
        } else if (!empty(refinementValue.subCategories)) {
            this.getSelectedRefinementsForCategories(refinementValue.subCategories, selectedRefinements);
        }
    }
};
