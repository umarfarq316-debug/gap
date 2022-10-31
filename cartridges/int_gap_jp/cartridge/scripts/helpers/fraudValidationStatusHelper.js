"use strict";

//API Includes
var Logger = require("dw/system/Logger").getLogger("GapCCFraudValidation");

function getCCFraudValidationStatus(order, ccAuthResBody) {
    var Enums = require("*/cartridge/scripts/helpers/enum");
    var fraudValidationCode = Enums.CC_FRAUD_VALIDATION_CODE.NotValidated;

    try {
        var authorization = ccAuthResBody && ccAuthResBody.authorizations && ccAuthResBody.authorizations.length > 0 ? ccAuthResBody.authorizations[0] : {};
        var ccFraudServices = require("*/cartridge/scripts/services/CCFraudServices");
        var fvResponse = ccFraudServices.callFraudValidationService(order, authorization);
        var fvResponseBody = fvResponse.response ? require("*/cartridge/scripts/helpers/json").parse(fvResponse.response) : null;

        if (fvResponseBody && fvResponseBody.fraudValidationResponseDetail && fvResponseBody.fraudValidationResponseDetail.validationCode !== Enums.CC_FRAUD_VALIDATION_CODE.Accept) {
            Logger.info("CC fraud validation is not Accept for Order- {0}, responseCode- {1}, fraudStatusCode - {2}", order.getOrderNo(), fvResponseBody.fraudValidationResponseDetail.responseCode, fvResponseBody.fraudValidationResponseDetail.validationCode);
        }

        fraudValidationCode = fvResponseBody && fvResponseBody.fraudValidationResponseDetail && fvResponseBody.fraudValidationResponseDetail.validationCode ? fvResponseBody.fraudValidationResponseDetail.validationCode : fraudValidationCode;
    } catch (error) {
        Logger.error(error);
    }

    return fraudValidationCode;
}

module.exports = {
    getCCFraudValidationStatus: getCCFraudValidationStatus
};
