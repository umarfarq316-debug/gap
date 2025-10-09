"use strict";

/**
 *
 * @param  {dw.catalog.ProductVariationModel} - productVariationModel
 * @return {Object} - color and size variation attribute values grouped
 */
function getAttributeValues(productVariationModel) {
    var collections = require("*/cartridge/scripts/util/collections");

    let variationValues =  {
        color: "",
        size : []
    };

    if (!empty(productVariationModel)) {
        const variationAttrs  = productVariationModel.getProductVariationAttributes();

        // Group the color variants by prices
        collections.forEach(variationAttrs, function (variationAttr) {
            let selectedVariationValue = productVariationModel.getSelectedValue(variationAttr);

            if (!empty(selectedVariationValue)) {
                if (variationAttr.attributeID === "color") {
                    variationValues.color = selectedVariationValue.displayValue;
                } else if (variationAttr.attributeID === "size") {
                    variationValues.size.push(selectedVariationValue.displayValue);
                }
            }
        });
    }

    return variationValues;
}

/**
 * Returns color attribute price groups by price
 *
 * @param {Object} product
 * @return {Object}
 */
function getColorAttrGroupsByPrice(product, shopTheLook) {
    var HashMap = require("dw/util/HashMap");
    var ProductMgr = require("dw/catalog/ProductMgr");
    var collections = require("*/cartridge/scripts/util/collections");
    var ProductFactory = require("*/cartridge/scripts/factories/product");
    var Logger = require("dw/system/Logger");

    var priceGroups = [];
    product = product ? ProductMgr.getProduct(product.id) : null;

    if (empty(product)) {
        return priceGroups;
    }

    var isSimpleProduct = !product.master && !product.variant && !product.variationGroup;
    var variationMaster = product.master || isSimpleProduct ? product.getVariationModel() : product.masterProduct.getVariationModel();
    var variationAttrs = variationMaster.getProductVariationAttributes();

    // Group the color variants by prices
    collections.forEach(variationAttrs, function (variationAttr) {
        if (variationAttr.getAttributeID() !== "color") {
            return;
        }

        var attrValues = variationMaster.getAllValues(variationAttr);

        // Loop through all color variations
        collections.forEach(attrValues, function (attrValue) {
            // Your original check, with meaningful logic, no extra variables
            if (!variationMaster.hasOrderableVariants(variationAttr, attrValue)) {
                Logger.info("variationMaster {0} has no orderable variants", JSON.stringify(attrValue.ID));
            }

            var filterMap = new HashMap();
            filterMap.put("color", attrValue.ID);

            // Get the related variants for this color
            var variants = variationMaster.getVariants(filterMap);

            if (!empty(variants)) {
                // Get the first available variant
                var variantProduct = collections.find(variants, function (variant) {
                    variant = ProductFactory.get({ pid: variant.ID });
                    return variant.available;
                }) || (shopTheLook ? variants[0] : null); // If shopTheLook is true, get the first variant even if it's not available

                variantProduct = variantProduct ? ProductFactory.get({ pid: variantProduct.ID }) : null;

                if (!variantProduct) {
                    return;
                }

                var listPrice = variantProduct.price.list;
                var salePrice = variantProduct.price.sales;

                // Check if list price is available
                // If yes, set it to variationColor object and set sale price if it's less than list price
                // If no, leave list price empty and set sale price to show it in the storefront
                var variationColor = {
                    colors: [attrValue.ID],
                    listPrice: listPrice ? listPrice.formatted : null,
                    listValue: listPrice ? listPrice.decimalPrice : null,
                    salePrice: (!listPrice || (salePrice.value < listPrice.value)) ? salePrice.formatted : null,
                    saleValue: (!listPrice || (salePrice.value < listPrice.value)) ? salePrice.decimalPrice : null,
                    promotionPriceAvailable: variantProduct && variantProduct.price ? variantProduct.price.promotionPriceAvailable : null,
                    markdownPriceAvailable: variantProduct && variantProduct.price ? variantProduct.price.markdownPriceAvailable : null
                };

                // Check the existing groups and add the color to the one of the groups if their prices match
                var foundExistingGroup = false;

                priceGroups.forEach(function (element) {
                    var group = element;

                    if (group.listValue === variationColor.listValue && group.saleValue === variationColor.saleValue && group.promotionPriceAvailable == variationColor.promotionPriceAvailable) {
                        group.colors.push(attrValue.ID);
                        foundExistingGroup = true;
                    }
                });

                if (!foundExistingGroup) {
                    variationColor.ID = attrValue.ID + "Group";
                    variationColor.promotionPriceAvailable = variantProduct.price.promotionPriceAvailable;
                    priceGroups.push(variationColor);
                }
            }
        });

        // Sort priceGroups by pricing
        priceGroups = priceGroups.sort(function (a, b) {
            return (b.saleValue || b.listValue) - (a.saleValue || a.listValue);
        });
    });

    return priceGroups;
}

module.exports = {
    getColorAttrGroupsByPrice: getColorAttrGroupsByPrice,
    getAttributeValues: getAttributeValues
};
