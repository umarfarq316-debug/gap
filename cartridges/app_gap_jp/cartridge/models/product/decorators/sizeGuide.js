"use strict";

/**
 * @module pdpUrl.js
 * @description This module contains the url to product details page
 * */

//API includes

module.exports = function (object, apiProduct) {
    var product = (apiProduct.isVariant() || apiProduct.isVariationGroup()) ? apiProduct.getMasterProduct() : apiProduct;
    var sizeChartID = product.custom.sizeChartNumID || "";

    // Add the marketing flags to the product object
    Object.defineProperty(object, "sizeChartId", {
        enumerable: true,
        value: sizeChartID
    });
};
