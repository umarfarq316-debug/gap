"use strict";

//Scripts Includes
var APIConstants = require("int_gap_jp/cartridge/scripts/APIConstants");
var GapServicesManager = require("int_gap_jp/cartridge/scripts/services/GapServicesManager");
var preferenceHelper = require("*/cartridge/scripts/helpers/preference");

//API Includes
var Logger = require("dw/system/Logger").getLogger("GapCCTokenization");

module.exports = {

    /**
     * Returns GapServicesManager instance for then CC Token(VaultId) Service
     * @returns {Object} token service object
     */
    getTokenService: function () {
        var headers = {
            "Content-Type": APIConstants.CONTENT_TYPE_JSON,
            "Accept": APIConstants.CONTENT_TYPE_JSON
        };
        var gapApigeeApiKey = preferenceHelper.getValue("gapApigeeApiKey");

        if (!gapApigeeApiKey) {
            Logger.error("Attempted to call {0} without an API key", APIConstants.CC_TOKEN_SERVICE);
        } else {
            headers.ApiKey = gapApigeeApiKey;
        }

        return GapServicesManager.post(APIConstants.CC_TOKEN_SERVICE)
            .setPath(APIConstants.CREDIT_CARD_VAULT_IDS_ENDPOINT)
            .setHeaders(headers);
    },

    /**
     * Returns request body for Get Vault ID service call
     * @param {Object} paymentInformation - payment information for Credit Card
     * @return {Object} request body for Get Vauld ID service call
     */
    getVaultIDRequestBody: function (paymentInformation) {
        var getVaultIDReqBody = {};
        getVaultIDReqBody.type = "CREDIT_CARD_NUMBER";
        getVaultIDReqBody.plaintext = paymentInformation.cardNumber.value;
        getVaultIDReqBody.index = 0;

        return [getVaultIDReqBody];
    }
};
