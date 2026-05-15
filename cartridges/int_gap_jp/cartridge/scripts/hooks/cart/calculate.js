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
    if (!basket) return new Status(Status.OK);
    var ShippingLineItem = require("dw/order/ShippingLineItem");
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

    var taxesMap = {};
    taxes.taxes.forEach(function (item) {
        taxesMap[item.uuid] = { value: item.value, amount: item.amount };
    });

    var lineItems = basket.getAllLineItems();

    collections.forEach(lineItems, function (lineItem) {
        var tax = taxesMap[lineItem.UUID];
        if (tax) {
            if (tax.amount === true && tax.value != null) {
                lineItem.updateTaxAmount(tax.value);
            } else if (tax.value != null) {
                lineItem.updateTax(tax.value);
            } else {
                var taxClassId = lineItem.taxClassID || TaxMgr.defaultTaxClassID;
                var taxJuridictionId = TaxMgr.defaultTaxJurisdictionID || "JP";
                var taxRate = TaxMgr.getTaxRate(taxClassId, taxJuridictionId);
                lineItem.updateTax(taxRate || 0.1);
            }
        }
        else {
            // Custom rate? keep or force 0.0
            if (lineItem.taxClassID === TaxMgr.customRateTaxClassID && lineItem.taxRate != null) {
                lineItem.updateTax(lineItem.taxRate);
            } else {
                // very important!
                lineItem.updateTax(0.0);
            }
        }

        if (lineItem instanceof ShippingLineItem) {
            if (!lineItem.adjustedNetPrice.available) {
                lineItem.updateTax(0.0);
            }
            if (!lineItem.adjustedGrossPrice.available) {
                // force a 0 gross shipping price instead of leaving N/A
                lineItem.setPriceValue(0.0);
            }
        }
    });

    // Recalculate price adjustments tax if needed
    if (!basket.getPriceAdjustments().empty || !basket.getShippingPriceAdjustments().empty) {
        basket.updateOrderLevelPriceAdjustmentTax();
    }

    // Copy any helper custom attributes
    if (taxes.custom) {
        Object.keys(taxes.custom).forEach(function (key) {
            basket.custom[key] = taxes.custom[key];
        });
    }

    basket.updateTotals();

    return new Status(Status.OK);
};

module.exports = base;
