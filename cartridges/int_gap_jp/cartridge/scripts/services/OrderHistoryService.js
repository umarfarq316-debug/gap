"use strict";

//API Includes
var Logger = require("dw/system/Logger").getLogger("GapTech");

module.exports = {
    /**
     * Returns response for the Order History Service
     * @param {Object} headers - request headers
     * @param {Object} requestBody - Request body for order history call
     * @returns {Object} service response for order history
     */
    callOrderHistoryService: function (headers, requestBody) {
        //Scripts Includes
        var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
        var APIConstants = require("*/cartridge/scripts/APIConstants");
        var orderHistoryResponse = {
            error: true
        };

        try {
            orderHistoryResponse = GapServicesManager.post(APIConstants.ORDER_HISTORY_SERVICE)
                .setHeaders(headers)
                .send({"body": requestBody});
        } catch (error) {
            Logger.error(error.toString());
        }

        return orderHistoryResponse;
    }
};
