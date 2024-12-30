"use strict";

// API Includes
const Logger = require("dw/system/Logger");
const Resource = require("dw/web/Resource");

// Script module includes
const APIConstants = require("*/cartridge/scripts/APIConstants");
const GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");

/**
 * This method builds the HTTP call to save address service and post the address
 *
 * @param {Object} addressObj - address object to be sent to save address service
 * @returns {Object}
 */
function getDecryptedPaymentInfo(tokenData, headers) {
    var AuthHelper = require("*/cartridge/scripts/login/auth");
    var serviceHelper = require("*/cartridge/scripts/helpers/serviceHelper");

    // Checks the address object and prevents the HTTP call if address fields are empty
    if (empty(tokenData)) {
        Logger.error(Resource.msg("encrypted.Token.not.found", "applepay", null));

        return { error: true };
    }

    try {
        var externalCustomerID = AuthHelper.getExternalCustomerID();
        var transactionIdentifier = tokenData.token.payment_data.header.transaction_id;
        headers = serviceHelper.getapplePayDecryptServiceHeaders(transactionIdentifier, APIConstants.APPLEPAY_DECRYPT_TOKEN_SERVICE);

        if (empty(headers) || empty(externalCustomerID)) {
            return { error: true };
        }


        // HTTP call to Address service
        return GapServicesManager.post(APIConstants.APPLEPAY_DECRYPT_TOKEN_SERVICE)
            .setHeaders(headers)
            .send({ body: tokenData });
    } catch (err) {
        Logger.error(err);

        return {
            error: true,
            message: err.toString()
        };
    }
}
module.exports = {
    getDecryptedPaymentInfo: getDecryptedPaymentInfo
};
