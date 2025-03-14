"use strict";

// API Includes
const Logger = require("dw/system/Logger");

/**
 * Gets the headers object for services
 *
 * @param {String} serviceName - service name
 * @returns {Object}
 */
function getServiceHeaders(serviceName) {
    var APIConstants = require("*/cartridge/scripts/APIConstants");
    var AuthHelper = require("*/cartridge/scripts/login/auth");

    var accessToken = AuthHelper.getOAuthAccessToken();

    // Checks the auth object and prevents the HTTP call if auth object or token is empty
    if (!accessToken) {
        Logger.error("Attempted to call {0} without access token", serviceName);

        return;
    }

    return {
        "Authorization": "Bearer " + accessToken,
        "Content-Type": APIConstants.CONTENT_TYPE_JSON
    };
}
/**
 * Gets the headers object for services
 *
 * @param {String} serviceName - service name
 * @returns {Object}
 */
function getAppleServiceHeaders(serviceName, transactionIdentifier) {
    var APIConstants = require("*/cartridge/scripts/APIConstants");
    var AuthHelper = require("*/cartridge/scripts/login/auth");

    var accessToken = AuthHelper.getOAuthAccessToken();

    // Checks the auth object and prevents the HTTP call if auth object or token is empty
    if (!accessToken) {
        Logger.error("Attempted to call {0} without access token", serviceName);

        return;
    }

    return {
        "Authorization": "Bearer " + accessToken,
        "Content-Type": APIConstants.CONTENT_TYPE_JSON,
        "X-Secure" : transactionIdentifier
    };
}

/**
 * Gets the headers object for profile services
 *
 * @param {String} serviceName - service name
 * @returns {Object}
 */
function getProfileServiceHeaders(serviceName) {
    var JSONHelper = require("*/cartridge/scripts/helpers/json");
    var preferences = require("*/cartridge/scripts/helpers/preference");

    var profileServiceHeaders = JSONHelper.parse(preferences.getValue("profileServiceHeaders"));
    var headers = getServiceHeaders(serviceName);

    if (profileServiceHeaders && profileServiceHeaders.appName) {
        headers["X-App-Name"] = profileServiceHeaders.appName;
    }

    if (profileServiceHeaders && profileServiceHeaders.apiVersion) {
        headers["X-Profile-Api-Version"] = profileServiceHeaders.apiVersion;
    }

    return headers;
}
/**
 * Gets the headers object for profile services
 *
 * @param {String} serviceName - service name
 * @returns {Object}
 */
function getProfileDeleteServiceHeaders(serviceName) {
    var JSONHelper = require("*/cartridge/scripts/helpers/json");
    var preferences = require("*/cartridge/scripts/helpers/preference");

    var profileServiceHeaders = JSONHelper.parse(preferences.getValue("profileServiceHeaders"));
    var headers = getServiceHeaders(serviceName);

    if (profileServiceHeaders && profileServiceHeaders.appName) {
        headers["X-App-Name"] = profileServiceHeaders.appName;
    }

    return headers;
}

/**
 * Gets the headers object for profile services
 *
 * @param {String} serviceName - service name
 * @returns {Object}
 */
function getapplePayDecryptServiceHeaders(transactionIdentifier, serviceName) {
    
    var headers = getAppleServiceHeaders(serviceName, transactionIdentifier);
    
    return headers;
}

module.exports = {
    getServiceHeaders: getServiceHeaders,
    getProfileServiceHeaders: getProfileServiceHeaders,
    getProfileDeleteServiceHeaders: getProfileDeleteServiceHeaders,
    getapplePayDecryptServiceHeaders: getapplePayDecryptServiceHeaders
};
