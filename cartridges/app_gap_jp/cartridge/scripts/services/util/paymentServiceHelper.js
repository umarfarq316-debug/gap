//Scripts Includes
var APIConstants = require("int_gap_jp/cartridge/scripts/APIConstants");
var GapServicesManager = require("int_gap_jp/cartridge/scripts/services/GapServicesManager");

//API Includes
var Logger = require("dw/system/Logger").getLogger("GapCCPayment");

function getTokenService() {
    return GapServicesManager.post(APIConstants.CC_TOKEN_SERVICE, getVaultIDSettings());
}

/**
 * Settings/headers for Get Vault ID service call
 * @return {Object} setting for vauld id service call
 */
function getVaultIDSettings() {
    var settings = {};
    settings.headers = {
        "Content-Type": APIConstants.CONTENT_TYPE_JSON,
        "Accept": APIConstants.CONTENT_TYPE_JSON
    };

    var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
    var gapApigeeApiKey = preferenceHelper.getValue("gapApigeeApiKey");

    if (!gapApigeeApiKey) {
        Logger.error("Attempted to call {0} without an API key", APIConstants.CC_TOKEN_SERVICE);

        return settings;
    }

    settings.headers.ApiKey = gapApigeeApiKey;

    return settings;
}

/**
 * Returns request body for Get Vault ID service call
 * @param {Object} paymentInformation - payment information for Credit Card
 * @return {Object} request body for Get Vauld ID service call
 */
function getVaultIDRequestBody(paymentInformation) {
    var getVaultIDReqBody = {};
    getVaultIDReqBody.type = "CREDIT_CARD_NUMBER";
    getVaultIDReqBody.plaintext = paymentInformation.cardNumber.value;
    getVaultIDReqBody.index = 0;

    return [getVaultIDReqBody];
}
module.exports = {
    getTokenService: getTokenService,
    getVaultIDRequestBody: getVaultIDRequestBody
};
