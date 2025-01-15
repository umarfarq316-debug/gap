"use strict";

//API Includes
var Logger = require('dw/system/Logger');
var applePayLogger = require("dw/system/Logger").getLogger("applepay", "applepay");

module.exports = {
    /**
     * Builds header for Order Details request
     * @returns {Object} Header object
     */
    populateApplePayInfo: function (decryptedPaymentInfo) {
        var JSONHelper = require("*/cartridge/scripts/helpers/json");
        var descryptedResponse = JSONHelper.parse(decryptedPaymentInfo.response);
        var applePayInfo ={
            "amount": descryptedResponse.transaction_amount,
            "expiry_month": descryptedResponse.expiry_date.substring(2, 4), // Extract month from expiry date
            "expiry_year": "20" + descryptedResponse.expiry_date.substring(0, 2), // Extract year from expiry date
            "payer_auth_data": {
                "auth_data": descryptedResponse.auth_data && descryptedResponse.auth_data.online_payment_cryptogram ? descryptedResponse.auth_data.online_payment_cryptogram : "",
                "electronic_commerce_indicator": descryptedResponse.auth_data.eci_indicator ? descryptedResponse.auth_data.eci_indicator : "" // Replace "defaultECIValue" with a fallback if null
            },
            "identifier": descryptedResponse.identifier,
            "identifier_format": descryptedResponse.identifier_format
        };
        return applePayInfo;
    },

    /**
     * Builds header for Order Details request
     * @returns {Object} Header object
     */
    createAnonymousCustomer: function (basket) {
        try {
            var AuthHelper = require("*/cartridge/scripts/login/auth");  
            var JSONHelper = require("*/cartridge/scripts/helpers/json");

            var httpResponse = AuthHelper.createGuestAccount(basket);
            var response = JSON.parse(httpResponse.response);
            if (httpResponse.error && httpResponse.responseCode == 409) {
                var Enums = require("*/cartridge/scripts/helpers/enum");
                var errorJSON = JSONHelper.parse(httpResponse.error.message);

                // checks if profile already exists based on error code and continue checkout, else return error
                if (!empty(errorJSON) && errorJSON.errorCode != Enums.Customer.ERROR_CODE_PROFILE_EXISTS) {

                    var contentHelper = require("*/cartridge/scripts/helpers/content");
                    return ({
                        error: true,
                        cartError: false,
                        fieldErrors: [],
                        serverErrors: [contentHelper.getUnavailableServiceErrorMessage()]
                    });
                } else if (!empty(errorJSON) && errorJSON.errorCode == Enums.Customer.ERROR_CODE_PROFILE_EXISTS) {
                    session.custom.externalCustomerId = errorJSON.moreInfo;
                }
            } else {
                session.custom.externalCustomerId = response.externalCustomerId;
            }
        } catch (error) {
            applePayLogger.error("Create anonymous customer failed", error);
        }
    }
};
