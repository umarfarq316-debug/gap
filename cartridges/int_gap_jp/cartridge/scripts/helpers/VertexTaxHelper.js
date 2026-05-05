"use strict";

/* API Includes */
var Logger = require("dw/system/Logger").getLogger("GapTech");
var Site = require("dw/system/Site");
var Money  = require("dw/value/Money");
var Calendar = require("dw/util/Calendar");
var Transaction = require("dw/system/Transaction");
var StringUtils = require("dw/util/StringUtils");

/**
 * Calculates taxes for the given basket.
 *
 * @param {dw.order.Basket} basket - The basket for which taxes should be calculated.
 * @returns {Object} An object containing the success status, the tax summary and the raw tax data.
 */
function calculateTaxes(basket) {
    var message;
    var result;
    var success = false; // Setting default to SFCC tables
    var taxSummary = {};
    var taxes;

    // Call to Vertex for Updated taxes list for each line item
    if (!empty(basket) && !empty(basket.defaultShipment) && !empty(basket.defaultShipment.shippingAddress)) {
        try {
            result = require("*/cartridge/scripts/services/VertexGetTaxes.js").getTaxes(basket);

            if (!result || result.error) {
                success = false;
                message = "gaptech.vertex.post.taxes error: " + result.error;
                Logger.error(message);

                return { "success": success };
            }

            taxSummary = getTaxSummary(result);

            Transaction.wrap(function () {
                taxes = setTaxes(basket, taxSummary);
                basket.updateTotals();
            });

            success = true;
        } catch (e) {
            success = false;
            Logger.error("[VertexTaxHelper.js #" + e.lineNumber + "] - " + e);

            return { "success" : success };
        }
    }

    return {
        "success": success,
        "taxSummary": taxSummary,
        "taxes": taxes,
        "rawTaxData": result
    };
}

/*
 * Local methods
 */

/**
 * Creates a JSON object that can be used to make a request to the Vertex API.
 *
 * @param {dw.order.LineItemCtnr} lineItemCtnr - The line item container to be used to create the JSON object.
 * @returns {Object} - The JSON object that can be used to make a request to the Vertex API.
 */
function createVertexRequestObject(lineItemCtnr) {
    var vertexConfigsJSON =  require("*/cartridge/scripts/helpers/preference").getValue("vertexConfigs");
    var vertexConfigs = require("*/cartridge/scripts/helpers/json").parse(vertexConfigsJSON) || [];

    var requestJson = {
        "orderHeader" : {
            "destinationAddress" : getShipToAddress(lineItemCtnr.defaultShipment.shippingAddress),
            "documentDate" : StringUtils.formatCalendar(new Calendar(), "yyyy-MM-dd-HH:mm"),
            "originAddress" : getOriginAddress(),
            "primaryCompanyCode" : vertexConfigs.primaryCompanyCode ? vertexConfigs.primaryCompanyCode : "",
            "secondaryCompanyCode" : vertexConfigs.secondaryCompanyCode ? vertexConfigs.secondaryCompanyCode : "",
            "vatInclusive" : true // Always true for JP
        },
        "lineItems" : []
    };

    requestJson.lineItems = getLineItems(lineItemCtnr);

    return requestJson;
}

/**
 * Generate a shipTo object from an address object
 * @param {Object} address - The address object
 * @returns {Object} shipTo - The shipTo object
 */
function getShipToAddress(address) {
    var addressHelper = require("*/cartridge/scripts/helpers/addressHelper");
    var shipTo = {};

    // Assigning required values to shipTo object
    shipTo.addressLine1 = address.address1;
    shipTo.cityName = address.city;
    shipTo.stateProvinceCode = addressHelper.getStateCode(address.stateCode);
    shipTo.postalCode = address.postalCode;
    shipTo.countryCode = address.countryCode.value.toUpperCase();

    // Assigning optional values to shipTo object
    if (!empty(address.address2)) {
        shipTo.addressLine2 = address.address2;
    }

    // Assigning custom attributes values to shipTo object
    if ("county" in address.custom && address.custom.county != null) {
        shipTo.countyName = address.custom.county;
    }

    return shipTo;
}

/**
 * Get the origin address from the preferences
 * @returns {Object}
 */
