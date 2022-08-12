"use strict";

// API Includes
const Logger = require("dw/system/Logger");

// Script module includes
const APIConstants = require("*/cartridge/scripts/APIConstants");
const GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
var AuthHelper = require("*/cartridge/scripts/login/auth");
var serviceHelper = require("*/cartridge/scripts/helpers/serviceHelper");

/**
 * This method builds the HTTP call to save credit card service and post the request
 *
 * @param {Object} creditCardObj - credit card object to be sent to save credit card service
 * @param {String} countryCode - current country code
 * @returns {Object}
 */
function saveCreditCard(creditCardObj, countryCode) {
    // Check the credit card object and prevents the HTTP call if the object is empty
    if (empty(creditCardObj)) {
        return { error: true };
    }

    try {
        var headers = serviceHelper.getServiceHeaders(APIConstants.CC_SAVE_SERVICE);
        var externalCustomerID = AuthHelper.getExternalCustomerID();

        if (empty(headers) || empty(externalCustomerID)) {
            return { error: true };
        }

        var path = "/" + externalCustomerID + APIConstants.CREDIT_CARDS_SERVICE_ENDPOINT + "?marketCode=" + countryCode;

        // HTTP call to Save Credit Card service
        return GapServicesManager.post(APIConstants.CC_SAVE_SERVICE).setPath(path).setHeaders(headers).send({ body: creditCardObj });
    } catch (err) {
        Logger.error(err);

        return {
            error: true,
            message: err.toString()
        };
    }
}

/**
 * This method builds the HTTP call to get saved addresses service and returns the address list
 *
 * @param {string} countryCode - the associated Site countryCode
 * @returns {Object}
 */
function getCreditCardsList(countryCode) {
    try {
        var headers = serviceHelper.getServiceHeaders(APIConstants.CUSTOMER_GET_SERVICE);
        var externalCustomerID = AuthHelper.getExternalCustomerID();

        if (empty(headers) || empty(externalCustomerID)) {
            return { error: true };
        }

        var path = "/" + externalCustomerID + APIConstants.CREDIT_CARDS_SERVICE_ENDPOINT + "?countryCode=" + countryCode;

        // HTTP call to Address service
        return GapServicesManager.get(APIConstants.CUSTOMER_GET_SERVICE).setPath(path).setHeaders(headers).send({});
    } catch (err) {
        Logger.error(err);

        return {
            error: true,
            message: err.toString()
        };
    }
}

/**
 * Makes a HTTP call to GAP profile credit card service to update a existing credit card info
 *
 * @param {String} addressId
 * @param {Object} creditCardObj
 * @param {String} creditCardID
 * @returns
 */
function updateCreditCard(addressId, creditCardObj, creditCardID) {
    // Check the credit card object and prevents the HTTP call if the object is empty
    if (empty(creditCardObj)) {
        return { error: true };
    }

    try {
        var SEPARATOR = "/";
        var headers = serviceHelper.getServiceHeaders(APIConstants.CC_SAVE_SERVICE);

        // HTTP Method Override. Allows POST to be implemented as PATCH.
        headers["X-HTTP-Method-Override"] = APIConstants.HTTPMethodPATCH;

        var externalCustomerID = AuthHelper.getExternalCustomerID();

        if (empty(headers) || empty(externalCustomerID)) {
            return { error: true };
        }

        var path = SEPARATOR + externalCustomerID + APIConstants.CREDIT_CARDS_SERVICE_ENDPOINT
            + SEPARATOR + creditCardID + APIConstants.ADDRESS_SERVICE_ENDPOINT + SEPARATOR + addressId;

        // HTTP Patch call to GAP profile credit card service
        return GapServicesManager.post(APIConstants.CC_SAVE_SERVICE)
            .setPath(path)
            .setHeaders(headers)
            .send({ body: creditCardObj });
    } catch (err) {
        Logger.error(err.message + " : " + err.stack);

        return {
            error: true,
            message: err.toString()
        };
    }
}

module.exports = {
    saveCreditCard: saveCreditCard,
    updateCreditCard: updateCreditCard,
    getCreditCardsList: getCreditCardsList
};
