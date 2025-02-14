"use strict";

//API Includes
var Logger = require("dw/system/Logger").getLogger("GapTech");

var AuthHelper = require("*/cartridge/scripts/login/auth");

/**
 * Creates the GraphQL query for Order List API
 * @param {String} inputDeclarations
 * @param {String} responseFields
 * @param {Object} inputVariables
 * @returns returns the GraphQL query
 */
function createOrderListPayload(inputDeclarations, responseFields, inputVariables) {
    var queryOrderList = "{\r\n orders (" + inputDeclarations + ") {" + responseFields + "\r\n}";
    var reqObject = {
        query: queryOrderList,
        variables: inputVariables
    };

    return reqObject;
}

module.exports = {
    /**
     * Returns the payload for the Order History API
     * @param {Object} customer - customer
     * @param {Object} pageConfig - paging information
     * @returns {Object}
     */
    getOrderHistoryRequestBody: function (customer, pageConfig) {
        var requestString = {};

        try {
            var email = customer.profile.email;
            var orderHistoryTypeList = require("*/cartridge/scripts/helpers/preference").getValue("OrderTypeList");
            var marketCode = require("*/cartridge/scripts/helpers/preference").getValue("countryCode");
            var externalCustomerID = AuthHelper.getExternalCustomerID();
            var first = pageConfig.start || 10; //total number of order that should be fetched
            var after = pageConfig.after || 0; //index of order from which you want to fetch the order
            var inputDeclarations = "\r\n   email:\"emailValue\"\r\n   customerIds: [\"customerIdAttr\"]\r\n    excludedCustomerTypes: [GUEST]\r\n    first: firstPageAttribute\r\n    after: \"afterPageAttribute\"\r\n    market: marketAttribute\r\n      filter: {\r\n         orderPurchaseType:[ONLINE, STORE]\r\n  orderTypes: [orderAttribute]\r\n   }";
            inputDeclarations = inputDeclarations.replace("emailValue", email);
            inputDeclarations = inputDeclarations.replace("marketAttribute", marketCode);
            inputDeclarations = inputDeclarations.replace("customerIdAttr", [externalCustomerID]);
            inputDeclarations = inputDeclarations.replace("firstPageAttribute", first);
            inputDeclarations = inputDeclarations.replace("afterPageAttribute", after);
            inputDeclarations = inputDeclarations.replace("orderAttribute", orderHistoryTypeList);
            var responseFields = 'pageInfo {\r\n      hasPreviousPage\r\n      hasNextPage\r\n      startCursor\r\n      endCursor\r\n      totalCount\r\n    }\r\n    edges {\r\n    node {\r\n    orderNumber\r\n    orderDate\r\n     orderType\r\n    orderSubtype\r\n        locale\r\n    client\r\n      customerDetails {\r\n      loyaltyTier\r\n   email\r\n      phoneNumber\r\n    }\r\n    pointOfSale {\r\n       orderSource {\r\n        checkoutProvider\r\n         }\r\n      tags\r\n    }\r\n    market\r\n    country\r\n    currency\r\n     summaryOfCharges {\r\n     total\r\n          }\r\n   lineItems {\r\n        quantity\r\n      pickupInfo {\r\n        firstName\r\n        lastName\r\n        phoneNumber\r\n        storeNumber\r\n        storeBrand\r\n        instructions {\r\n          type\r\n          header\r\n       footer\r\n          body\r\n        }\r\n        type\r\n      }\r\n     product {\r\n     sku\r\n        skuBrand\r\n        type\r\n     descriptions {\r\n          locale\r\n          description\r\n        }\r\n       }\r\nunitStatuses {\r\n        status\r\n        statusDescription\r\n        quantity\r\n    shipment {\r\n          trackingNumber\r\n          carrier\r\n         }\r\n           cancellation {\r\n          reasonCode\r\n           reasonCategory\r\n  }\r\n          estimatedShipDate\r\n        estimatedDeliveryDate\r\n      }\r\n }\r\n    fulfillmentPreferences {\r\n    type\r\n  shipInfo {\r\n        addresses {\r\n      firstName\r\n          lastName\r\n  addressLine1\r\n          addressLine2\r\n        city\r\n         countyName\r\n          stateProvinceCode\r\n          stateProvinceName\r\n          postalCode\r\n          countryCode\r\n  countryName\r\n  verificationStatus\r\n    }\r\n       }\r\n    }\r\n      }\r\n  cursor\r\n    }\r\n   }\r\n';
            requestString = createOrderListPayload(inputDeclarations, responseFields, {});
        } catch (error) {
            Logger.error("Error occurred while building request body for order history service. Error {0}, Stack Trace:{1}", error.message, error.stack);
        }

        return requestString;
    },

    /**
     * Builds header for Order History request
     * @returns {Object} Header object
     */
    getRequestHeaders: function () {
        var APIConstants = require("*/cartridge/scripts/APIConstants");
        var headers = {
            "Content-Type": APIConstants.CONTENT_TYPE_JSON
        };

        try {
            var accessToken = AuthHelper.getOAuthAccessToken();

            if (!accessToken) {
                Logger.error("Attempted to call {0} without access token", APIConstants.ORDER_HISTORY_SERVICE);
            } else {
                headers.Authorization = "Bearer " + accessToken;
            }
        } catch (error) {
            Logger.error("Error occurred while building request header for order history service. Error {0}, Stack Trace:{1}", error.message, error.stack);
        }

        return headers;
    }
};