function getOriginAddress() {
    var vertexConfigsJSON =  require("*/cartridge/scripts/helpers/preference").getValue("vertexConfigs");
    var vertexConfigs = require("*/cartridge/scripts/helpers/json").parse(vertexConfigsJSON) || [];

    var shipFrom = {};
    var address2 = vertexConfigs.originAddress.addressLine2;
    var county = vertexConfigs.originAddress.countyName;

    // Assigning custom defined values to shipFrom object
    shipFrom.addressLine1 = vertexConfigs.originAddress.addressLine1;
    shipFrom.cityName = vertexConfigs.originAddress.cityName;
    shipFrom.stateProvinceCode = vertexConfigs.originAddress.stateProvinceCode;
    shipFrom.postalCode = vertexConfigs.originAddress.postalCode;
    shipFrom.countryCode = vertexConfigs.originAddress.countryCode;

    if (address2 != null) {
        shipFrom.addressLine2 = address2;
    }

    if (county != null) {
        shipFrom.countyName = county;
    }

    return shipFrom;
}

/**
 * Generates a JSON array of line items for the given line item container.
 *
 * @param {dw.order.LineItemCtnr} lineItemCtnr - The line item container.
 * @returns {Array} - The JSON array of line items.
 */
function getLineItems(lineItemCtnr) {
    var shipments = lineItemCtnr.shipments;
    var currencyCode = lineItemCtnr.currencyCode;
    var itemsJson = [];

    // Break out by shipments to capture non-exempt shipping costs by shipping method
    for (var n = 0; n < shipments.length; n++) {
        var shipment = shipments[n];
        var productLineItems = shipment.productLineItems;
        var productLineItemsCount = productLineItems.length;
        var taxableShippingPrice = new Money(0, currencyCode);
        var shipmentMerchandisePrice = shipment.adjustedMerchandizeTotalPrice;
        var productLineItemShippingSum = new Money(0, currencyCode);

        if (shipment.shippingMethod != null && shipment.shippingMethod.taxClassID != "exempt") {
            taxableShippingPrice = shipment.adjustedShippingTotalPrice;
            Logger.info("shipping method tax class != exempt, setting taxable shipping price to {0}", taxableShippingPrice);
        }

        // Iterating product line items
        for (var i = 0; i < productLineItemsCount; i++) {
            var productLineItem = productLineItems[i];
            var quantity = productLineItem.quantityValue;

            // prorate shipping at line item level (split among line items by line item price vs total price)
            var productLineItemShipping = new Money(Math.floor((productLineItem.adjustedPrice / shipmentMerchandisePrice) * taxableShippingPrice * 100) / 100, currencyCode);

            // handle rounding errors for line-item level shipping
            if (i == shipment.productLineItems.length - 1) {
                productLineItemShipping = taxableShippingPrice.subtract(productLineItemShippingSum);
            }

            productLineItemShippingSum = productLineItemShippingSum.add(productLineItemShipping);

            var shippingPortion = Math.floor(productLineItemShipping * 100 / quantity) / 100;
            var shippingPortionIncr = productLineItemShipping - shippingPortion * quantity;

            var item = {};

            item.userDefinedId = productLineItem.UUID;
            item.skuNumber = productLineItem.productID;
            item.proratedShippingCharge = productLineItem.custom.fulfillmentType !== 'pickup' ? (shippingPortion + shippingPortionIncr) * quantity : 0;
            item.quantity = quantity;
            item.taxCode = productLineItem.product.taxClassID;
            item.price = productLineItem.getProratedPrice().value;

            itemsJson.push(item);
        }
    }

    return itemsJson;
}

/**
 * @summary Get tax summary for the order
 * @param {dw.svc.HTTPResponse} response - Tax service response
 * @returns {Object} Tax summary
 */
function getTaxSummary(resultObject) {
    var productLineItem;
    var currencyCode = Site.getCurrent().getDefaultCurrency();
    var productLineItems = {};

    // Iterate through the Vertex returned line items with Tax Quotes
    for (var i = 0; i < resultObject.lineItemTaxQuotes.length; i++) {
        var quote = resultObject.lineItemTaxQuotes[i];
        var lineItemPosition = quote.lineItem.userDefinedId;

        // Prepare object of productLineItems with positions
        if (productLineItems[lineItemPosition.toString()]) {
            productLineItem = productLineItems[lineItemPosition.toString()];
            productLineItem.itemTaxRate = quote.taxRate/100;
            productLineItem.itemTax = new Money(productLineItem.itemTax, currencyCode).add(new Money(quote.taxCharged, currencyCode)).value;
            productLineItem.shippingTax = new Money(productLineItem.shippingTax, currencyCode).add(new Money(quote.taxOnProratedShippingCharge, currencyCode)).value;
            productLineItem.itemRebate = new Money(productLineItem.itemRebate, currencyCode).add(new Money(quote.rebateOnLineItem, currencyCode)).value;
            productLineItem.shippingRebate = new Money(productLineItem.shippingRebate, currencyCode).add(new Money(quote.rebateOnProratedShippingCharge, currencyCode)).value;
        } else {
            productLineItem = {
                "productID" : quote.lineItem.skuNumber,
                "itemTax" : quote.taxCharged,
                "itemTaxRate" : quote.taxRate/100,
                "shippingTax" : quote.taxOnProratedShippingCharge,
                "itemRebate" : quote.rebateOnLineItem,
                "shippingRebate" : quote.rebateOnProratedShippingCharge,
                "itemTaxable": quote.vatExclusivePrice
            };
            productLineItems[lineItemPosition.toString()] = productLineItem;
        }
    }

    return productLineItems;
}

