"use strict";

//API Includes
var Logger = require("dw/system/Logger").getLogger("GapTech");

module.exports = {

    /**
     * Builds header for Order Details request
     * @returns {Object} Header object
     */
    getRequestHeaders: function (req) {
        var APIConstants = require("*/cartridge/scripts/APIConstants");
        var AuthHelper = require("*/cartridge/scripts/login/auth");
        var headers = {
            "Content-Type": APIConstants.CONTENT_TYPE_JSON
        };

        try {
            var accessToken = AuthHelper.getOAuthAccessToken();

            //if (req.form.trackOrderNumber) {
            if (req) {
                accessToken = AuthHelper.obtainAnonymousAccessToken("GapAnonymousAuthentication");
            }

            if (!accessToken) {
                Logger.error("Attempted to call {0} without access token", APIConstants.ORDER_DETAILS_SERVICE);
            } else {
                headers.Authorization = "Bearer " + accessToken;
            }
        } catch (error) {
            Logger.error("Error occurred while building request header for order details service. Error {0}, Stack Trace:{1}", error.message, error.stack);
        }

        return headers;
    }
};
