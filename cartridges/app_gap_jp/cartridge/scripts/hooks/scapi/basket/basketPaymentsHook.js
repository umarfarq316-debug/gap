var Status = require('dw/system/Status');
var Logger = require('dw/system/Logger');
var basketResponseHelper = require("*/cartridge/scripts/helpers/basketResponseHelper");

// dw.ocapi.shop.basket.payment_instrument.modifyPOSTResponse
exports.modifyPOSTResponse = function(basket, basketResponse, paymentInstrumentRequest){
    if (request.isSCAPI()) {
        try {
            var pli = basketResponse.productItems ? basketResponse.productItems.toArray() : [];
            pli.forEach(function (item) {
                basketResponseHelper.enrichLineItemData(item);
            });
            basketResponseHelper.enrichBasketData(basket,basketResponse);
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.basket.payment_instrument.modifyPOSTResponse: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}

// dw.ocapi.shop.basket.payment_instrument.modifyDELETEResponse
exports.modifyDELETEResponse = function(basket, basketResponse, paymentInstrumentId) {
    if (request.isSCAPI()) {
        try {
            var pli = basketResponse.productItems ? basketResponse.productItems.toArray() : [];
            pli.forEach(function (item) {
                basketResponseHelper.enrichLineItemData(item);
            });
            basketResponseHelper.enrichBasketData(basket,basketResponse);
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.basket.payment_instrument.modifyDELETEResponse: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}

// dw.ocapi.shop.basket.payment_instrument.modifyPATCHResponse
exports.modifyPATCHResponse = function(basket, basketResponse, paymentInstrumentId) {
    if (request.isSCAPI()) {
        try {
            var pli = basketResponse.productItems ? basketResponse.productItems.toArray() : [];
            pli.forEach(function (item) {
                basketResponseHelper.enrichLineItemData(item);
            });
            basketResponseHelper.enrichBasketData(basket,basketResponse);
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.basket.payment_instrument.modifyPATCHResponse: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}