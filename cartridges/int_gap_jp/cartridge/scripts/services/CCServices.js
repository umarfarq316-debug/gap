"use strict";

// API Includes
const Logger = require("dw/system/Logger");

// Script module includes
const APIConstants = require("*/cartridge/scripts/APIConstants");
const GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");

/**
 * This method builds the HTTP call to save credit card service and post the request
 *
 * @param {Object} creditCardObj - credit card object to be sent to save credit card service
 * @param {String} countryCode - current country code
 * @returns {Object}
 */
function saveCreditCard(creditCardObj, countryCode) {
    var AuthHelper = require("*/cartridge/scripts/login/auth");
    var serviceHelper = require("*/cartridge/scripts/helpers/serviceHelper");

    // Check the credit card object and prevents the HTTP call if the object is empty
    if (empty(creditCardObj)) {
        return { error: true };
    }

    try {
        var headers = serviceHelper.getServiceHeaders(APIConstants.CC_SAVE_SERVICE);
        if (empty(headers)) {
            return { error: true };
        }

        var externalCustomerID = AuthHelper.getExternalCustomerID();
        var path = "/" + externalCustomerID + APIConstants.CC_SAVE_SERVICE_ENDPOINT + "?marketCode=" + countryCode;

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

module.exports = {
    saveCreditCard: saveCreditCard
};
