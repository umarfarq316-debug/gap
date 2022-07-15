"use strict";

/**
 * @module orderNumber
 * @description This hook is responsible for creating a new order number.
 * @param {dw.order.Order} order - The order object.
 * @returns {string} - The order number.
 */

exports.createOrderNo = function () {
    // API Includes
    var Resource = require("dw/web/Resource");
    var Logger = require("dw/system/Logger").getLogger("Checkout", "OrderNumber");

    // script modules
    var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
    var APIConstants = require("*/cartridge/scripts/APIConstants");
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var { Order } = require("*/cartridge/scripts/helpers/enum");

    try {
        // preferences
        var apiKey = preferences.getValue("gapApigeeApiKey");

        // HTTP service call
        var httpResponse = GapServicesManager.post(APIConstants.ORDER_NUMBER_SERVICE)
            .setPath(APIConstants.ORDER_NUMBER_ENDPOINT)
            .setHeaders({ "ApiKey": apiKey })
            .send({});

        var result = httpResponse.parseJSON();

        // if no order number found in the API response, then return error
        if (empty(result) || empty(result.orderNumber)) {
            Logger.error(Resource.msg("error.order.ordernumber.failed", "order", null));

            return Order.INVALID_ORDER_NUMBER;
        }

        return result.orderNumber;
    } catch (error) {
        Logger.error(error);

        return Order.INVALID_ORDER_NUMBER;
    }
};
