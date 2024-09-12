"use strict";

var ProductMgr = require("dw/catalog/ProductMgr");
var productHelper = require("*/cartridge/scripts/helpers/productHelpers");
var storeFullProduct = require("*/cartridge/scripts/store/storeFullProduct");

module.exports = {
    get: function (params) {
        var productId = params.pid;
        var product = Object.create(null);
        var apiProduct = ProductMgr.getProduct(productId);
        if (apiProduct === null) {
            return product;
        }
        var options = productHelper.getConfig(apiProduct, params);
        product = storeFullProduct(product, options.apiProduct, options);                
        return product;
    }
};
