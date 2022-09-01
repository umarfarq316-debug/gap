"use strict";

//API Includes
var Logger = require("dw/system/Logger").getLogger("GapTech");

module.exports = {
    /**
     * Returns response for the Order Details Service
     * @param {Object} headers - request headers
     * @param {Object} requestBody - Request body for order details call
     * @returns {Object} service response for order details
     */
    callOrderDetailsService: function (headers, requestBody) {
        //Scripts Includes
        var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
        var APIConstants = require("*/cartridge/scripts/APIConstants");
        var orderDetailsResponse = {
            error: true
        };

        try {
            orderDetailsResponse = GapServicesManager.post(APIConstants.ORDER_DETAILS_SERVICE)
                .setHeaders(headers)
                .send({"body": requestBody});
        } catch (error) {
            Logger.error(error.toString());
        }

        return orderDetailsResponse;
    }
};
