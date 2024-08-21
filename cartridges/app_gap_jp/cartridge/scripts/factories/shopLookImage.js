'use strict';

var ProductMgr = require('dw/catalog/ProductMgr');
var productHelper = require('*/cartridge/scripts/helpers/productHelpers');
var shopLookImageFullProduct = require('*/cartridge/models/product/shopLookImgFullPrd');
var Site = require("dw/system/Site");

module.exports = {
    get: function (params) {
        var productId = params.pid;
        var product = Object.create(null);
        var apiProduct = ProductMgr.getProduct(productId);
        if (apiProduct === null) {
            return product;
        }

        var options = null;

        options = productHelper.getConfig(apiProduct, params);
        product = shopLookImageFullProduct(product, options.apiProduct, options);

        var images = product.images ? product.images["hi-res"] : [];

        return images[0];
    }
};
