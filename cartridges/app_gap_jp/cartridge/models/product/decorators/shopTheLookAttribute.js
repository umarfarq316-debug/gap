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
function getAttributes(product) {
    var shopTheLookAttribute = {};
    var itemDetails = [];
    var size = [];
    var materialsAndCare = [];

    product = ProductMgr.getProduct(product.id);
    var masterProduct = product && product.isMaster() ? product.ID : product.masterProduct.ID;

    var ItemNumber = Resource.msgf("product.id.prefix", "product", null, masterProduct);
    var imageSortOrder = productHelpers.getCustomAttribute(product, "imageSortOrder") || null;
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

    shopTheLookAttribute.size = size;
    shopTheLookAttribute.itemDetails = itemDetails;
    shopTheLookAttribute.materialsAndCare = materialsAndCare;
    shopTheLookAttribute.maximumOrderQuantity = maximumOrderQuantity;
    shopTheLookAttribute.productPageMaxQuantity = productPageMaxQuantity;

    return shopTheLookAttribute;
}

module.exports = function (object) {
    Object.defineProperty(object, "shopTheLookAttribute", {
        enumerable: true,
        value: getAttributes(object)
    });
};
