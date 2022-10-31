"use strict";

//API Includes
var Logger = require("dw/system/Logger").getLogger("GapCustomerFraudStatus");

function getPath(customer) {
    //Scripts Includes
    var APIConstants = require("*/cartridge/scripts/APIConstants");
    var path = "";

    try {
        var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");
        var customerID = paymentRequestDataHelper.getExternalCustomerID(customer);

        if (!customerID) {
            Logger.error("Attempted to call {0} without an external customer id", APIConstants.GET_CUSTOMER_FRAUD_STATUS_SERVICE);
        } else {
            path = customerID + APIConstants.CUSTOMER_FRAUD_ENDPOINT;
        }
    } catch (error) {
        Logger.error(error);
    }

    return path;
}

function getHeaders() {
    //Scripts Includes
    var APIConstants = require("*/cartridge/scripts/APIConstants");
    var AuthHelper = require("*/cartridge/scripts/login/auth");
    var preferenceHelper = require("*/cartridge/scripts/helpers/preference");

    var headers = {
        "Content-Type": "MIME type. application/json",
        "Accept": "MIME type. application/json"
    };

    try {
        var gapApigeeApiKey = preferenceHelper.getValue("gapApigeeApiKey");

        var accessToken = AuthHelper.getOAuthAccessToken();

        if (!accessToken) {
            Logger.error("Attempted to call {0} without access token", APIConstants.GET_CUSTOMER_FRAUD_STATUS_SERVICE);
        } else {
            headers.Authorization = "Bearer " + accessToken;
        }

        if (!gapApigeeApiKey) {
            Logger.error("Attempted to call {0} without an API key", APIConstants.GET_CUSTOMER_FRAUD_STATUS_SERVICE);
        } else {
            headers.apikey = gapApigeeApiKey;
        }

    } catch (error) {
        Logger.error(error);
    }

    return headers;
}

function getCustomerFraudStatus(order, customer) {
    var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");
    var paymentApiAttributes = paymentRequestDataHelper.getPaymentApiAttributes(order);
    var fraudStatusCode = paymentApiAttributes && paymentApiAttributes.defaultCustomerFraudStatus ? paymentApiAttributes.defaultCustomerFraudStatus : "B";//default is B

    if (customer.authenticated) {
        try {
            var customerFraudStatusServices = require("*/cartridge/scripts/services/CustomerFraudStatusServices");
            var customerFraudResp = customerFraudStatusServices.callCustomerFraudService(customer);
            var customerFraudResBody = customerFraudResp.response ? require("*/cartridge/scripts/helpers/json").parse(customerFraudResp.response) : null;

            if (customerFraudResBody && customerFraudResBody.fraudStatusCode) {
                fraudStatusCode = customerFraudResBody.fraudStatusCode;
            } else {
                Logger.error("Customer Fraud Status not found in response");
            }
        } catch (e) {
            Logger.error(e);
        }
    }

    return fraudStatusCode;
}

module.exports = {
    getPath: getPath,
    getHeaders: getHeaders,
    getCustomerFraudStatus: getCustomerFraudStatus
};
