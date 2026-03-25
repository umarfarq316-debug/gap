var Status = require('dw/system/Status');
var Logger = require('dw/system/Logger');
var basketResponseHelper = require("*/cartridge/scripts/helpers/basketResponseHelper");

// dw.ocapi.shop.customer.baskets.modifyGETResponse_v2
exports.modifyGETResponse_v2 = function (customer, customerBasketsResultResponse) {
    if (request.isSCAPI()) {
        try {
            if (!customerBasketsResultResponse.baskets || customerBasketsResultResponse.baskets.length === 0) {
                return new Status(Status.OK);
            }
            var baskets = customerBasketsResultResponse.baskets.toArray();

            baskets.forEach(function (basket) {
                if (basket.productItems && !basket.productItems.isEmpty()) {
                    var lineItems = basket.productItems.toArray();

                    lineItems.forEach(function (item) {
                        basketResponseHelper.enrichLineItemData(item);
                    });
                }
            });

            return new Status(Status.OK);
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.customer.baskets.modifyGETResponse_v2 hook: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}