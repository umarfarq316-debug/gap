"use strict";

/**
 * @module pdpUrl.js
 * @description This module contains the url to product details page
 * */

//API includes

module.exports = function (object, apiProduct) {
    var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
    var product = (apiProduct.isVariant() || apiProduct.isVariationGroup()) ? apiProduct.getMasterProduct() : apiProduct;
    var defaultSizeChart = preferenceHelper.getBrandValueFromJson("sizeGuideDefaultChart");
    var sizeChartID = require("*/cartridge/scripts/util/object").safeGet(product.custom, "sizeChartNumID") || defaultSizeChart;

    // Add the marketing flags to the product object
    Object.defineProperty(object, "sizeChartId", {
        enumerable: true,
        value: sizeChartID
    });
};
