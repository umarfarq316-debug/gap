"use strict";

/**
 * @module gapTechSizeHelper.js
 * Helper module for gap tech size refinements
 */

var actionEndpoint = "Search-ShowAjax";
var StringUtils = require("dw/util/StringUtils");

/**
 * Generates the display message for selected size refinement value
 *
 * @param {Object} sizeRefinement - Object with properties related to size refinement
 * @return {string} - display value for selected size refinement
 */
function getDisplayValue(sizeRefinement) {
    return require("dw/web/Resource").msgf("label.size.refinement.selected.value", "search", null, sizeRefinement.refinementCategoryName, sizeRefinement.dimensionName, sizeRefinement.value);

}

/**
 * Forms URL for this size refinement value
 * @param {dw.catalog.ProductSearchModel} productSearch - ProductSearchModel instance
 * @param {String} id - Refinement attribute ID
 * @param {String} value - Raw DW refinement value
 * @param {Boolean} selected - Indicates whether this value has been selected
 * @param {Boolean} selectable - Indicates whether this value is selectable
 * @return {string} - URL to select/deselect a size refinement value
 */
function getUrl(productSearch, id, value, selected, selectable) {
    var url = "";

    if (selected) {
        url = productSearch.urlRelaxAttributeValue(actionEndpoint, id, value)
            .relative().toString();
    } else if (!selectable) {
        url = "#";
    } else {
        url = productSearch.urlRefineAttributeValue(actionEndpoint, id, value)
            .relative().toString();
    }

    return url;
}

/**
 * Retrieves the size refinement information from the gap size tech value (e.g 3b07aa86374dd9a3845e8e4fbf88d6e9|Bottoms|size|Regular|6/7|S)
 *
 * //e.g 3b07aa86374dd9a3845e8e4fbf88d6e9|Bottoms|size|Regular|6/7|S
 * {
 *      "id": "3b07aa86374dd9a3845e8e4fbf88d6e9",   // gapTechSizeRefinementIDsAttributeID value
 *      "refinementCategoryName": "Bottoms",        // refinementCategoryName - e.g Bottoms, tops, dresses, etc
 *      "dimensionName": "size",                    // dimensionName - e.g waist, size, length, etc
 *      "sizeVariantDescription": "Reqular",        // sizeVariantDescription - e.g regular, tall, petite, etc
 *      "value": "6/7",                             // size value - 6/7, 28, 29, 30,
 *      "subValue": "S",                            // size sub value - S
 *      "displayValue": "Bottoms (size) : XS",      // Display value for selected size refinement
 *      "selected":  "true",                        // Indicates whether this value has been selected
 *      "selectable": "true",                       // Indicates whether this value is selectable
 *      "url": "/on/demandware.store/Sites-ShopJP-Site/ja_JP/Search-ShowAjax?cgid=gap&prefn1=gapIncSizeFacetIds&prefv1=3b07aa86374dd9a3845e8e4fbf88d6e9"
 * }
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - ProductSearchModel instance
 * @param {dw.catalog.ProductSearchRefinementValue} refinementValue - Raw DW refinement value
 * @return {Object} - Object with properties related to size refinement (e.g refinementCategoryName, value, etc).
 */
function createSizeRefinement(productSearch, refinementValue) {
    var preferences = require("*/cartridge/config/preferences");
    var refinementAttributeID = preferences.gapTechSizeIDsAttrID;

    //e.g split out the value to get the attributes
    var splitValue = refinementValue.getValue().split("|");

    //e.g 3b07aa86374dd9a3845e8e4fbf88d6e9|Bottoms|size|Regular|6/7|S
    var sizeRefinement = {
        "id": splitValue[0], // e.g 3b07aa86374dd9a3845e8e4fbf88d6e9
        "refinementCategoryName": StringUtils.decodeString(splitValue[1], StringUtils.ENCODE_TYPE_HTML), // e.g Bottoms
        "dimensionName": splitValue[2], // e.g size
        "sizeVariantDescription": splitValue[3], // e.g Regular
        "value": splitValue[4], // e.g 6/7
        "subValue": splitValue[5] // e.g S
    };

    sizeRefinement.displayValue = getDisplayValue(sizeRefinement);
    sizeRefinement.selected = productSearch.isRefinedByAttributeValue(refinementAttributeID, sizeRefinement.id);
    sizeRefinement.url = getUrl(productSearch, refinementAttributeID, sizeRefinement.id, sizeRefinement.selected, true);
    sizeRefinement.selectable = refinementValue.hitCount > 0;

    return sizeRefinement;
}

/**
 * Grouping objects by a property to create size variant
 * @param {Array} objectArr - Object Array of variantSizes
 * @param {String} property1 - size variant description (e.g regular, tall, petite, silm etc.)
 * @return {Number} - Returns array after creating size variant
 */
function createSizeVariant(objectArr, property1) {
    return objectArr.reduce(function (returnArr, obj) {
        var key = obj[property1];

        // Find the matching size variant description
        if (!returnArr[key]) {
            returnArr[key] = [{
                "displayName": obj[property1],
                "type": "size",
                "refinementCategories": []
            }];
        }

        returnArr[key][0].refinementCategories.push(obj);
        return returnArr;
    }, {});
}

/**
 * Grouping objects by a property to create size category
 * @param {Array} objectArr - Object Array of refinementSizeCategories
 * @param {String} property1 - refinement category name (e.g Bottoms, tops, dresses, etc)
 * @param {String} property2 - dimension name (e.g waist, size, length, etc)
 * @return {Array} - Returns array after creating size category
 */
function createSizeCategory(objectArr, property1, property2) {
    return objectArr.reduce(function (returnArr, obj) {
        var key = obj[property1] + obj[property2];

        // Find the category that matches with refinementCategoryName and dimensionName
        if (!returnArr[key]) {
            returnArr[key] = [{
                "refinementCategoryName": obj[property1],
                "refinementCategorySecondaryName": obj[property2],
                "showRefinementCategorySecondaryName": true,
                "refinementValues": []
            }];
        }

        returnArr[key][0].refinementValues.push(obj);
        return returnArr;
    }, {});
}

module.exports = {
    createSizeRefinement: createSizeRefinement,
    createSizeCategory: createSizeCategory,
    createSizeVariant: createSizeVariant,
};
