"use strict";

//API Includes
var Logger = require("dw/system/Logger").getLogger("GapTech");

module.exports = {
    /**
     * Returns order details response object
     * @param {Object} req - current request object
     * @returns {Object} order details result
     */
    getOrderDetails: function (req) {
        var OrderDetailsService = require("*/cartridge/scripts/services/OrderDetailsService");
        var orderDetailsHelper = require("*/cartridge/scripts/helpers/orderDetailsHelper");
        var orderDetailsResult = {
            error: true
        };

        try {
            var orderDetailsResponse = OrderDetailsService.callOrderDetailsService(orderDetailsHelper.getRequestHeaders(req), orderDetailsHelper.getOrderDetailsRequestBody(req));
            var orderDetailsResponseBody = orderDetailsResponse.response ? require("*/cartridge/scripts/helpers/json").parse(orderDetailsResponse.response) : null;

            if (orderDetailsResponse.error) {
                Logger.error("Order details API failed for customer {0}. Some error occured.", req.currentCustomer.profile ? req.currentCustomer.profile.email : "");
            } else if (orderDetailsResponseBody && orderDetailsResponseBody.data) {
                orderDetailsResult = orderDetailsResponseBody;
            } else {
                Logger.info("Order details not found for customer {0}", req.currentCustomer.profile ? req.currentCustomer.profile.email : "");
            }
        } catch (error) {
            Logger.error("Error occurred while making call to order details service. Error {0}, Stack Trace:{1}", error.message, error.stack);
        }

        return orderDetailsResult;
    }
};
