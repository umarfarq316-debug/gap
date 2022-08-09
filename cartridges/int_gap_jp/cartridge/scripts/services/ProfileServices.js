"use strict";

// API Includes
const Logger = require("dw/system/Logger");

// Script module includes
const APIConstants = require("*/cartridge/scripts/APIConstants");

/**
 * This method builds the HTTP call to get profile service and returns the user profile
 *
 * @returns {Object}
 */
function getUserProfile() {
    var AuthHelper = require("*/cartridge/scripts/login/auth");
    var accessToken = AuthHelper.getOAuthAccessToken();

    // Checks the auth object and prevents the HTTP call if auth object or token is empty
    if (!accessToken) {
        Logger.error("Attempted to call {0} without access token", APIConstants.OAUTH_USER_INFO_SERVICE);

        return;
    }

    var externalCustomerID = AuthHelper.getExternalCustomerID();

    return AuthHelper.obtainUserInfo(externalCustomerID, accessToken);
}

module.exports = {
    getUserProfile: getUserProfile
};
