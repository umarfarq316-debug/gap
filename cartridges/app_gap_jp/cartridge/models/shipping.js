"use strict";

var base = module.superModule;

/**
 * @constructor
 * @classdesc Model that represents shipping information
 *
 * @param {dw.order.Shipment} shipment - the default shipment of the current basket
 * @param {Object} address - the address to use to filter the shipping method list
 * @param {Object} customer - the current customer model
 * @param {string} containerView - the view of the product line items (order or basket)
 */
module.exports = function ShippingModel(shipment, address, customer, containerView) {
    base.call(this, shipment, address, customer, containerView);
    var invHelper = require('*/cartridge/scripts/helpers/bopisInventoryHelper');
    var BasketMgr = require('dw/order/BasketMgr');
    var currentBasket = BasketMgr.getCurrentBasket();
    var bopisFlag = invHelper.getBopisFlags(currentBasket);
    this.bopisAddress = false;
    if (shipment.shippingMethodID == "express" && bopisFlag.mixed) {
        this.bopisAddress = true;
    }
};
