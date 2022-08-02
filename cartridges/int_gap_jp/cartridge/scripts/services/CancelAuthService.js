"use strict";

//API Includes
var Logger = require("dw/system/Logger").getLogger("GapCancelCCAuthorization");

module.exports = {
    /**
     * Returns response for the CC Cancel Authorization Service
     * @param {Object} headers - request headers
     * @param {Object} requestBody - Request body for cancel auth call
     * @returns {Object} service response for cancel CC Authorization
     */
    callCancelAuthService: function (headers, requestBody) {
        //Scripts Includes
        var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");

        var APIConstants = require("*/cartridge/scripts/APIConstants");
        var ccCancelAuthResponse = {
            error: true
        };

        try {
            ccCancelAuthResponse = GapServicesManager.post(APIConstants.CC_CANCEL_AUTH_SERVICE).setHeaders(headers).send({"body": requestBody});
        } catch (error) {
            Logger.error(error);
        }

        return ccCancelAuthResponse;
    }
};
