"use strict";

// dw scripts
var Logger = require("dw/system/Logger");

// script module
var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
var ApiConstants = require("*/cartridge/scripts/APIConstants");
var StringBuilder = require("*/cartridge/scripts/util/stringHelpers").StringBuilder;

/**
 * @method createHMACAuthString
 * helper method creates HMAC auth string
 *
 * @param {Object} payload - payload
 * @returns {string} HMAC auth string
 */
exports.createHMACAuthString = function (payload) {
    try {
        var UUIDUtils = require("dw/util/UUIDUtils");
        var Mac = require("dw/crypto/Mac");
        var Encoding = require("dw/crypto/Encoding");
        var MessageDigest = require("dw/crypto/MessageDigest");
        var Bytes = require("dw/util/Bytes");

        var paymentHelper = require("*/cartridge/scripts/helpers/paymentHelper");
        var apiConfigs = paymentHelper.getBluefinApiConfig();
        var hmacKey = apiConfigs.hmacKey;
        var partnerID = apiConfigs.partnerID;

        var hmac = new Mac(Mac.HMAC_SHA_256);
        var msgDigest = new MessageDigest(MessageDigest.DIGEST_SHA_256);

        var nonce = UUIDUtils.createUUID();
        var timestamp = Math.round(new Date().getTime()/1000);

        var contentString = new StringBuilder().append("{")
            .append("\"bfid\":\"").append(payload.body.bfid)
            .append("\"").append("}")
            .toString();

        var contentMessage = msgDigest.digestBytes(new Bytes(contentString));

        var contentHash = Encoding.toHex(contentMessage);

        var stringToHash = new StringBuilder().append(ApiConstants.HTTPMethodPOST)
            .append(" ").append(ApiConstants.BLUEFIN_TOKEN_READ_ENDPOINT)
            .append("\n").append(nonce).append("\n")
            .append(timestamp).append("\n\n")
            .append(contentHash)
            .toString();

        var hmacHash = hmac.digest(stringToHash, Encoding.fromBase64(hmacKey).toString());

        var responseHash = Encoding.toHex(hmacHash);

        return new StringBuilder()
            .append("Hmac username=\"").append(partnerID).append("\", ")
            .append("nonce=\"").append(nonce).append("\", ")
            .append("timestamp=\"").append(timestamp).append("\", ")
            .append("response=\"").append(responseHash).append("\"")
            .toString();
    } catch (err) {
        Logger.error(err);

        return "";
    }
};


/**
 * @method createBasicAuthHeader
 * method creates basic auth string using patner ID and partner key
 *
 * @returns {string} basic auth string
 */
exports.createBasicAuthHeader = function () {
    try {
        var paymentHelper = require("*/cartridge/scripts/helpers/paymentHelper");
        var apiConfigs = paymentHelper.getBluefinApiConfig();

        var Encoding = require("dw/crypto/Encoding");
        var Bytes = require("dw/util/Bytes");

        var stringToEncode = new StringBuilder()
            .append(apiConfigs.partnerID)
            .append(":")
            .append(apiConfigs.partnerKey)
            .toString();

        var encodedCreds = Encoding.toBase64(new Bytes(stringToEncode));

        return new StringBuilder().append("Basic ").append(encodedCreds).toString();
    } catch (err) {
        Logger.error(err);

        return "";
    }
};

/**
 * @method getPaymentToken
 * method calls the shieldconex API to retirive the tokenized card info for the given bluefin token iD
 * @param {*} payload
 * @param {*} authHeader
 *
 * @returns {object} api response
 */
exports.getPaymentToken = function (payload, authHeader) {
    try {
        var tokenResponse = GapServicesManager.post(ApiConstants.BLUEFIN_PAYMENT_TOKEN_SERVICE)
            .setHeaders({
                "Authorization": authHeader,
                "Accept": ApiConstants.CONTENT_TYPE_JSON,
                "Content-Type": ApiConstants.CONTENT_TYPE_JSON
            })
            .send(payload);

        return tokenResponse;
    } catch (err) {
        Logger.error(err);

        return {
            error: err
        };
    }
};

/**
 * @method getCreditCardVaultID
 * Helper method makes request to gaptech vault services to get the vault id for the credit card
 * @param {Object} payload
 *
 * @returns {object} api response
 */
exports.getCreditCardVaultID = function (token, tokenID) {
    try {
        var AuthHelper = require("*/cartridge/scripts/login/auth");
        var accessToken = AuthHelper.getOAuthAccessToken();
        var headers = {
            "Content-Type": ApiConstants.CONTENT_TYPE_JSON,
            "Accept": ApiConstants.CONTENT_TYPE_JSON
        };

        if (!accessToken) {
            Logger.error("Attempted to call {0} without an AccessToken", ApiConstants.CC_TOKEN_SERVICE);
        } else {
            headers.Authorization = "Bearer " + accessToken;
        }

        var payload = [{
            "token": token,
            "tokenId": tokenID,
            "returnType": "VAULT_ID",
            "index": 0
        }];

        var vaultResponse = GapServicesManager.post(ApiConstants.CC_TOKEN_SERVICE)
            .setPath(ApiConstants.CREDIT_CARD_BLUEFIN_VAULT_IDS_ENDPOINT)
            .setHeaders(headers)
            .send({
                body:payload
            });

        return vaultResponse;
    } catch (err) {
        Logger.error(err);

        return {
            error: err
        };
    }
};

