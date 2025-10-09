
"use strict";

var ProductMgr = require("dw/catalog/ProductMgr");
var productHelper = require("*/cartridge/scripts/helpers/productHelpers");
var shopLookFullProduct = require("*/cartridge/models/product/shopLookFullProduct");
var preferences = require("*/cartridge/scripts/helpers/preference");

module.exports = {
    get: function (params) {
        var productId = params.pid;
        var product = Object.create(null);
        var apiProduct = ProductMgr.getProduct(productId);
        if (apiProduct === null) {
            return null;
        }
        var options = productHelper.getConfig(apiProduct, params);
        product = shopLookFullProduct(product, options.apiProduct, options);                
        if (product === null) {
            return null;
        }
        var urlPrefix = preferences.getValue("akamaiPrefix");
        var images = product.images ? product.images["hi-res"] : [];
        var mainImage = [];
        var altered_Images = apiProduct && apiProduct.custom ? apiProduct.custom.orderOfImages : null;
    
        if (!empty(altered_Images)) {
            mainImage = images.map(function (alternateImage, index) {
                return {
                    absURL: urlPrefix + altered_Images[index],
                    alt: alternateImage.alt,
                    index: alternateImage.index,
                    title: alternateImage.title,
                    url: urlPrefix + altered_Images[index],
                    pid: product.id,
                };
            });
        }
        product.images = images;
        return {
            product: product,
            mainImage: mainImage.length > 0 ? mainImage : images
        }
    }
};