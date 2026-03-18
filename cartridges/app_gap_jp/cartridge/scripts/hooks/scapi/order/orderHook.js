var Status = require('dw/system/Status');
var Logger = require('dw/system/Logger');
var basketResponseHelper = require("*/cartridge/scripts/helpers/basketResponseHelper");

// dw.ocapi.shop.order.modifyPOSTResponse
exports.modifyPOSTResponse = function(order, orderResponse){
     if (request.isSCAPI()) {
        try {
            var pli = orderResponse.productItems ? orderResponse.productItems.toArray() : [];
            pli.forEach(function (item) {
                basketResponseHelper.enrichLineItemData(item);
            });
            basketResponseHelper.enrichBasketData(order,orderResponse);
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.order.modifyPOSTResponse: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}