"use strict";

// API Includes
var Resource = require("dw/web/Resource");
var Logger = require("dw/system/Logger").getLogger("Checkout", "CNPService");

// script modules
var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
var APIConstants = require("*/cartridge/scripts/APIConstants");
var preferences = require("*/cartridge/scripts/helpers/preference");

module.exports = {
    /**
     * Send email notifications to customer
     * @param {Object} payload - payload
     * @returns {Object} - response
     */
    sendEmail: function (payload) {
        var apiKey = preferences.getValue("gapApigeeApiKey");
        var emailNotificationResponse = {};

        try {
            emailNotificationResponse = GapServicesManager.post(APIConstants.CUSTOMER_NOTIFICATION_SERVICE)
                .setPath(APIConstants.CUSTOMER_NOTIFICATIONS_ENDPOINT)
                .setHeaders({
                    "Content-Type": APIConstants.CONTENT_TYPE_JSON,
                    "Accept": APIConstants.CONTENT_TYPE_JSON,
                    "ApiKey": apiKey
                })
                .send({
                    body: payload
                });

        } catch (error) {
            var errorMessage = Resource.msgf("error.order.confirmation.email", "checkout", null, payload.orderNumber, error.message);

            Logger.error(errorMessage);
            emailNotificationResponse = {
                error: new Error(errorMessage)
            };
        }

        return emailNotificationResponse;
    }
};
