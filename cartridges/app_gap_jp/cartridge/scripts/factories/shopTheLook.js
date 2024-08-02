
"use strict";

var ProductMgr = require("dw/catalog/ProductMgr");
var productHelper = require("*/cartridge/scripts/helpers/productHelpers");
var shopLookFullProduct = require("*/cartridge/models/product/shopLookFullProduct");

module.exports = {
    get: function (params) {
        var productId = params.pid;
        var product = Object.create(null);
        var apiProduct = ProductMgr.getProduct(productId);
        if (apiProduct === null) {
            return product;
        }
        var options = productHelper.getConfig(apiProduct, params);
        product = shopLookFullProduct(product, options.apiProduct, options);                
        return product;
    }
};