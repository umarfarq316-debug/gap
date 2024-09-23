"use strict";

var collections = require("*/cartridge/scripts/util/collections");
var URLUtils = require("dw/web/URLUtils");
var Resource = require("dw/web/Resource");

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
            images = productHelper.getShopLookImages(product, type);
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

        // Default image for the product is added if image of particular type is not configured
        if (Object.keys(result).length === 0 && (type == "hi-res" || type == "small")) {
            var productModel =  typeof product.master === "object" ? product.master : product;

            if ("brand" in productModel) {
                var brand = productModel.brand == Resource.msg("global.brand.gap", "common", null) ? "GP":"BR";

                result = [{
                    alt: "name" in productModel ? productModel.name : "",
                    url: URLUtils.staticURL("/images/product/" + (brand) + ".svg").toString(),
                    title: "name" in productModel ? productModel.name : "",
                    index: "0"
                }];
            }
        }

        this[type] = result;
    }, this);
}

module.exports = Images;
