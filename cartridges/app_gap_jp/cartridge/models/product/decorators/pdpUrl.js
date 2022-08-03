"use strict";

/**
 * @module pdpUrl.js
 * @description This module contains the url to product details page
 * */

//API includes
var URLUtils = require("dw/web/URLUtils");

module.exports = function (object, apiProduct) {
    // Add the marketing flags to the product object
    Object.defineProperty(object, "pdpUrl", {
        enumerable: true,
        value: URLUtils.url("Product-Show", "pid", apiProduct.ID).toString()
    });
};
