"use strict";

/**
 * @namespace Product
 */

var server = require("server");
var preferences = require("*/cartridge/scripts/helpers/preference");
var variationUtils = require("*/cartridge/scripts/product/variationUtils");

server.extend(module.superModule);

/**
 * Product-Show : In this endpoint configuration of social icons are retrieved and set in viewData
 * @name Base/Product-Show
 * @function
 * @memberof Product
 */
server.append("Show", function (req, res, next) {
    var productHelper = require("*/cartridge/scripts/helpers/productHelpers");
    var viewData = res.getViewData();
    var socialPreferences = preferences.getBrandValueFromJson("productSharingConfigs");
    viewData.carouselObjects = productHelper.getCarouselObject(req);
    viewData.socialIcons = socialPreferences;

    if (viewData.product && viewData.product.variationAttributes) {
        var variationAttributes = viewData.product.variationAttributes;

        viewData.colorSwatches = {
            groups: variationUtils.getColorAttrGroupsByPrice(viewData.product),
            selectedColor: variationAttributes ? variationAttributes.find(function (attr) {
                return attr.values ? attr.values.find(function (value) {
                    return value.selected;
                }) : false;
            }) : ""
        };
    }

    res.setViewData(viewData);

    return next();
});

/**
 * Product-Variation : This endpoint is called when all the product variants are selected
 * @name Product-Variation
 * @function
 * @memberof Product
 */

server.append("Variation", function (req, res, next) {
    var renderTemplateHelper = require("*/cartridge/scripts/renderTemplateHelper");
    var productHelper = require("*/cartridge/scripts/helpers/productHelpers");
    var carouselObjects = productHelper.getCarouselObject(req);

    var viewData = res.getViewData();
    viewData.product.carouselObjects = carouselObjects;

    if (viewData.product && viewData.product.variationAttributes) {
        viewData.product.selectedColor = viewData.product.variationAttributes.find(function (attr) {
            return attr.values.find(function (value) {
                return value.selected;
            });
        });
    }

    var marketingFlagsContext = { product: { marketingFlags: viewData.product.marketingFlags } };
    var marketingFlagsTemplate = "product/components/marketingFlags";

    viewData.product.marketingFlagsHtml = renderTemplateHelper.getRenderedHtml(
        marketingFlagsContext,
        marketingFlagsTemplate
    );

    res.setViewData(viewData);

    return next();
});

module.exports = server.exports();
