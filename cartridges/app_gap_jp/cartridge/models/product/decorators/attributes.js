"use strict";

/**
 * @module attribute.js
 * @description This module contains the attribute decorator for the product model.
 * */

//API includes
var productHelpers = require("*/cartridge/scripts/helpers/productHelpers");
var ProductMgr = require("dw/catalog/ProductMgr");
var Resource = require("dw/web/Resource");

// Helper function to get the product attributes and its values
function getAttributes(product, apiProduct) {
    var attributes = {};
    var itemDetails = [];
    var size = [];
    var materialsAndCare = [];
    //4
    product = apiProduct;
    var masterProduct = product && product.isMaster() ? product.ID : product.masterProduct.ID;

    var ItemNumber = Resource.msgf("product.id.prefix", "product", null, masterProduct);
    var imageSortOrder = productHelpers.getCustomAttribute(product, "imageSortOrder") || null;
    var FitAndSizeCopy = productHelpers.getCustomAttribute(product, "gapIncFitCopy") || null;
    var FitAndSizeBullets = productHelpers.getCustomAttribute(product, "gapIncFitBullets") || null;
    var fabricCopy = productHelpers.getCustomAttribute(product, "gapIncFabricCopy") || null;
    var fabricBullets = productHelpers.getCustomAttribute(product, "gapIncFabricBullets") || null;
    var careInstructions = productHelpers.getCustomAttribute(product, "gapIncCare") || null;
    var flammabilityWarning = productHelpers.getCustomAttribute(product, "gapIncFlammabilityWarning") || null;
    var waterResistant = productHelpers.getCustomAttribute(product, "gapIncisWaterResistant") ? Resource.msg("product.water.resistant", "product", null) : null;
    var overviewCopy = productHelpers.getCustomAttribute(product, "gapIncOverviewCopy") || null;
    var overviewBullets = productHelpers.getCustomAttribute(product, "gapIncOverviewBullets") || null;
    var productPageMaxQuantity;
    var maximumOrderQuantity;
    if (!product.isMaster()) {
        var master_product = !empty(masterProduct) ? ProductMgr.getProduct(product.masterProduct.ID) : null;
        productPageMaxQuantity = master_product ? productHelpers.getCustomAttribute(master_product, "productPageMaxQuantity") || null : null;
        maximumOrderQuantity = master_product ? productHelpers.getCustomAttribute(master_product, "maxOrderQuantity") || null : null;
    } else {
        maximumOrderQuantity = productHelpers.getCustomAttribute(product, "maxOrderQuantity") || null;
        productPageMaxQuantity = productHelpers.getCustomAttribute(product, "productPageMaxQuantity") || null;
    }

    size.push(FitAndSizeCopy, FitAndSizeBullets);
    itemDetails.push(overviewCopy, overviewBullets, ItemNumber, imageSortOrder);
    materialsAndCare.push(fabricCopy, fabricBullets, careInstructions, flammabilityWarning, waterResistant);

    attributes.size = size;
    attributes.itemDetails = itemDetails;
    attributes.materialsAndCare = materialsAndCare;
    attributes.maximumOrderQuantity = maximumOrderQuantity;
    attributes.productPageMaxQuantity = productPageMaxQuantity;
    attributes.imageSortOrder = imageSortOrder;

    return attributes;
}

//4
module.exports = function (object, apiProduct) {
    Object.defineProperty(object, "attributes", {
        enumerable: true,
        value: getAttributes(object, apiProduct)
    });
};
