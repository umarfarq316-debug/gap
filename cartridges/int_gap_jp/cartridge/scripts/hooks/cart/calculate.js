"use strict";
var base = module.superModule;

var collections = require("*/cartridge/scripts/util/collections");
var TaxMgr = require("dw/order/TaxMgr");
var Status = require("dw/system/Status");

/**
 * @function calculateTax <p>
 *
 * Determines tax rates for all line items of the basket. Uses the shipping addresses
 * associated with the basket shipments to determine the appropriate tax jurisdiction.
 * Uses the tax class assigned to products and shipping methods to lookup tax rates. <p>
 *
 * Sets the tax-related fields of the line items. <p>
 *
 * Handles gift certificates, which aren't taxable. <p>
 *
 * Note that the function implements a fallback to the default tax jurisdiction
 * if no other jurisdiction matches the specified shipping location/shipping address.<p>
 *
 * Note that the function implements a fallback to the default tax class if a
 * product or a shipping method does explicitly define a tax class.
 *
 * @param {dw.order.Basket} basket The basket containing the elements for which taxes need to be calculated
 */
base.calculateTax = function (basket) {
    var isbasketChanged = require("~/cartridge/scripts/helpers/basketHelper.js").hasBasketChanged(basket);

    var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");
    var taxes = basketCalculationHelpers.calculateTaxes(basket);
    
    // Handle free shipping promotion -
    var shipment = basket.getDefaultShipment();
    var freeShippingThreshold = shipment && shipment.getShippingMethod().custom ? shipment.getShippingMethod().custom.freeShippingAmount : null;

    var existingOrderAdjustment = collections.first(basket.getPriceAdjustments(), function (priceAdjustment) {
        return priceAdjustment.UUID && priceAdjustment.UUID.indexOf('shippingFee_') === 0;
    });

    if (!freeShippingThreshold) {
        if (existingOrderAdjustment) basket.removePriceAdjustment(existingOrderAdjustment);
        return;
    }

    var merchTotal = basket.adjustedMerchandizeTotalGrossPrice && basket.adjustedMerchandizeTotalGrossPrice.available ? basket.adjustedMerchandizeTotalGrossPrice.value : 0;
    var shippingCost = basket.adjustedShippingTotalPrice && basket.adjustedShippingTotalPrice.available ? basket.adjustedShippingTotalPrice.value : 0;

    if (merchTotal >= freeShippingThreshold) {
        var adjustment = existingOrderAdjustment
            || basket.createPriceAdjustment('shippingFee_' + new Date().toISOString());
        if (adjustment) adjustment.setPriceValue(-shippingCost);
    } else if (existingOrderAdjustment) {
        basket.removePriceAdjustment(existingOrderAdjustment);
    }

    // Calculate tax only if basket changes
    if (isbasketChanged) {
        var ShippingLineItem = require("dw/order/ShippingLineItem");

        var taxes = basketCalculationHelpers.calculateTaxes(basket);

        // convert taxes into hashmap for performance.
        var taxesMap = {};

        taxes.taxes.forEach(function (item) {
            taxesMap[item.uuid] = { value: item.value, amount: item.amount };
        });

        var lineItems = basket.getAllLineItems();

        var totalShippingGrossPrice = 0; // eslint-disable-line
        var totalShippingNetPrice = 0; // eslint-disable-line

        // update taxes for all line items
        collections.forEach(lineItems, function (lineItem) {
            var tax = taxesMap[lineItem.UUID];

            if (tax) {
                if (tax.amount) {
                    lineItem.updateTaxAmount(tax.value);
                    if (lineItem instanceof ShippingLineItem) {
                        totalShippingGrossPrice += lineItem.getAdjustedGrossPrice();
                        totalShippingNetPrice += lineItem.getAdjustedNetPrice();
                    }
                } else {
                    lineItem.updateTax(tax.value);
                }
            } else {
                if (lineItem.taxClassID === TaxMgr.customRateTaxClassID) {
                    // do not touch tax rate for fix rate items
                    lineItem.updateTax(lineItem.taxRate);
                } else {
                    // otherwise reset taxes to null
                    lineItem.updateTax(null);
                }
            }
        });

        // besides shipment line items, we need to calculate tax for possible order-level price adjustments
        // this includes order-level shipping price adjustments
        if (!basket.getPriceAdjustments().empty || !basket.getShippingPriceAdjustments().empty) {
            if (collections.first(basket.getPriceAdjustments(), function (priceAdjustment) {
                return taxesMap[priceAdjustment.UUID] === null;
            }) || collections.first(basket.getShippingPriceAdjustments(), function (shippingPriceAdjustment) {
                return taxesMap[shippingPriceAdjustment.UUID] === null;
            })) {
                basket.updateOrderLevelPriceAdjustmentTax();
            }
        }

        // if hook returned custom properties attach them to the order model
        if (taxes.custom) {
            Object.keys(taxes.custom).forEach(function (key) {
                basket.custom[key] = taxes.custom[key];
            });
        }
    }

    return new Status(Status.OK);
};

module.exports = base;
