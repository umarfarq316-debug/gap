"use strict";

var base = module.superModule;

/**
 * Generates an object of approaching discounts
 * @param {dw.order.Basket} basket - Current users's basket
 * @param {dw.campaign.DiscountPlan} discountPlan - set of applicable discounts
 * @returns {Object} an object of approaching discounts
 */

var HashMap = require("dw/util/HashMap");
var Template = require("dw/util/Template");
var StringUtils = require("dw/util/StringUtils");
var collections = require("*/cartridge/scripts/util/collections");

function getDiscountsHtml(discounts) {
    var context = new HashMap();
    var URLUtils = require("dw/web/URLUtils");
    var actionUrls = {
        removeCouponLineItem: URLUtils.url("Cart-RemoveCouponLineItem").toString()
    };
    var object = { totals: { discounts: discounts }, actionUrls:actionUrls};

    Object.keys(object).forEach(function (key) {
        context.put(key, object[key]);
    });

    var template = new Template("cart/cartCouponDisplay");
    return template.render(context).text;
}
function getOrderPromotions(lineItemContainer) {
    var result=[];
    var collection = lineItemContainer.priceAdjustments;
    if (lineItemContainer.priceAdjustments) {
        collections.forEach(collection, function (item) {
            var discountMsg = {callOutMsg :(typeof item.promotion !== "undefined" && item.promotion !== null) ? item.promotion.calloutMsg : " "};
            result.push(discountMsg);
        });
    }
    return result;
}

function getOrderLevelCallouts(orderPromotions) {
    var context = new HashMap();
    var object = { totals: { orderPromotions: orderPromotions }};
    Object.keys(object).forEach(function (key) {
        context.put(key, object[key]);
    });
    var template = new Template("cart/components/orderLevelCallout");
    return template.render(context).text;
}


module.exports = function totals(lineItemContainer)  {
    base.call(this, lineItemContainer);

    var shippingTotalPrice = lineItemContainer.adjustedShippingTotalPrice;

    this.totalShippingCost = shippingTotalPrice.isAvailable() ? StringUtils.formatMoney(shippingTotalPrice) : "-";
    this.discountsHtml = getDiscountsHtml(this.discounts);
    this.orderPromotions = getOrderPromotions(lineItemContainer);
    this.orderLevelPromoCallout = getOrderLevelCallouts(getOrderPromotions(lineItemContainer));
};
