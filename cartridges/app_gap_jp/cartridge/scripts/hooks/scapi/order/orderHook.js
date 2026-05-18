var Status = require('dw/system/Status');
var Logger = require('dw/system/Logger');
var basketResponseHelper = require("*/cartridge/scripts/helpers/basketResponseHelper");
var Enums = require("*/cartridge/scripts/helpers/enum");

// dw.ocapi.shop.order.modifyPOSTResponse
exports.modifyPOSTResponse = function(order, orderResponse){
     if (request.isSCAPI()) {
        try {
            var pli = orderResponse.productItems ? orderResponse.productItems.toArray() : [];
            pli.forEach(function (item) {
                basketResponseHelper.enrichLineItemData(item);
            });
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.order.modifyPOSTResponse: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}

// dw.ocapi.shop.order.afterPOST
exports.afterPOST = function(order) {
    if (request.isSCAPI()) {
        try {
            var agentId = request.getHttpParameterMap().get("c_agentId").getStringValue();
            if (!agentId || !agentId.trim()) {
                return new Status(
                    Status.ERROR,
                    "MISSING_AGENT_ID",
                    "c_agentId is required for OOBO order creation"
                );
            }
            order.custom.ooboAgentId = agentId.trim();
            var brandCode = order.custom.brandCode;
            if (!brandCode || !brandCode.trim()) {
                order.custom.brandCode = Enums.Brand.BRAND_CODE_DEFAULT;
            }
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.order.afterPOST: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}

