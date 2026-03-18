var Status = require('dw/system/Status');
var Logger = require('dw/system/Logger');
var basketResponseHelper = require("*/cartridge/scripts/helpers/basketResponseHelper");

// dw.ocapi.shop.basket.coupon.modifyPOSTResponse
exports.modifyPOSTResponse = function(basket, basketResponse, couponRequest, addressRequest){
    if (request.isSCAPI()) {
        try {
            var pli = basketResponse.productItems ? basketResponse.productItems.toArray() : [];
            pli.forEach(function (item) {
                basketResponseHelper.enrichLineItemData(item);
            });
            basketResponseHelper.enrichBasketData(basket,basketResponse);
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.basket.coupon.modifyPOSTResponse: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}

// dw.ocapi.shop.basket.coupon.modifyDELETEResponse
exports.modifyDELETEResponse = function (basket, basketResponse, couponItemId) {
    if (request.isSCAPI()) {
        try {
            var pli = basketResponse.productItems ? basketResponse.productItems.toArray() : [];
            pli.forEach(function (item) {
                basketResponseHelper.enrichLineItemData(item);
            });
            basketResponseHelper.enrichBasketData(basket, basketResponse);
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.basket.coupon.modifyDELETEResponse: ' + error.message);
            return new Status(Status.ERROR);
        }
    }

}