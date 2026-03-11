"use strict";

var base = module.superModule;
/**
 * creates a plain object that contains order information
 * @returns {Object} an object that contains information about the order
*/
var Resource = require("dw/web/Resource");
var Order = require("dw/order/Order");

var RESOURCES = {
    noSelectedPaymentMethod: Resource.msg("error.no.selected.payment.method", "creditCard", null),
    cardType: Resource.msg("msg.payment.type.credit", "confirmation", null),
    cardEnding: Resource.msg("msg.card.type.ending", "confirmation", null),
    shippingMethod: Resource.msg("Shipping Method", "checkout", null),
    items: Resource.msg("msg.items", "checkout", null),
    item: Resource.msg("msg.item", "checkout", null),
    addNewAddress: Resource.msg("msg.new.address", "checkout", null),
    newAddress: Resource.msg("msg.new.address", "checkout", null),
    shipToAddress: Resource.msg("msg.ship.to.address", "checkout", null),
    shippingTo: Resource.msg("msg.shipping.to", "checkout", null),
    shippingAddress: Resource.msg("label.order.shipping.address", "confirmation", null),
    addressIncomplete: Resource.msg("heading.address.incomplete", "checkout", null),
    giftMessage: Resource.msg("heading.gift.message", "checkout", null),
    lastFour: Resource.msg("payment.card.last.four.digit", "confirmation", null),
    billingAddressHeader: Resource.msg("label.order.billing.address", "confirmation", null)
};

module.exports = function OrderModel(lineItemContainer, options) {
    base.call(this, lineItemContainer, options);
    this.resources = RESOURCES;
    this.shippingTotalPrice = parseInt(lineItemContainer.adjustedShippingTotalPrice.value, 10);

    // Add order token to the order model
    // This is used to safe access the order in the order confirmation page and subsequent actions
    this.secureToken = null;
    if (lineItemContainer && lineItemContainer instanceof Order) {
        this.secureToken = lineItemContainer.getOrderToken();
    }
};
