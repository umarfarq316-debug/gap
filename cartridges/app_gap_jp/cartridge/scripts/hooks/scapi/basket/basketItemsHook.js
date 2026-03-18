var Status = require('dw/system/Status');
var Logger = require('dw/system/Logger');
var basketResponseHelper = require("*/cartridge/scripts/helpers/basketResponseHelper");

// dw.ocapi.shop.basket.items.modifyPOSTResponse
exports.modifyPOSTResponse = function (basket, basketResponse, productItems) {
    if (request.isSCAPI()) {
        try {
            var pli = basketResponse.productItems ? basketResponse.productItems.toArray() : [];
            pli.forEach(function (item) {
                basketResponseHelper.enrichLineItemData(item);
            });
            basketResponseHelper.enrichBasketData(basket,basketResponse);
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.basket.items.modifyPOSTResponse: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}

// dw.ocapi.shop.basket.item.modifyPATCHResponse
exports.modifyPATCHResponse = function (basket, basketResponse, productItemId) {
    if (request.isSCAPI()) {
        try {
            var pli = basketResponse.productItems ? basketResponse.productItems.toArray() : [];
            pli.forEach(function (item) {
                basketResponseHelper.enrichLineItemData(item);
            });
            basketResponseHelper.enrichBasketData(basket,basketResponse);
        } catch (error) {
            Logger.error('Error in  dw.ocapi.shop.basket.item.modifyPATCHResponse hook: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}

// dw.ocapi.shop.basket.item.modifyDELETEResponse
exports.modifyDELETEResponse = function (basket, basketResponse, productItemId) {
    if (request.isSCAPI()) {
        try {
            var pli = basketResponse.productItems ? basketResponse.productItems.toArray() : [];
            pli.forEach(function (item) {
                basketResponseHelper.enrichLineItemData(item);
            });
            basketResponseHelper.enrichBasketData(basket,basketResponse);
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.basket.item.modifyDELETEResponse: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}
