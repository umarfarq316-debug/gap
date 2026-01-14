"use strict";
var base = module.superModule;

var collections = require('*/cartridge/scripts/util/collections');
var Resource = require('dw/web/Resource');
var ProductInventoryMgr = require('dw/catalog/ProductInventoryMgr');
var StoreMgr = require('dw/catalog/StoreMgr');
var Transaction = require('dw/system/Transaction');

base.validateProducts = function (basket) {
    var result = {
        error: false,
        hasInventory: true
    };
    var productLineItems = basket.productLineItems;
    collections.forEach(productLineItems, function (item) {

        // Product must exist and be online
        if (item.product === null || !item.product.online) {
            result.error = true;
            return;
        }
        // CASE 1: PICKUP (BOPIS)
        if (item.custom.fulfillmentType === 'pickup') {

            // storeId must be present
            if (!item.custom.storeId) {
                Transaction.wrap(function () {
                    item.custom.fulfillmentType = 'ship';
                });
                return;
            }

            var store = StoreMgr.getStore(item.custom.storeId);

            if (!store || !store.custom || !store.custom.isBopisEnabled) {
                result.error = true;
                Transaction.wrap(function () {
                    item.custom.fulfillmentType = 'ship';
                });
                return;
            }

            var storeInventory = ProductInventoryMgr.getInventoryList(store.custom.inventoryListId);
            if (storeInventory) {
                var record = storeInventory.getRecord(item.productID);

                if (!record || record.ATS.value < item.quantityValue) {
                    result.hasInventory = false;
                    Transaction.wrap(function () {
                        item.custom.fulfillmentType = 'ship';
                    });
                    result.message = Resource.msg('error.cart.or.checkout.error', 'cart', null);
                }
            } else {
                result.hasInventory = false;
                Transaction.wrap(function () {
                    item.custom.fulfillmentType = 'ship';
                });
                result.message = Resource.msg('error.cart.or.checkout.error', 'cart', null);
            }
            return;
        }
        // CASE 2: SHIP
        if (item.custom.fulfillmentType === 'ship' || !item.custom.storeId) {

            var availabilityLevels = item.product.availabilityModel
                .getAvailabilityLevels(item.quantityValue);

            if (availabilityLevels.notAvailable.value > 0) {
                result.hasInventory = false;
                result.message = Resource.msg('error.cart.or.checkout.error', 'cart', null);
            }

            return;
        }
    });
    return result;
}

module.exports = base;