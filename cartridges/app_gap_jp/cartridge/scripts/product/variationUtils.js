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
function getColorAttrGroupsByPrice(product) {
    var HashMap = require("dw/util/HashMap");
    var ProductMgr = require("dw/catalog/ProductMgr");
    var collections = require("*/cartridge/scripts/util/collections");
    var ProductFactory = require("*/cartridge/scripts/factories/product");
    var ArrayList = require('dw/util/ArrayList');

    var priceGroups = [];
    product = product ? ProductMgr.getProduct(product.id) : null;

    if (empty(product)) {
        return priceGroups;
    }

    var variationAttrs = [];
    var variationMasters = [];

    if (product.isProductSet()) {
        var productSetProducts = product.getProductSetProducts();
        productSetProducts.toArray().forEach(function (setProduct) {
            var variationModel = setProduct.getVariationModel();
            var isSimpleProduct = !setProduct.master && !setProduct.variant && !setProduct.variationGroup;
            var variationMaster = setProduct.master || isSimpleProduct ? setProduct.getVariationModel() : setProduct.masterProduct.getVariationModel();

            if (variationModel) {
                var attrs = variationModel.getProductVariationAttributes();
                variationAttrs = variationAttrs.concat(attrs.toArray());
                variationMasters.push(variationMaster);
            }
        });

        // Remove duplicate variation attributes
        variationAttrs = variationAttrs.filter((attr, index, self) =>
            index === self.findIndex((t) => t.ID === attr.ID)
        );

        variationAttrs = new dw.util.ArrayList(variationAttrs);
        variationMasters = new dw.util.ArrayList(variationMasters);
    } else {
        var isSimpleProduct = !product.master && !product.variant && !product.variationGroup;
        var variationMaster = product.master || isSimpleProduct ? product.getVariationModel() : product.masterProduct.getVariationModel();
        variationAttrs = new dw.util.ArrayList(variationMaster.getProductVariationAttributes());
        variationMasters.push(variationMaster);
    }

    // Group the color variants by prices
    collections.forEach(variationAttrs, function (variationAttr, index) {
        if (variationAttr.getAttributeID() !== "color") {
            return;
        }

        var currentVariationMaster = product.isProductSet() ? variationMasters.get(index) : variationMasters[0]; // Default to first master
        var attrValues = currentVariationMaster.getAllValues(variationAttr);

        // Loop through all color variations
        collections.forEach(attrValues, function (attrValue) {
            // exclude OOS variants
            if (!currentVariationMaster.hasOrderableVariants(variationAttr, attrValue)) {
                return;
            }

            var filterMap = new HashMap();
            filterMap.put("color", attrValue.ID);

            var variants = currentVariationMaster.getVariants(filterMap);

            if (!empty(variants)) {
                // Get the first available variant
                var variantProduct = collections.find(variants, function (variant) {
                    variant = ProductFactory.get({ pid: variant.ID });
                    return variant.available;
                });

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
