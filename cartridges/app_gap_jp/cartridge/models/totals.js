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
var Money = require("dw/value/Money");
var collections = require("*/cartridge/scripts/util/collections");
var formatMoney = require("dw/util/StringUtils").formatMoney;
var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
var invHelper = require("*/cartridge/scripts/helpers/bopisInventoryHelper");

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
 * Adds discounts to a discounts object
 * @param {dw.util.Collection} collection - a collection of price adjustments
 * @param {Object} discounts - an object of price adjustments
 * @returns {Object} an object of price adjustments
 */
function createDiscountObject(collection, discounts) {
    var result = discounts;
    collections.forEach(collection, function (item) {
        if (!item.basedOnCoupon) {
            result[item.UUID] = {
                UUID: item.UUID,
                lineItemText: item.lineItemText,
                price: formatMoney(item.price),
                type: "promotion",
                callOutMsg: (typeof item.promotion !== "undefined" && item.promotion !== null) ? item.promotion.calloutMsg : ""
            };
        }
    });

    return result;
}

/**
 * creates an array of discounts.
 * @param {dw.order.LineItemCtnr} lineItemContainer - the current line item container
 * @returns {Array} an array of objects containing promotion and coupon information
 */
function getDiscounts(lineItemContainer) {
    var discounts = {};

    collections.forEach(lineItemContainer.couponLineItems, function (couponLineItem) {
        var priceAdjustments = collections.map(
            couponLineItem.priceAdjustments, function (priceAdjustment) {
                return {name: (typeof priceAdjustment.promotion !== "undefined" && priceAdjustment.promotion !== null) ? priceAdjustment.promotion.name : "", callOutMsg: (typeof priceAdjustment.promotion !== "undefined" && priceAdjustment.promotion !== null) ? priceAdjustment.promotion.calloutMsg : " " };
            });
        discounts[couponLineItem.UUID] = {
            type: "coupon",
            UUID: couponLineItem.UUID,
            couponCode: couponLineItem.couponCode,
            applied: couponLineItem.applied,
            valid: couponLineItem.valid,
            relationship: priceAdjustments
        };
    });

    discounts = createDiscountObject(lineItemContainer.priceAdjustments, discounts);
    discounts = createDiscountObject(lineItemContainer.allShippingPriceAdjustments, discounts);

    return Object.keys(discounts).map(function (key) {
        return discounts[key];
    });
}


/**
 * Constructor for the Totals object
 * @param {dw.order.LineItemCtnr} lineItemContainer - the line item container
 * @returns {Object} - an object containing the total shipping cost, discounts HTML, order promotions, and order level promo callouts
 */
module.exports = function totals(lineItemContainer)  {
    base.call(this, lineItemContainer);

    var shippingTotalPrice;
    var merchandizeTotalPrice = lineItemContainer.adjustedMerchandizeTotalGrossPrice.available ? lineItemContainer.adjustedMerchandizeTotalGrossPrice.value : null;
    var freeShippingAmount = lineItemContainer.getDefaultShipment().getShippingMethod().custom.freeShippingAmount;
    var Flag = invHelper.getBopisFlags(lineItemContainer);
    if (Flag.purePickup) {
        shippingTotalPrice = 0;
    } else {
        if (merchandizeTotalPrice < freeShippingAmount) {
            shippingTotalPrice = lineItemContainer.adjustedShippingTotalPrice;
        } else {
            shippingTotalPrice = 0;
        }
    }

    this.totalShippingCost = shippingTotalPrice ? StringUtils.formatMoney(shippingTotalPrice) : StringUtils.formatMoney(new Money(0, lineItemContainer.currencyCode));

    if (shippingTotalPrice) {
        this.grandTotal = formatMoney(lineItemContainer.totalGrossPrice);
    } else {
        this.grandTotal = formatMoney(lineItemContainer.adjustedMerchandizeTotalGrossPrice);
    }
    
    this.discounts = getDiscounts(lineItemContainer);
    this.discountsHtml = getDiscountsHtml(this.discounts);
    this.orderPromotions = getOrderPromotions(lineItemContainer);
    this.orderLevelPromoCallout = getOrderLevelCallouts(getOrderPromotions(lineItemContainer));
    this.giftCardAmount = formatMoney(COHelpers.calculateGiftCardAmount(lineItemContainer));
    this.differencePayment = formatMoney(COHelpers.calculateNonGiftCardAmount(lineItemContainer));
};
