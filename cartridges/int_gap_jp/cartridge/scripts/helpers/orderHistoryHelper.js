"use strict";

//API Includes
var Logger = require("dw/system/Logger").getLogger("GapTech");

/**
 * Creates the GraphQL query for Order List API
 * @param {String} inputDeclarations
 * @param {String} responseFields
 * @param {Object} inputVariables
 * @returns returns the GraphQL query
 */
function createOrderListPayload(inputDeclarations, responseFields, inputVariables) {
    var queryOrderList = "{\r\n orderList (" + inputDeclarations + ") {" + responseFields + "\r\n}";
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
            var orderHistoryTypeList = require("*/cartridge/scripts/helpers/preference").getValue("OrderTypeList");
            var marketCode = require("*/cartridge/scripts/helpers/preference").getValue("countryCode");
            var email = customer && customer.authenticated ? customer.profile.email : ""; // this API is only used for loggedin customer
            var first = pageConfig.start || 10; //total number of order that should be fetched
            var after = pageConfig.after || 0; //index of order from which you want to fetch the order
            var inputDeclarations = "\r\n    emailAddress: \"emailIDAttribute\"\r\n    first: firstPageAttribute\r\n    after: afterPageAttribute\r\n    market: \"marketAttribute\"\r\n    orderTypeList: orderAttribute\r\n";
            inputDeclarations = inputDeclarations.replace("marketAttribute", marketCode);
            inputDeclarations = inputDeclarations.replace("emailIDAttribute", email);
            inputDeclarations = inputDeclarations.replace("firstPageAttribute", first);
            inputDeclarations = inputDeclarations.replace("afterPageAttribute", after);
            inputDeclarations = inputDeclarations.replace("orderAttribute", orderHistoryTypeList);
            var responseFields = "\r\n     pageInfo {\r\n      hasPreviousPage\r\n      hasNextPage\r\n      startCursor\r\n      endCursor\r\n      totalCount\r\n    }\r\n    edges {\r\n      node {\r\n        orderNumber\r\n        orderType\r\n        orderFulfillmentType\r\n        market\r\n        country\r\n        currency\r\n        loyaltyTier\r\n        checkoutBrand\r\n        specialOrderType\r\n        giftOrder\r\n        thirdPartyOrderId\r\n        orderDate\r\n        totalOrderValue\r\n        itemDetails {\r\n          unitStatuses {\r\n            estimatedDeliveryDate\r\n            estimatedShipDate\r\n            unitStatus\r\n            statusDescription\r\n            quantity\r\n            trackingId\r\n            shippingCarrier\r\n            cancelReasonCode\r\n            cancelReasonCategory\r\n            cancelReasonCodeDescription\r\n          }\r\n          skuNumber\r\n          skuBrand\r\n          productTypeName\r\n          itemDescription {\r\n            localCode\r\n            description\r\n          }\r\n          pickupVariant {\r\n            customerOrderFulfillmentProgram {\r\n              name\r\n              storeNumber\r\n              storeBrand\r\n            }\r\n            instruction {\r\n              type\r\n              header\r\n              footer\r\n              body\r\n            }\r\n            pickupPerson {\r\n              firstName\r\n              lastName\r\n              phoneNumber\r\n            }\r\n          }\r\n        }\r\n        customerDetails {\r\n   email\r\n          phoneNumber\r\n        }\r\n        shippingAddress {\r\n          addressLine1\r\n          addressLine2\r\n          cityName\r\n          stateProvinceCode\r\n          stateProvinceName\r\n          postalCode\r\n          countryCode\r\n          countryName\r\n          verificationStatus\r\n        }\r\n        localeCode\r\n        client\r\n      }\r\n      cursor\r\n    }\r\n  }";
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
        var AuthHelper = require("*/cartridge/scripts/login/auth");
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
