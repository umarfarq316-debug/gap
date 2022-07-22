"use strict";

// API Includes
var OrderMgr = require("dw/order/OrderMgr");
var BasketMgr = require("dw/order/BasketMgr");
var Transaction = require("dw/system/Transaction");
var Logger = require("dw/system/Logger").getLogger("Checkout", "Order");

// script modules
var ShippingHelper = require("*/cartridge/scripts/checkout/shippingHelpers");

/**
 * Copies information from the shipping form to the associated shipping address
 * @param {Object} shippingData - the shipping data
 * @param {dw.order.Shipment} [shipmentOrNull] - the target Shipment
 */
function copyShippingAddressToShipment(shippingData, shipmentOrNull) {
    var currentBasket = BasketMgr.getCurrentBasket();
    var shipment = shipmentOrNull || currentBasket.defaultShipment;

    var shippingAddress = shipment.shippingAddress;

    Transaction.wrap(function () {
        if (shippingAddress === null) {
            shippingAddress = shipment.createShippingAddress();
        }

        var countryCode = shippingData.address.countryCode.value ?
            shippingData.address.countryCode.value : shippingData.address.countryCode;

        shippingAddress.setFirstName(shippingData.address.firstName);
        shippingAddress.setLastName(shippingData.address.lastName);
        shippingAddress.setAddress1(shippingData.address.address1);
        shippingAddress.setAddress2(shippingData.address.address2);
        shippingAddress.setCity(shippingData.address.city);
        shippingAddress.setPostalCode(shippingData.address.postalCode);
        shippingAddress.setStateCode(shippingData.address.stateCode);
        shippingAddress.setCountryCode(countryCode);
        shippingAddress.setPhone(shippingData.address.phone);

        shippingAddress.custom.verificationStatus = shippingData.address.verified || false;

        ShippingHelper.selectShippingMethod(shipment, shippingData.shippingMethod);
    });
}

/**
 * Copies a raw address object to the baasket billing address
 * @param {Object} address - an address-similar Object (firstName, ...)
 * @param {Object} currentBasket - the current shopping basket
 */
function copyBillingAddressToBasket(address, currentBasket) {
    var billingAddress = currentBasket.billingAddress;

    Transaction.wrap(function () {
        if (!billingAddress) {
            billingAddress = currentBasket.createBillingAddress();
        }

        billingAddress.setFirstName(address.firstName);
        billingAddress.setLastName(address.lastName);
        billingAddress.setAddress1(address.address1);
        billingAddress.setAddress2(address.address2);
        billingAddress.setCity(address.city);
        billingAddress.setPostalCode(address.postalCode);
        billingAddress.setStateCode(address.stateCode);
        billingAddress.setCountryCode(address.countryCode.value);
        if (!billingAddress.phone) {
            billingAddress.setPhone(address.phone);
        }

        billingAddress.custom.verificationStatus = "verificationStatus" in address.custom && address.custom.verificationStatus;
    });
}

/**
 * Attempts to create an order from the current basket
 * @param {dw.order.Basket} currentBasket - The current basket
 * @returns {dw.order.Order} The order object created from the current basket
 */
function createOrder(currentBasket) {
    var { Order } = require("*/cartridge/scripts/helpers/enum");
    var order;

    try {
        // creates order number
        var orderNo = OrderMgr.createOrderNo();

        // if no order number is returned, the order cannot be created
        if (orderNo == Order.INVALID_ORDER_NUMBER) {
            return null;
        }

        // creates order with the order number created in the above step
        order = Transaction.wrap(function () {
            return OrderMgr.createOrder(currentBasket, orderNo);
        });
    } catch (error) {
        Logger.error(error);

        return null;
    }

    return order;
}


module.exports = Object.assign(module.superModule, {
    copyShippingAddressToShipment: copyShippingAddressToShipment,
    copyBillingAddressToBasket: copyBillingAddressToBasket,
    createOrder: createOrder
});
