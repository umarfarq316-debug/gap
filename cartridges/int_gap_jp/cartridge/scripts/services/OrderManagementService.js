"use strict";

// API Includes
var Resource = require("dw/web/Resource");
var Logger = require("dw/system/Logger").getLogger("Checkout", "OMSService");
var JSONHelper = require("*/cartridge/scripts/helpers/json");

module.exports = {

    /**
     * Returns place order response after making the place order service call
     * @param {dw.order.Order} order
     * @returns {Object}
     */
    postOrder: function (orderNumber, orderData, isOrderPlaceRetry) {
        // script modules
        var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
        var APIConstants = require("*/cartridge/scripts/APIConstants");
        var preferences = require("*/cartridge/scripts/helpers/preference");
        var apiKey = preferences.getValue("gapApigeeApiKey");
        var placeOrderResponse = {};
        var AuthHelper = require("*/cartridge/scripts/login/auth");
        var headers = {
            "Content-Type": APIConstants.CONTENT_TYPE_JSON,
            "Accept": APIConstants.CONTENT_TYPE_JSON,
            "ApiKey": apiKey
        };
        try {
            var accessToken = AuthHelper.getOAuthAccessToken();

            if (isOrderPlaceRetry) {
                accessToken = AuthHelper.obtainAnonymousAccessToken("GapAnonymousAuthentication");
            }
            
            if (!accessToken && !isOrderPlaceRetry) {
                var authObj = session.privacy.anonymous_auth ? JSONHelper.parse(session.privacy.anonymous_auth) : {};
                accessToken = !empty(authObj) ? authObj.accessToken : AuthHelper.obtainAnonymousAccessToken("GapAnonymousAuthentication");
            }

            if (!accessToken) {
                Logger.error("Attempted to call {0} without access token", APIConstants.ORDER_DETAILS_SERVICE);
            } else {
                headers.Authorization = "Bearer " + accessToken;
            }
        } catch (error) {
            Logger.error("Error occurred while building request header for order details service. Error {0}, Stack Trace:{1}", error.message, error.stack);
        }

        try {
            placeOrderResponse = GapServicesManager.post(APIConstants.HEADLESS_PLACE_ORDER_SERVICE)
                .setHeaders(headers)
                .send({
                    body: orderData
                });

        } catch (error) {
            var errorMessage = Resource.msgf("error.place.order", "checkout", null, orderNumber, error.message);

            Logger.error(errorMessage);
            placeOrderResponse = {
                error: new Error(errorMessage)
            };
        }

        return placeOrderResponse;
    }
};
