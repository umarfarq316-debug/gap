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
    var viewData = res.getViewData();
    var socialPreferences = preferences.getBrandValueFromJson("productSharingConfigs");
    viewData.socialIcons = socialPreferences;

    viewData.colorSwatches = {
        groups: variationUtils.getColorAttrGroupsByPrice(viewData.product),
        selectedColor: viewData.product ? viewData.product.variationAttributes.find(function (attr) {
            return attr.values.find(function (value) {
                return value.selected;
            });
        }) : ""
    };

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

    var viewData = res.getViewData();

    viewData.product.selectedColor = viewData.product.variationAttributes.find(function (attr) {
        return attr.values.find(function (value) {
            return value.selected;
        });
    });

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
