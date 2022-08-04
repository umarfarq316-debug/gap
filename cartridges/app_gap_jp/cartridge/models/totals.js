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
module.exports = function totals(lineItemContainer)  {
    base.call(this, lineItemContainer);
    this.discountsHtml = getDiscountsHtml(this.discounts);
};
