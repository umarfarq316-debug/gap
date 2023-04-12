"use strict";

const Resource = require("dw/web/Resource");

const preferences = require("*/cartridge/scripts/helpers/preference");
const object = require("*/cartridge/scripts/util/object");

module.exports = function (product, quantity, minOrderQuantity, availabilityModel) {
    module.superModule.apply(null, arguments);

    Object.defineProperty(product, "lowStockWarning", {
        enumerable: true,
        configurable: false,
        get: function () {
            let isVariant = !empty(product.raw) && product.raw.isVariant();
            //adding check for lowStockThreshold
            let thresholdQty = product.raw ? object.getAttributeValue(product.raw, "lowStockThreshold"): null;
            let itemInStock = availabilityModel.inStock;
            let inventoryRecord = availabilityModel.inventoryRecord || {};
            let itemStockLevel = inventoryRecord.stockLevel || { value: 0 };
            
            if (empty(thresholdQty) || thresholdQty === null) {
                thresholdQty = preferences.getValueFromBrandSpecificJson("lowStockThreshold") || 0;
            }

            return {
                show: isVariant && itemInStock && itemStockLevel.value < thresholdQty,
                message: Resource.msg("low.stock.warning", "product", null),
                itemStockLevel: itemStockLevel.value
            };
        }
    });
};
