var Status = require('dw/system/Status');
var Logger = require('dw/system/Logger');
var basketResponseHelper = require("*/cartridge/scripts/helpers/basketResponseHelper");

// dw.ocapi.shop.basket.shipment.shipping_method.modifyPUTResponse
exports.modifyPUTResponse = function(basket, basketResponse, shippingMethodRequest){
    if (request.isSCAPI()) {
            try {
                var pli = basketResponse.productItems ? basketResponse.productItems.toArray() : [];
                pli.forEach(function (item) {
                    basketResponseHelper.enrichLineItemData(item);
                });
                basketResponseHelper.enrichBasketData(basket,basketResponse);
            } catch (error) {
                Logger.error('Error in dw.ocapi.shop.basket.shipment.shipping_method.modifyPUTResponse: ' + error.message);
                return new Status(Status.ERROR);
            }
        }
}