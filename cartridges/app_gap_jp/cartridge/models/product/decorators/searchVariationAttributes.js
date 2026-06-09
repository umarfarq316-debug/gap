"use strict";

var ATTRIBUTE_NAME = "color";
var collections = require("*/cartridge/scripts/util/collections");
var URLUtils = require("dw/web/URLUtils");

module.exports = function (object, hit) {
    Object.defineProperty(object, "variationAttributes", {
        enumerable: true,
        value: (function () {
            var searchText = request.httpParameterMap.searchText.stringValue;
            var tileColors = hit.getRepresentedVariationValues(ATTRIBUTE_NAME);
            var tileColor = tileColors[0];
            var prodVariation = hit.product.getVariationModel();
            var colorAttr = prodVariation.getProductVariationAttribute(ATTRIBUTE_NAME);
            var colors = prodVariation.getAllValues(colorAttr);
            var allColors = collections.map(colors, function (color) {
                if (color.ID !== tileColor.ID) {
                    var apiImage = color.getImage("swatch", 0);
                    if (!apiImage) {
                        return {};
                    }
                    var orderable = prodVariation.hasOrderableVariants(colorAttr, color);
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
                            color.value,
                            "q", searchText
                        ).toString(),
                        quickViewUrl: URLUtils.url(
                            "Product-ShowQuickView",
                            "pid",
                            hit.productID,
                            "dwvar_" + hit.productID + "_color",
                            color.value,
                            "q", searchText
                        ).toString(),
                        tileShowUrl: URLUtils.url(
                            "Tile-Show", "pid", color.value, "swatches", 
                            true, "ratings", true, "showQuickView", false,
                            "swatchShowOnRecommendation", false, "colorTile", true
                        ).toString()
                    };
                }
            });
            var tileApiImage = tileColor.getImage("swatch", 0);
            if (!tileApiImage) {
                tileApiImage = {
                    alt: "",
                    URL: {
                        toString: function () {
                            return "";
                        },
                    },
                    title: ""
                };
            }
            var tileOrderable = prodVariation.hasOrderableVariants(colorAttr, tileColor);
            var tileProdImage = tileColor.getImage("hi-res", 0);
            if (!tileProdImage) {
                tileProdImage = {
                    alt: "",
                    URL: {
                        toString: function () {
                            return "";
                        },
                    },
                    title: ""
                };
            }
            allColors.unshift({
                id: tileColor.ID,
                description: tileColor.description,
                displayValue: tileColor.displayValue,
                value: tileColor.value,
                orderable: tileOrderable,
                selectable: true,
                selected: true,
                images: {
                    swatch: [{
                        alt: tileApiImage.alt,
                        url: tileApiImage.URL.toString(),
                        title: tileApiImage.title
                    }],
                    hires: [{
                        alt: tileProdImage.alt,
                        url: tileProdImage.URL.toString(),
                        title: tileProdImage.title
                    }]
                },
                url: URLUtils.url(
                    "Product-Show",
                    "pid",
                    hit.productID,
                    "dwvar_" + hit.productID + "_color",
                    tileColor.value,
                    "q", searchText
                ).toString(),
                quickViewUrl: URLUtils.url(
                    "Product-ShowQuickView",
                    "pid",
                    hit.productID,
                    "dwvar_" + hit.productID + "_color",
                    tileColor.value,
                    "q", searchText
                ).toString(),
                tileShowUrl: URLUtils.url(
                    "Tile-Show", "pid", tileColor.value, "swatches",
                    true, "ratings", true, "showQuickView", false, 
                    "swatchShowOnRecommendation", false, "colorTile", true
                ).toString()
            });
            return [{
                attributeId: "color",
                id: "color",
                swatchable: true,
                values: allColors
            }];
        }())
    });
};
