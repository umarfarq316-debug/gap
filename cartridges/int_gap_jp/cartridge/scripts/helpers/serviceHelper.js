"use strict";

// API Includes
const Logger = require("dw/system/Logger");

/**
 * Gets the headers object for address services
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

module.exports = {
    getServiceHeaders: getServiceHeaders
};
