"use strict";

var collections = require("*/cartridge/scripts/util/collections");

/**
 * @constructor
 * @classdesc Returns images for a given product
 * @param {dw.catalog.Product} product - product to return images for
 * @param {Object} imageConfig - configuration object with image types
 */
function Images(product, imageConfig) {
    imageConfig.types.forEach(function (type) {
        var images;
        var result = {};

        //This condition is to fetch alternate images of PDP, which are hi-res
        if (type === "hi-res") {
            var productHelper = require("*/cartridge/scripts/helpers/productHelpers");
            images = productHelper.getAllImages(product, type);
        } else {
            images = product.getImages(type);
        }

        if (imageConfig.quantity === "single") {
            var firstImage = collections.first(images);

            if (firstImage) {
                result = [{
                    alt: firstImage.alt,
                    url: firstImage.URL.toString(),
                    title: firstImage.title,
                    index: "0",
                    absURL: firstImage.absURL.toString()
                }];
            }
        } else {
            result = collections.map(images, function (image, index) {
                return {
                    alt: image.alt,
                    url: image.URL.toString(),
                    index: index.toString(),
                    title: image.title,
                    absURL: image.absURL.toString()
                };
            });
        }
        this[type] = result;
    }, this);
}

module.exports = Images;