/**
 * Sets taxes for the given basket.
 *
 * @param {dw.order.Basket} basket - The basket to set taxes for.
 * @param {Object} taxSummary - The tax summary object.
 */
function setTaxes(basket, taxSummary) {
    var currencyCode = basket.currencyCode;
    var taxes = [];
    var totalShippingTax = new Money(0, currencyCode);
    var collections = require("*/cartridge/scripts/util/collections");
    var shipments = basket.getShipments();

    collections.forEach(shipments, function (shipment) {
        var lineItems = shipment.getAllLineItems();

        collections.forEach(lineItems, function (lineItem) {
            var taxObject = taxSummary[lineItem.UUID.toString()];
            if (taxObject) {
                var productLineItemTax = new Money(taxObject.itemTax, currencyCode);
                var productLineItemShippingTax = new Money(taxObject.shippingTax, currencyCode);

                totalShippingTax = totalShippingTax.add(productLineItemShippingTax);

                // Add updated tax to lineitem
                lineItem.updateTaxAmount(productLineItemTax);
                lineItem.setTaxRate(taxObject.itemTaxRate);

                var proratedTaxLines = [];
                var taxAmount = 0;
                var taxableAmount = 0;
                var unitTaxable = Math.floor((Number(taxObject.itemTaxable))/lineItem.quantityValue);
                var unitTax = Math.floor((Number(taxObject.itemTax))/lineItem.quantityValue);

                for (var j=0; j < lineItem.quantityValue; j++) {
                    var proratedTaxLine = {};
                    if (j == lineItem.quantityValue - 1) {
                        unitTaxable = taxObject.itemTaxable - taxableAmount;
                        unitTax = taxObject.itemTax - taxAmount;
                    }

                    proratedTaxLine.unitTaxable = unitTaxable;
                    proratedTaxLine.unitTax = unitTax;
                    proratedTaxLines.push(proratedTaxLine);

                    taxAmount += unitTax;
                    taxableAmount += unitTaxable;
                }

                lineItem.custom.proratedTaxLines = JSON.stringify(proratedTaxLines);
            }
            // calculate the tax of the line item
            taxes.push({ uuid: lineItem.UUID, value: lineItem.taxRate, amount: false });

            Logger.debug("Vertex returned Tax: {0} for Line Item {1} with Tax Class {2} and Tax Rate {3}", productLineItemTax, lineItem.lineItemText, lineItem.taxClassID, lineItem.taxRate);
        });

        // Add tax to shipping lineitems or exempt.
        if (shipment.shippingMethod && shipment.shippingMethod.taxClassID == "exempt") {
            collections.forEach(shipment.shippingLineItems, function (shippingLineItem) {
                shippingLineItem.updateTaxAmount(new Money(0, currencyCode));
            });
        } else {
            var shippingLines = shipment.shippingLineItems;
            var shippingLinesCount = shippingLines.length;
            var shippingLinesTaxPortion = new Money(Math.floor(totalShippingTax * 100 / shippingLinesCount) / 100, currencyCode);
            var shippingLinesTaxPortionIncr = new Money(totalShippingTax - shippingLinesTaxPortion * shippingLinesCount, currencyCode);

            for (var k = 0; k < shippingLinesCount; k++) {
                // prorate shipping tax at shipping line level (split by share of total shipping price)
                var lineShippingTax = shippingLinesTaxPortion.add(shippingLinesTaxPortionIncr);
                shippingLines[k].updateTaxAmount(lineShippingTax);
            }
        }
    });

    return taxes;
}

module.exports = {
    calculateTaxes : calculateTaxes,
    createVertexRequestObject: createVertexRequestObject
};

