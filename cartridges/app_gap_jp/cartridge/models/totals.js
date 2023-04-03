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

/**
 * Generates HTML for discounts
 * @param {dw.util.Collection} discounts - Collection of discounts
 * @returns {string} - HTML for discounts
 */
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

/**
 * Returns an array of callout messages for the promotions applied to the order
 * @param {dw.order.LineItemContainer} lineItemContainer - the target LineItemContainer object
 * @returns {Array} an array of callout messages for the promotions applied to the order
 */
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

/**
 * Generates order level callouts for the given order promotions
 * @param {dw.util.Collection} orderPromotions - Collection of order promotions
 * @returns {string} - HTML string of order level callouts
 */
function getOrderLevelCallouts(orderPromotions) {
    var context = new HashMap();
    var object = { totals: { orderPromotions: orderPromotions }};
    Object.keys(object).forEach(function (key) {
        context.put(key, object[key]);
    });
    var template = new Template("cart/components/orderLevelCallout");
    return template.render(context).text;
}


/**
 * Constructor for the Totals object
 * @param {dw.order.LineItemCtnr} lineItemContainer - the line item container
 * @returns {Object} - an object containing the total shipping cost, discounts HTML, order promotions, and order level promo callouts
 */
module.exports = function totals(lineItemContainer)  {
    base.call(this, lineItemContainer);

    var shippingTotalPrice = lineItemContainer.adjustedShippingTotalPrice;

    this.totalShippingCost = shippingTotalPrice.isAvailable() ? StringUtils.formatMoney(shippingTotalPrice) : "-";
    this.discountsHtml = getDiscountsHtml(this.discounts);
    this.orderPromotions = getOrderPromotions(lineItemContainer);
    this.orderLevelPromoCallout = getOrderLevelCallouts(getOrderPromotions(lineItemContainer));
};
