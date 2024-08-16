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

        var carouselObjectList= [];
        var urlPrefix = Site.getCurrent().getCustomPreferenceValue("akamaiPrefix");
        var altered_Images = apiProduct && apiProduct.custom ? apiProduct.custom.orderOfImages : null;
    
        if (!empty(altered_Images)) {
            images = images.map(function (alternateImage, index) {
                return {
                    absURL: urlPrefix + altered_Images[index],
                    alt: alternateImage.alt,
                    index: alternateImage.index,
                    title: alternateImage.title,
                    url: urlPrefix + altered_Images[index]
                };
            });
        }
        carouselObjectList = images[0];
        return carouselObjectList;
    }
};
