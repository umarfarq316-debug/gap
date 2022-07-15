"use strict";

// API Includes
var OrderMgr = require("dw/order/OrderMgr");
var Transaction = require("dw/system/Transaction");
var Logger = require("dw/system/Logger").getLogger("Checkout", "Order");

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
    createOrder: createOrder
});
