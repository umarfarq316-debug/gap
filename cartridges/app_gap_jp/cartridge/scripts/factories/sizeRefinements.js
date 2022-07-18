"use strict";

/**
 * Retrieve size refinement values based on refinement type
 *
 * Build the object to return, we're basically building a display model here
 * this object should encapsulate everything needed to run the display
 *
 * sample object
 *
 * var obj = [
 * 	{
 * 		"displayName": "Regular", //sizeVariantDescription
 * 		"refinementCategories": [
 * 			{
 * 				"refinementCategoryName":"Bottoms"          // refinementCategoryName
 * 				"refinementCategorySecondaryName":"waist"   // dimensionName
 * 				"refinementValues" : [
 * 					{
 * 						"url": refineURL
 * 						"value": sizeRefValueOne                           // "UK 7.5/EU 41" or "S" or "6"
 * 						"displayValue": "Bottoms (size) : XS"              // for displaying the selected filter
 *                      "selected":  "true"                                // true or false
 *                      "id": "3b07aa86374dd9a3845e8e4fbf88d6e9"           // gapTechSizeRefinementIDsAttributeID value
 * 					}
 * 				],
 * 			},
 * 			{ ... }
 * 		],
 * 	},
 * 	{ ... },
 * ]
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - Product search object
 * @param {dw.catalog.ProductSearchRefinementDefinition} refinementDefinition - Refinement
 *     definition for which we wish to retrieve refinement values for
 * @param {dw.util.Collection.<dw.catalog.ProductSearchRefinementValue>} refinementValues -
 *     Collection of refinement values
 * @return {Array} - List of refinement values
 */
function get(productSearch, refinementDefinition, refinementValues) {
    var collections = require("*/cartridge/scripts/util/collections");
    var gapTechSizeHelper = require("*/cartridge/scripts/helpers/gapTechSizeHelper");

    var sizeRefinementsValues = [],
        gapTechSizeValues;

    if (refinementValues) {
        // create sizeRefinements with data
        gapTechSizeValues = collections.map(refinementValues, function (gapTechSizeValue) {
            // create size refinement object from gapTechSizeValue
            return gapTechSizeHelper.createSizeRefinement(productSearch, gapTechSizeValue);
        });

        // Reduce by group based on variantDescription as key to gapTechSizeValuesArray array e.g Regular, Natural
        var variantSizes = gapTechSizeHelper.createSizeVariant(gapTechSizeValues, "sizeVariantDescription");

        // Map to create new array for sizeRefinementValues to display
        sizeRefinementsValues = Object.keys(variantSizes)
            .map(function (key) {
                var container = {};
                var sizeVariant = variantSizes[key][0];
                container.displayName = sizeVariant.displayName;
                container.type = sizeVariant.type;

                // Reduce by group based on Category as key to refinementCategories array (e.g bottoms(waist), tops, dresses, etc.)
                var refinementSizeCategories = gapTechSizeHelper.createSizeCategory(sizeVariant.refinementCategories, "refinementCategoryName", "dimensionName");

                // Map to create new array for refinementSizeCategories
                refinementSizeCategories = Object.keys(refinementSizeCategories)
                    .map(function (refinementSizeCategory) {
                        return refinementSizeCategories[refinementSizeCategory][0];
                    });

                container.refinementCategories = refinementSizeCategories;
                return container;
            });
    }

    return sizeRefinementsValues;
}

module.exports = {
    get: get
};
