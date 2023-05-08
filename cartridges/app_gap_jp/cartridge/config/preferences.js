"use strict";

/**
 * @config preferences.js
 * config file for preferences, parameters and initial settings
 */

var preferenceHelper = require("*/cartridge/scripts/helpers/preference");

module.exports = {
    maxOrderQty: preferenceHelper.getBrandValueFromJson("maxOrderQty").maxOrderQty,
    cartIconQtyThreshold: 99,
    defaultPageSize: preferenceHelper.getValue("defaultPageSize"),
    plpBackButtonOn: true,
    plpBackButtonLimit: 10,
    minTermLength: 1,
    imageSize: "hi-res",
    // search suggestions customization
    maxSuggestions: 5,
    maxProductSuggestions: 7,
    maxProductSuggestionsForDesktop: 6,
    maxProductSuggestionsForMobile: 4,
    // size refinements attribute Ids
    gapTechSizeIDsAttrID: preferenceHelper.getValue("gapTechSizeRefinementIDsAttributeID"),
    gapTechSizeValuesAttrID: preferenceHelper.getValue("gapTechSizeRefinementValuesAttributeID")
};
