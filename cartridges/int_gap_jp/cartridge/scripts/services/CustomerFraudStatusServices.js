"use strict";

//API Includes
var Logger = require("dw/system/Logger").getLogger("GapCustomerFraudStatus");

module.exports = {
    /**
     * Returns customer fraud response object
     * @returns {Object} Customer fraud status response object
     */
    callCustomerFraudService: function (customer) {
        var customerFraudStatusResponse = {
            error: true
        };
        try {
            //Scripts Includes
            var APIConstants = require("*/cartridge/scripts/APIConstants");
            var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
            var customerFraudStatusHelper = require("*/cartridge/scripts/helpers/customerFraudStatusHelper");

            var path = customerFraudStatusHelper.getPath(customer);
            var headers = customerFraudStatusHelper.getHeaders();
            var customerFraudStatusSvc =  GapServicesManager.get(APIConstants.GET_CUSTOMER_FRAUD_STATUS_SERVICE).setHeaders(headers).setPath(path);
            customerFraudStatusResponse = customerFraudStatusSvc.send();

        } catch (error) {
            Logger.error(error);
        }

        return customerFraudStatusResponse;
    }
};
