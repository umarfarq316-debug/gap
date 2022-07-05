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

// Helper function to get the marketing flags
function getMarketingFlags(product) {
    var LinkedHashSet = require("dw/util/LinkedHashSet");
    var flags = new LinkedHashSet();
    var flagValues = getCustomAttribute(product, "marketingFlags");
    var displayPositions = getCustomAttribute(product, "marketingFlagsPosition");
    var colorConfig = getCustomAttribute(product, "marketingFlagColors");

    if (flagValues !== null) {
        for (var i= 0; i < flagValues.length; i++) {
            var flag = {};

            // Get current flag position from Custom attribute or fallback to the current iteration
            var position = displayPositions != null && !empty(displayPositions[i]) ? displayPositions[i] : i;

            // Get flag value for the configured position
            flag.value = flagValues[position];

            // Get color value to style the flag from product attribute or fallback to default color code if no color configured
            flag.color = colorConfig != null && !empty(colorConfig[position])
                ? colorConfig[position] : Resource.msg("product.flag.color.default", "product", null);

            flags.add(flag);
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
