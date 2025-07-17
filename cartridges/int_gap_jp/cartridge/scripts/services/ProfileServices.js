"use strict";
/*global request*/

// API Includes
const Logger = require("dw/system/Logger");

// Script module includes
const APIConstants = require("*/cartridge/scripts/APIConstants");
const brandHelper = require("*/cartridge/scripts/helpers/brand");
const preferences = require("*/cartridge/scripts/helpers/preference");
const JSONHelper = require("*/cartridge/scripts/helpers/json");
var Enums = require("*/cartridge/scripts/helpers/enum");
var serviceHelper = require("*/cartridge/scripts/helpers/serviceHelper");
var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
var AuthHelper = require("*/cartridge/scripts/login/auth");

var brandCodeMap = preferences.getValue("brandCodeMap");
var brandCodes = JSONHelper.parse(brandCodeMap);
var activeBrandID = brandHelper.getActiveBrandId();
var currentBrandCode = brandCodes[activeBrandID] || Enums.Brand.BRAND_CODE_DEFAULT;
var marketCode = preferences.getValue("countryCode").value;

/**
 * This method builds the HTTP call to get profile service and returns the user profile
 *
 * @returns {Object}
 */
function getUserProfile() {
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
    try {
        var headers = serviceHelper.getProfileServiceHeaders(APIConstants.CUSTOMER_POST_SERVICE);
        var externalCustomerID = AuthHelper.getExternalCustomerID();
        if (customer.authenticated && empty(externalCustomerID)) {
            externalCustomerID = customer.profile && customer.profile.credentials.externalID ? customer.profile.credentials.externalID : "";
        }
        Logger.info("externalCustomerID while profile update: " + externalCustomerID);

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

/**
 * Create customer account in GapTech system
 *
 * @returns {Object} The api response
 */
function deleteCustomerAccount(registrationFormObj) {
    var deleteData = deleteAccountRequestObject(registrationFormObj);

    return deleteProfile(deleteData);
}

/**
 * Delete customer account in GapTech system
 *
 * @param {Object} deleteData - The data required for profile deletion
 * @returns {Object} The API response
 */
function deleteProfile(deleteData) {
    try {
        var headers = serviceHelper.getProfileDeleteServiceHeaders(APIConstants.OAUTH_USER_DEL_SERVICE);
        var response = GapServicesManager.post(APIConstants.OAUTH_USER_DEL_SERVICE)
            .setHeaders(headers)
            .send({ body: deleteData });

        return response;

    } catch (err) {
        Logger.error(err);
        return {
            error: true,
            message: err.toString()
        };
    }
}

/**
 * Create Request data for account creation api call
 * @param {object} registrationFormObj
 * @returns {object}
 */
function deleteAccountRequestObject(ObjData) {
    return {
        "emailAddress": ObjData.emailAddress,
        "correlationId": ObjData.correlationId,
        "requestId": ObjData.requestId,
        "requestType": ["EPSILON", "LOYALTY_DB", "CCPS", "LOYALTY_PROFILE", "ECOM_PROFILE"]
    };
}

/**
 * This method builds the HTTP call to update email service
 *
 * @param {Object} emailAddress - New email address
 * @returns {Object}
 */
function updateEmailAddress(emailAddress) {

    try {
        var headers = serviceHelper.getProfileServiceHeaders(APIConstants.CUSTOMER_POST_SERVICE);
        var externalCustomerID = AuthHelper.getExternalCustomerID();

        if (empty(headers) || empty(externalCustomerID)) {
            return { error: true };
        }

        var path = externalCustomerID;
        headers["X-HTTP-Method-Override"] = APIConstants.HTTPMethodPATCH;

        // HTTP call to Profile service
        return GapServicesManager.post(APIConstants.CUSTOMER_CREDENTIALS)
            .setPath(path)
            .setHeaders(headers)
            .send({
                body: {
                    newEmailAddress: emailAddress,
                    brandCode: brandCodes[activeBrandID]
                }
            });
    } catch (err) {
        Logger.error(err);

        return {
            error: true,
            message: err.toString()
        };
    }
}

/**
 * This method builds the HTTP call to update password service
 *
 * @param {Object} result - This object contains old and new passwords
 * @returns {Object}
 */
function updateUserPassword(result) {
    var locale = require("dw/system/Site").getCurrent().defaultLocale;

    try {
        // HTTP service call
        return GapServicesManager.post(APIConstants.CUSTOMER_CREDENTIALS)
            .setPath(AuthHelper.getExternalCustomerID())
            .setHeaders({
                "X-HTTP-Method-Override": APIConstants.HTTPMethodPATCH,
                "Content-Type": APIConstants.CONTENT_TYPE_JSON,
                "Authorization": "Bearer " + AuthHelper.getOAuthAccessToken()
            })
            .send({
                body: {
                    oldPassword: result.currentPassword,
                    newPassword: result.newPassword,
                    brandCode: brandCodes[activeBrandID],
                    locale: locale
                }
            });
    } catch (err) {
        Logger.error(err);

        return {
            error: true,
            message: err.toString()
        };
    }
}

/**
 * Submits a request to Gap Services to send a password reset email
 * @param {String} email
 * @returns {Object} Http Response
 */
function sendPasswordResetEmail(email) {
    try {
        var URLUtils = require("dw/web/URLUtils");

        var resetLinkRequest = GapServicesManager.post(APIConstants.CUSTOMER_CREDENTIALS)
            .setPath(APIConstants.PASSWORD_RESET_EMAIL_ENDPOINT)
            .setHeaders(getStandardRequestHeader())
            .send({
                body: {
                    emailAddress: email,
                    redirectURL: URLUtils.https("Account-DoSetNewPassword").toString(),
                    brandCode: currentBrandCode,
                    marketCode: marketCode,
                    locale: request.locale
                }
            });

        return resetLinkRequest;
    } catch (err) {
        Logger.error(err.message + " : " + err.stack);

        return {
            error: true,
            message: err.toString()
        };
    }
}

/**
 * Validates the password reset link sent to the customer
 * @param {SfraRequest} req
 * @returns {Object} Http Response
 */
function validatePasswordResetLink(req) {
    try {
        var prl = req.querystring.prl;

        var result = GapServicesManager.get(APIConstants.CUSTOMER_CREDENTIALS)
            .setPath(APIConstants.PASSWORD_RESET_VALIDATION_ENDPOINT + prl)
            .setHeaders(getStandardRequestHeader())
            .send({});

        return {
            error: result.error,
            response: result.parseJSON()
        };
    } catch (err) {
        Logger.error(err.message + " : " + err.stack);

        return {
            error: err,
            response: null
        };
    }
}

/**
 * Saves the new password of the customer to the Gap profile systems
 * @param {String} externalCustomerID
 * @param {String} oneTimeCode
 * @param {String} newPassword
 * @returns {Object}
 */
function setNewPassword(externalCustomerID, oneTimeCode, newPassword) {
    try {
        var result = GapServicesManager.put(APIConstants.CUSTOMER_CREDENTIALS)
            .setPath(externalCustomerID + "/" + APIConstants.PASSWORD_RESET_SAVE_ENDPOINT)
            .setHeaders(getStandardRequestHeader())
            .send({
                body: {
                    onetimeCode: oneTimeCode,
                    newPassword: newPassword,
                    brandCode: currentBrandCode,
                    locale: request.locale
                }
            });

        var serviceUnavailable = false;

        if (result.error) {
            var errorCodeList = [2, 9, 24, 25, 27, 60]; // known error codes
            var resultError = JSONHelper.parse(result.error.message);

            // checks if no error code available or error code is not in the list of known error codes
            // if so then assume service is down or unavailable
            if (empty(resultError.errorCode) || resultError.errorCode && errorCodeList.indexOf(resultError.errorCode) == -1) {
                serviceUnavailable = true;
            }
        }

        return {
            error: result.error,
            response: result.parseJSON(),
            serviceUnavailable: serviceUnavailable
        };
    } catch (err) {
        Logger.error(err.message + " : " + err.stack);

        return {
            error: err,
            response: null,
            serviceUnavailable: false
        };
    }
}

// Returns the standard API headers
// @private
function getStandardRequestHeader() {
    return {
        "Content-Type": APIConstants.CONTENT_TYPE_JSON,
        "Accept": APIConstants.CONTENT_TYPE_JSON,
        "ApiKey": preferences.getValue("gapApigeeApiKey")
    };
}

module.exports = {
    getUserProfile: getUserProfile,
    updateUserProfile: updateUserProfile,
    updateEmailAddress: updateEmailAddress,
    updateUserPassword: updateUserPassword,
    sendPasswordResetEmail: sendPasswordResetEmail,
    validatePasswordResetLink: validatePasswordResetLink,
    setNewPassword: setNewPassword,
    deleteCustomerAccount: deleteCustomerAccount
};
