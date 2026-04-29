"use strict";

//API Includes
var Logger = require("dw/system/Logger").getLogger("GapTech");

module.exports = {
    /**
     * Returns order history response object
     * @param {dw.customer.Customer} currentCustomer - Customer object
     * @param {Object} querystring - params from request URL
     * @returns {Object} order history status
     */
    getOrderHistory: function (currentCustomer, querystring) {
        var OrderHistoryService = require("*/cartridge/scripts/services/OrderHistoryService");
        var orderHistoryHelper = require("*/cartridge/scripts/helpers/orderHistoryHelper");
        var orderHistoryResult = {
            error: true
        };

        try {
            var pageConfig = {
                start : 10,
                after: (querystring.after || 0)
            };

            var orderHistoryResponse = OrderHistoryService.callOrderHistoryService(orderHistoryHelper.getRequestHeaders(), orderHistoryHelper.getOrderHistoryRequestBody(currentCustomer.raw, pageConfig));
            var orderHistoryResponseBody = orderHistoryResponse.response ? require("*/cartridge/scripts/helpers/json").parse(orderHistoryResponse.response) : null;

            if (orderHistoryResponse.error) {
                Logger.error("Order history API Failed. Some error occured.");
            } else if (orderHistoryResponseBody && orderHistoryResponseBody.data) {
                orderHistoryResult = orderHistoryResponseBody;
            } else {
                Logger.info("Order history not found for customer: {0}", currentCustomer.profile.email);
            }

            return orderHistoryResult;
        } catch (error) {
            Logger.error("Error occurred while making call to order history service. Error {0}, Stack Trace:{1}", error.message, error.stack);
        }

    },

    /**
     * Returns order history response object
     * @param {dw.customer.Customer} currentCustomer - Customer object
     * @param {Object} querystring - params from request URL
     * @returns {Object} order history status
     */
    getReturnOrderHistory: function (currentCustomer) {
        var OrderHistoryService = require("*/cartridge/scripts/services/OrderHistoryService");
        var orderHistoryHelper = require("*/cartridge/scripts/helpers/orderHistoryHelper");
        var orderHistoryResult = {
            error: true
        };

        try {
            var pageConfig = { start : 30, after: 0 };
            var orderHistoryResponse = OrderHistoryService.callOrderHistoryService(orderHistoryHelper.getRequestHeaders(), orderHistoryHelper.getOrderHistoryRequestBody(currentCustomer.raw, pageConfig));
            var orderHistoryResponseBody = orderHistoryResponse.response ? require("*/cartridge/scripts/helpers/json").parse(orderHistoryResponse.response) : null;

            if (orderHistoryResponse.error) {
                Logger.error("Order history API Failed. Some error occured.");
            } else if (orderHistoryResponseBody && orderHistoryResponseBody.data) {
                orderHistoryResult = orderHistoryResponseBody;
            } else {
                Logger.info("Order history not found for customer: {0}", currentCustomer.profile.email);
            }

            return orderHistoryResult;
        } catch (error) {
            Logger.error("Error occurred while making call to order history service. Error {0}, Stack Trace:{1}", error.message, error.stack);
        }

    }
};
