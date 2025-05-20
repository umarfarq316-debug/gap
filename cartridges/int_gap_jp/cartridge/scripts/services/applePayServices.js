"use strict";

// API Includes
const Logger = require("dw/system/Logger");

// Script module includes
const APIConstants = require("*/cartridge/scripts/APIConstants");
const GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");

function setTokenData(event) {
    var tokenData = {
        "token": {
            "payment_data": {
                "data": event.payment.token.paymentData.data,
                "header": {
                    "ephemeral_public_key": event.payment.token.paymentData.header.ephemeralPublicKey,
                    "public_key_hash": event.payment.token.paymentData.header.publicKeyHash,
                    "transaction_id": event.payment.token.paymentData.header.transactionId
                },
                "signature": event.payment.token.paymentData.signature,
                "version": event.payment.token.paymentData.version
            }
        }
    };
    return tokenData;
}

/**
 * This method builds the HTTP call to save address service and post the address
 *
 * @param {Object} addressObj - address object to be sent to save address service
 * @returns {Object}
 */
function getDecryptedPaymentInfo(tokenData) {
    var JSONHelper = require("*/cartridge/scripts/helpers/json");
    var applePayLogger = require("dw/system/Logger").getLogger("applepay", "applepay");
    var AuthHelper = require("*/cartridge/scripts/login/auth");
    //POPULATE HEADERS
    var headers = {};
    try {
        var accessToken = AuthHelper.getOAuthAccessToken();
        var isGAPBrand = require("*/cartridge/scripts/helpers/brand").isGAPBrand();
        var Site = require("dw/system/Site");
        var gapHostName = Site.current.preferences.custom.gapHostName;
        var brHostName = Site.current.preferences.custom.brHostName;
        if (!accessToken) {
            var anonymousAccessToken = AuthHelper.obtainAnonymousAccessToken("GapAnonymousAuthentication");
            if (!anonymousAccessToken) {
                Logger.error("Attempted to call {0} without access token", APIConstants.CC_AUTH_FRAUD_SERVICE);
            } else {
                // headers.Authorization  =  "Bearer " + anonymousAccessToken;
                headers = {
                    "Authorization": "Bearer " + anonymousAccessToken,
                    "Content-Type": APIConstants.CONTENT_TYPE_JSON
                };
                applePayLogger.info("Anonymous token: ", anonymousAccessToken);
            }
        } else {
            headers = {
                "Authorization": "Bearer " + accessToken,
                "Content-Type": APIConstants.CONTENT_TYPE_JSON
            };
            // headers.Authorization = "Bearer " + accessToken;
        }
        headers["X-Secure"] = "VaultId";
        if (isGAPBrand) {
            headers["origin"] = gapHostName;
        } else {
            headers["origin"] = brHostName;
        }
        // HTTP call to Address service
        applePayLogger.info("Token Data object: ", JSONHelper.stringify(tokenData));
        // applePayLogger.info("Token Data stringify: ", JSONHelper.parse(tokenData));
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
    getDecryptedPaymentInfo: getDecryptedPaymentInfo,
    setTokenData: setTokenData    
};
