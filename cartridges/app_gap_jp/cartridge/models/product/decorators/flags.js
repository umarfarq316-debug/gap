"use strict";

/**
 * @module flags.js
 * @description This module contains the flags decorator for the product model.
 * */

//API includes
var Resource = require("dw/web/Resource");

// Read custom attribute from the product
function getCustomAttribute(product, attr) {
    if (!empty(product.custom) && product.custom.hasOwnProperty(attr)) { //eslint-disable-line
        return product.custom[attr];
    }
    return null;
}

/**
 * Gets the flag position from unassigned values, if no value set in product
 *
 * @param {Array} assignedPositions
 * @param {Number} totalFlags
 * @param {Number} currentIndex
 * @returns {Number}
 */
function getUnassignedPosition(assignedPositions, totalFlags, currentIndex) {
    //check if position already assigned to a flag, if so, then finds the unprocessed value and return it
    if (assignedPositions.indexOf("" + currentIndex) != -1) {
        var newPosition;
        for (var j = 0; j < totalFlags; j++) {
            if (assignedPositions.indexOf("" + j) == -1) {
                newPosition = j;
                break;
            }
        }

        return newPosition;
    }

    return currentIndex;
}

// Helper function to get the marketing flags and organize them by the position number
function getMarketingFlags(product) {
    var LinkedHashSet = require("dw/util/LinkedHashSet");
    var flags = new LinkedHashSet();
    var flagValues = getCustomAttribute(product, "gapIncMarketingFlags");
    var displayPositions = getCustomAttribute(product, "gapIncMarketingFlagPositionNumber");
    var colorConfig = getCustomAttribute(product, "gapIncMarketingFlagColors");
    var borderColorConfig = getCustomAttribute(product, "gapIncMarketingFlagBorderColors");

    if (flagValues !== null) {
        var assignedPositions = [];
        for (var i= 0; i < flagValues.length; i++) {

            // Get current flag position from product attribute, if no value set then get it from unassigned position
            var position = displayPositions != null && !empty(displayPositions[i])
                ? displayPositions[i] -1 : getUnassignedPosition(assignedPositions, flagValues.length, i);

            // Get flag value for the configured position
            var flagValue = flagValues[position];

            // Get color value to style the flag from product attribute or fallback to default color code if no color configured
            var textColor = colorConfig != null && !empty(colorConfig[position])
                ? colorConfig[position] : Resource.msg("product.flag.color.default", "product", null);

            // Get border color value to style the flag from product attribute or fallback to flag text color code if no color configured
            var borderColor = borderColorConfig != null && !empty(borderColorConfig[position])
                ? borderColorConfig[position] : textColor;

            flags.add({
                value: flagValue,
                color: textColor,
                borderColor : borderColor == "none" ?
                    Resource.msg("product.flag.border.transparent", "product", null) : borderColor
            });

            assignedPositions.push("" + position);
        }
    }

    return flags;
}

module.exports = function (object, apiProduct) {
    // Add the marketing flags to the product object
    Object.defineProperty(object, "marketingFlags", {
        enumerable: true,
        value: getMarketingFlags(apiProduct)
    });
};
