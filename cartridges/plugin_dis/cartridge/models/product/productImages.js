"use strict";

var dis = require("~/cartridge/scripts/dis/dis");

/**
 * @constructor
 * @classdesc Returns images for a given product
 * @param {dw.catalog.Product} product - product to return images for
 * @param {Object} imageConfig - configuration object with image types
 */
function Images(product, imageConfig) {
    imageConfig.types.forEach(function (type) {
        var images = dis.getImages(product, type);
        var result = [];

        if (imageConfig.quantity === "single") {
            if (images.length > 0) {
                result = [
                    {
                        index: "0",
                        alt: images[0].getAlt(),
                        title: images[0].getTitle(),
                        url: images[0].getURL(),
                        absURL: images[0].getAbsURL(),
                    },
                ];
            }
        } else {
            result = images.map(function (image, index) {
                return {
                    index: index.toString(),
                    alt: image.getAlt(),
                    title: image.getTitle(),
                    url: image.getURL(),
                    absURL: image.getAbsURL(),
                };
            });
        }
        this[type] = result;
    }, this);
}

module.exports = Images;
