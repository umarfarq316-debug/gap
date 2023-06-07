"use strict";

var ATTRIBUTE_NAME = "color";
var collections = require("*/cartridge/scripts/util/collections");
var URLUtils = require("dw/web/URLUtils");

module.exports = function (object, hit) {
    Object.defineProperty(object, "variationAttributes", {
        enumerable: true,
        value: (function () {
            var colors = hit.getRepresentedVariationValues(ATTRIBUTE_NAME);
            var prodVariation = hit.product.getVariationModel();
            var orderable = hit.product.variationModel.hasOrderableVariants(prodVariation.productVariationAttributes[0], colors[0]);
            return [{
                attributeId: "color",
                id: "color",
                swatchable: true,
                values: collections.map(colors, function (color) {
                    var apiImage = color.getImage("swatch", 0);
                    if (!apiImage) {
                        return {};
                    }
                    var prodImage = color.getImage("hi-res", 0);
                    return {
                        id: color.ID,
                        description: color.description,
                        displayValue: color.displayValue,
                        value: color.value,
                        orderable: orderable,
                        selectable: true,
                        selected: true,
                        images: {
                            swatch: [{
                                alt: apiImage.alt,
                                url: apiImage.URL.toString(),
                                title: apiImage.title
                            }],
                            hires: [{
                                alt: prodImage.alt,
                                url: prodImage.URL.toString(),
                                title: prodImage.title
                            }]
                        },
                        url: URLUtils.url(
                            "Product-Show",
                            "pid",
                            hit.productID,
                            "dwvar_" + hit.productID + "_color",
                            color.value
                        ).toString()
                    };
                })
            }];
        }())
    });
};
