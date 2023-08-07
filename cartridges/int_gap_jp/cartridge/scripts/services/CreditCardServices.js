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
        var headers = serviceHelper.getProfileServiceHeaders(APIConstants.CC_SAVE_SERVICE);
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
        var headers = serviceHelper.getProfileServiceHeaders(APIConstants.CUSTOMER_GET_SERVICE);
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
        var headers = serviceHelper.getProfileServiceHeaders(APIConstants.CC_SAVE_SERVICE);

        // HTTP Method Override. Allows POST to be implemented as PATCH.
        headers["X-HTTP-Method-Override"] = APIConstants.HTTPMethodPATCH;

        var externalCustomerID = AuthHelper.getExternalCustomerID();

        if (empty(headers) || empty(externalCustomerID)) {
            return { error: true };
        }

        var path = SEPARATOR + externalCustomerID + APIConstants.CREDIT_CARDS_SERVICE_ENDPOINT
            + SEPARATOR + creditCardID + APIConstants.ADDRESS_SERVICE_ENDPOINT + SEPARATOR + addressId;

        // HTTP Patch call to GAP profile credit card service
        var httpResponse = GapServicesManager.post(APIConstants.CC_SAVE_SERVICE)
            .setPath(path)
            .setHeaders(headers)
            .send({ body: creditCardObj });

        return httpResponse;
    } catch (err) {
        Logger.error(err.message + " : " + err.stack);

        return {
            error: true,
            message: err.toString()
        };
    }
}

/**
 * Makes HTTP delete request to GAPTECH profile services to delete a saved credit card
 * @param {String} uuid
 * @param {String} addressId
 */
function removeCreditCard(uuid, addressId) {
    try {
        var SEPARATOR = "/";
        var headers = serviceHelper.getServiceHeaders(APIConstants.CC_SAVE_SERVICE);
        var externalCustomerID = AuthHelper.getExternalCustomerID();

        var serviceProfileHeaders = serviceHelper.getProfileServiceHeaders(APIConstants.CC_SAVE_SERVICE);
        headers["X-Profile-Api-Version"] = serviceProfileHeaders["X-Profile-Api-Version"];
        headers["X-App-Name"] = serviceProfileHeaders["X-App-Name"];

        // Check if any of below info missing or not valid and prevents the HTTP call to GAP profile credit card service.
        //  1. HTTP headers
        //  2. externalCustomerID
        //  3. credit card uuid
        //  4. billing address ID
        if (empty(headers) || empty(externalCustomerID) || empty(uuid) || empty(addressId)) {
            return { error: true };
        }

        // HTTP URI path to be appended to the base URL
        var path = SEPARATOR + externalCustomerID + APIConstants.CREDIT_CARDS_SERVICE_ENDPOINT
            + SEPARATOR + uuid + APIConstants.ADDRESS_SERVICE_ENDPOINT
            + SEPARATOR + addressId;

        // HTTP delete call to GAP profile credit card service
        var httpResponse =  GapServicesManager.delete(APIConstants.CC_SAVE_SERVICE)
            .setPath(path)
            .setHeaders(headers)
            .send({});

        return httpResponse;
    } catch (err) {
        Logger.error(err.message + " : " + err.stack);

        return {
            error: true,
            message: err.toString()
        };
    }
}

/**
 * Makes HTTP get request to GAPTECH payment transactions service to get the payment ifo for the transaction id or order ID
 * @param {Object} params - request parameters
 * @param {string} params.transactionID - transaction ID
 * @param {string} params.orderID - order ID
 */
function searchOrderPaymentTransactions(params) {
    var UrlsHelper = require("*/cartridge/scripts/helpers/url.js");

    try {
        var SEPARATOR = "/";
        var headers = serviceHelper.getServiceHeaders(APIConstants.PAYMENT_TRANSACTIONS_SERVICE);

        // Check if any of below info missing or not valid and prevents the HTTP call
        //  1. HTTP headers
        //  2. transactionID
        //  3. orderID
        if (empty(headers) || empty(params) || empty(params.transactionID) && empty(params.orderID)) {
            return { error: true };
        }

        // HTTP URI path to be appended to the base URL
        var endpoint = SEPARATOR + APIConstants.PAYMENT_TRANSACTION_SEARCH_ENDPOINT;
        var queryParams = !empty(params.transactionID) ? { byAuthTxnId: params.transactionID } : { byOrderNumber: params.orderID };
        var path = UrlsHelper.appendParams(endpoint, queryParams);

        // HTTP get call to GAP payment transactions service
        var httpResponse =  GapServicesManager.get(APIConstants.PAYMENT_TRANSACTIONS_SERVICE)
            .setPath(path)
            .setHeaders(headers)
            .send({});

        return httpResponse;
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
    removeCreditCard: removeCreditCard,
    getCreditCardsList: getCreditCardsList,
    searchOrderPaymentTransactions: searchOrderPaymentTransactions
};
