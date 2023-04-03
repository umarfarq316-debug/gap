"use strict";

var formatMoney = require("dw/util/StringUtils").formatMoney;

var collections = require("*/cartridge/scripts/util/collections");
var renderTemplateHelper = require("*/cartridge/scripts/renderTemplateHelper");
var Money = require("dw/value/Money");
var Resource = require("dw/web/Resource");

/**
 * get the total price for the product line item
 * @param {dw.order.ProductLineItem} lineItem - API ProductLineItem instance
 * @returns {Object} an object containing the product line item total info.
 */
function getTotalPrice(lineItem) {
    var context;
    var price;
    var result = {};
    var template = "checkout/productCard/productCardProductRenderedTotalPrice";
    var grossPromotionPrice = null;

    if (lineItem.priceAdjustments.getLength() > 0) {
        result.nonAdjustedPrice = formatMoney(lineItem.getPrice());
    }

    price = lineItem.adjustedPrice;

    // The platform does not include prices for selected option values in a line item product's
    // price by default.  So, we must add the option price to get the correct line item total price.
    collections.forEach(lineItem.optionProductLineItems, function (item) {
        price = price.add(item.adjustedPrice);
    });
    if (lineItem.priceAdjustments) {
        collections.forEach(lineItem.priceAdjustments, function (priceAdjustment) {
            if (priceAdjustment.promotion && priceAdjustment.promotion.active) {
                grossPromotionPrice += (-priceAdjustment.grossPrice);
            }
        });
    }

    grossPromotionPrice = grossPromotionPrice ? new Money(parseInt(grossPromotionPrice, 10), session.currency.currencyCode): null;
    result.grossPromotionPrice = grossPromotionPrice ? formatMoney(grossPromotionPrice): null;
    result.savingLabel = Resource.msgf("promotion.savings.item", "cart", null);
    result.price = formatMoney(price);
    context = { lineItem: { priceTotal: result, UUID :lineItem.UUID} };

    result.renderedPrice = renderTemplateHelper.getRenderedHtml(context, template);

    result.unitPrice = lineItem.basePrice.value;


    return result;
}


module.exports = function (object, lineItem) {
    Object.defineProperty(object, "priceTotal", {
        enumerable: true,
        value: getTotalPrice(lineItem)
    });
};
