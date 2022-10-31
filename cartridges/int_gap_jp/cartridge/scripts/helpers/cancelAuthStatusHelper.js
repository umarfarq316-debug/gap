"use strict";

//API Includes
var Logger = require("dw/system/Logger").getLogger("GapTech");

module.exports = {
    /**
     * Returns cancel auth status
     * @params {dw.order.Order} Order object
     * @returns {String} cancel auth status
     */
    cancelAuthorization: function (order) {
        var CancelAuthService = require("*/cartridge/scripts/services/CancelAuthService");
        var cancelAuthHelper = require("*/cartridge/scripts/helpers/cancelAuthHelper");
        var cancelAuthStatus = "ERROR";

        try {
            var cancelAuthStatusResp = CancelAuthService.callCancelAuthService(cancelAuthHelper.getHeaders(), cancelAuthHelper.getCancelAuthRequestBody(order));
            var cancelAuthRespBody = cancelAuthStatusResp.response ? require("*/cartridge/scripts/helpers/json").parse(cancelAuthStatusResp.response) : null;
            if (cancelAuthStatus.error) {
                Logger.error("Cancel Auth Failed for Order: {0}. Some error occured.", order.getOrderNo());
            } else if (cancelAuthRespBody && cancelAuthRespBody.authCancel) {
                cancelAuthStatus = cancelAuthRespBody.authCancel;
            } else {
                Logger.info("Cancel auth status not found for  Order: {0}", order.getOrderNo());
            }

            return cancelAuthStatus;

        } catch (error) {
            Logger.error("Error occurred while making call to cancel authorization service. Error {0}, Stack Trace:{1}", error.message, error.stack);
        }

    }
};
