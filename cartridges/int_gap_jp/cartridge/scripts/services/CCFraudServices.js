//API Includes
var Logger = require("dw/system/Logger").getLogger("GapCCFraudValidation");

module.exports = {
    // Returns GapServicesManager instance for the Fraud Validation Service
    callFraudValidationService: function (order, authorization) {
        var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
        var APIConstants = require("*/cartridge/scripts/APIConstants");
        var ccFraudValidationHelper = require("*/cartridge/scripts/helpers/fraudValidationHelper");
        var ccFraudValidationResponse = {
            error: true
        };

        try {

            var headers = ccFraudValidationHelper.getRequestHeaders();
            var ccFraudStatusSvc = GapServicesManager.post(APIConstants.CC_FRAUD_CHECK_SERVICE).setHeaders(headers);

            var fraudValidationRequestBody = ccFraudValidationHelper.getFraudValidationRequestBody(order, authorization);
            ccFraudValidationResponse = ccFraudStatusSvc.send({"body": fraudValidationRequestBody});

        } catch (error) {
            Logger.error(error);
        }

        return ccFraudValidationResponse;
    }
};
