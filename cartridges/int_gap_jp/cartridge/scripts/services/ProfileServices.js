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

    if (empty(externalCustomerID)) {
        return { error: true };
    }

    return AuthHelper.obtainUserInfo(externalCustomerID, accessToken);
}

/**
 * This method builds the HTTP call to update profile service
 *
 * @param {Object} profileObj - profile object to be sent to update profile service
 * @returns {Object}
 */
function updateUserProfile(profileObj) {
    var AuthHelper = require("*/cartridge/scripts/login/auth");
    var serviceHelper = require("*/cartridge/scripts/helpers/serviceHelper");
    var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");

    try {
        var headers = serviceHelper.getProfileServiceHeaders(APIConstants.CUSTOMER_POST_SERVICE);
        var externalCustomerID = AuthHelper.getExternalCustomerID();

        if (empty(headers) || empty(externalCustomerID)) {
            return { error: true };
        }

        var path = "/" + externalCustomerID;
        headers["Accept"] = APIConstants.CONTENT_TYPE_JSON;
        headers["X-HTTP-Method-Override"] = APIConstants.HTTPMethodPATCH;
        headers["externalCustomerId"] = externalCustomerID;

        // HTTP call to Profile service
        return GapServicesManager.post(APIConstants.CUSTOMER_POST_SERVICE)
            .setPath(path)
            .setHeaders(headers)
            .send({ body: profileObj });
    } catch (err) {
        Logger.error(err);

        return {
            error: true,
            message: err.toString()
        };
    }
}

module.exports = {
    getUserProfile: getUserProfile,
    updateUserProfile: updateUserProfile
};
