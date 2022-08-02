"use strict";

// API Includes
var Resource = require("dw/web/Resource");
var Logger = require("dw/system/Logger").getLogger("Checkout", "OMSService");

module.exports = {

    /**
     * Returns place order response after making the place order service call
     * @param {dw.order.Order} order
     * @returns {Object}
     */
    postOrder: function (orderNumber, orderData) {
        // script modules
        var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
        var APIConstants = require("*/cartridge/scripts/APIConstants");
        var preferences = require("*/cartridge/scripts/helpers/preference");
        var apiKey = preferences.getValue("gapApigeeApiKey");
        var placeOrderResponse = {};

        try {
            placeOrderResponse = GapServicesManager.post(APIConstants.PLACE_ORDER_SERVICE)
                .setHeaders({
                    "Content-Type": APIConstants.CONTENT_TYPE_JSON,
                    "Accept": APIConstants.CONTENT_TYPE_JSON,
                    "ApiKey": apiKey
                })
                .send({
                    body: orderData
                });

        } catch (error) {
            var errorMessage = Resource.msgf("error.place.order", "checkout", null, orderNumber, error);

            Logger.error(errorMessage);
            placeOrderResponse = {
                error: new Error(errorMessage)
            };
        }

        return placeOrderResponse;
    }
};
