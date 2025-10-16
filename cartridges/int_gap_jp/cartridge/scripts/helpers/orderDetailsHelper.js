"use strict";

//API Includes
var Logger = require("dw/system/Logger").getLogger("GapTech");

/**
 * Creates the GraphQL query for Order Details API
 * @param {String} inputDeclarations
 * @param {String} responseFields
 * @param {Object} inputVariables
 * @returns returns the GraphQL query
 */
function createOrderDetailsPayload(inputDeclarations, responseFields, inputVariables) {
    var queryOrderList = "{\r\n order (" + inputDeclarations + ") {" + responseFields + "\r\n}";
    var reqObject = {
        query: queryOrderList,
        variables: inputVariables
    };

    return reqObject;
}

module.exports = {
    /**
     * Returns the payload for the Order Details API
     * @param {Object} req - current request object
     * @returns {Object}
     */
    getOrderDetailsRequestBody: function (req) {
        var requestObject = {};
        var inputDeclarations = "", responseFields = "", inputVariables = {};

        try {
            var orderID = req.querystring.orderID;
            var profileEmail = req.currentCustomer.profile ? req.currentCustomer.profile.email : "";
            var email = req.querystring.email != "undefined" ? req.querystring.email : profileEmail;

            if (req.form.trackOrderNumber) {
                orderID = req.form.trackOrderNumber;
                email = req.form.trackOrderEmail;
            }
            inputDeclarations = "\r\n    orderNumber: \"orderNumberAttribute\"\r\n     email: \"emailIDAttribute\"\r\n";
            inputDeclarations = inputDeclarations.replace("emailIDAttribute", email);
            inputDeclarations = inputDeclarations.replace("orderNumberAttribute", orderID);
            responseFields = "orderNumber\r\n    orderType\r\n    fulfillmentPreferences {\r\n      type\r\n    }\r\n    locale\r\n   customerDetails {\r\n  customerType\r\n }\r\n   orderSubtype\r\n    market\r\n    country\r\n    currency\r\n    orderDate\r\n    pointOfSale {\r\n      orderSource {\r\n      checkoutProvider\r\n      }\r\n    }\r\n paymentTransactions {\r\n  id\r\n  modeType\r\n  amount\r\n  address { \r\n type\r\n firstName\r\n    lastName\r\n    addressLine1\r\n addressLine2 \r\n   city\r\n stateProvinceCode\r\n  stateProvinceName\r\n   postalCode\r\n  countryCode \r\n    countryName\r\n verificationStatus\r\n  phoneNumber \r\n    email\r\n residentialAddressFlag\r\n      }\r\n }\r\n     parentOrderNumber\r\n  associatedOrders {\r\n orderNumber\r\n  orderType\r\n  description\r\n  }\r\n   lineItems {\r\n   lineNumber\r\n   promisedDeliveryDate\r\n  remorseExpiryDateTime\r\n       product {\r\n        sku\r\n        skuBrand\r\n        type\r\n       colorDescriptions {\r\n          locale\r\n          description\r\n        }\r\n        sizeDescriptions {\r\n          locale\r\n          description\r\n        }\r\n  styleDescriptions {\r\n    locale\r\n       description\r\n  }\r\n    }\r\n   instructions {\r\n  type\r\n    header\r\n  footer\r\n  body\r\n }\r\n  linePriceBreakdown {\r\n  discounts {\r\n   awardId\r\n description\r\n        amountPerUnit\r\n        promoId\r\n        promoType\r\n     promotionCode\r\n  type\r\n amount\r\n }\r\n pricing {\r\n  currentPrice\r\n  paidPrice\r\n listPrice\r\n   retailPrice\r\n  }\r\n }\r\n  returnEligibility {\r\n     isEligible\r\n  }\r\n     unitStatuses {\r\n        status\r\n        statusDescription\r\n        quantity\r\n   itemSerialNumbers\r\n    timestamp\r\n   cancellation{\r\n  reasonCode\r\n  reasonCategory\r\n reasonDescription\r\n appeasementCode\r\n  }\r\n   returnInfo{\r\n   Id\r\n  exchangeOrderId\r\n   reasonCode\r\n initiatedBy\r\n     reasonDescription\r\n  refundPaymentMethod\r\n  }\r\n  shipment {\r\n          id\r\n          trackingNumber\r\n          carrier\r\n          shippedOn\r\n        }\r\n        estimatedShipDate\r\n        estimatedDeliveryDate\r\n  taxes{\r\n  name\r\n amount\r\n   taxableAmount\r\n  percentage\r\n  }\r\n    }\r\n      }\r\n   donations{\r\n    amount\r\n   description\r\n }\r\n       pointOfSale {\r\n    sellerId\r\n channel\r\n    createdBy\r\n   ipAddress\r\n   referenceId\r\n tags\r\n   orderSource {\r\n      location\r\n  locationId \r\n }\r\n     device  {\r\n  id\r\n    type\r\n    interactionMode\r\n     }\r\n  additionalAttributes {\r\n      name\r\n    value\r\n   }\r\n   externalOrderReferences {\r\n   orderNumber\r\n     orderType\r\n   tags\r\n    description\r\n}\r\n   \r\n      }\r\n  fulfillmentPreferences {\r\n maxDaysToDeliver\r\n        minDaysToDeliver\r\n    businessDay\r\n withinCutoff\r\n     method\r\n         instructions {\r\n      type\r\n    header\r\n  footer\r\n  body\r\n    }    priceBreakdown {\r\n   name\r\n    category\r\n    amount\r\n    taxes{\r\n    name\r\n    percentage\r\n  amount\r\n  taxableAmount\r\n   }\r\n      }\r\n      \r\n}\r\n donations {\r\n     refId\r\n   amount\r\n      description\r\n }\r\n giftPreferences {\r\n     id\r\n }\r\n fulfillmentPreferences {\r\n    pickupInfo\r\n {\r\n firstName\r\n     lastName\r\n    phoneNumber\r\n     storeNumber\r\n     storeBrand\r\n  instructions {\r\n  type\r\n    header\r\n  footer\r\n  body\r\n }\r\n }\r\n  shipInfo {\r\n        addresses {\r\n        type\r\n   firstName\r\n  lastName\r\n addressLine1\r\n          addressLine2\r\n          city\r\n          stateProvinceCode\r\n          postalCode\r\n    email\r\n   stateProvinceName\r\n   countryCode\r\n    residentialAddressFlag\r\n   countryName\r\n    verificationStatus\r\n  phoneNumber\r\n }\r\n    }\r\n    }\r\n   client\r\n   summaryOfCharges {\r\n  discount\r\n      subTotal\r\n  totalTax\r\n    shippingAndHandling\r\n     total\r\n   chargedQuantity\r\n }\r\n    returnItemsSummary {\r\n    amountBreakdown {\r\n   total\r\n   tax\r\n     charges {\r\n   fee\r\n     quantity\r\n}   \r\n}\r\n    }\r\n }\r\n";
            requestObject = createOrderDetailsPayload(inputDeclarations, responseFields, inputVariables);
        } catch (error) {
            Logger.error("Error occurred while building request body for order details service. Error {0}, Stack Trace:{1}", error.message, error.stack);
        }

        return requestObject;
    },

    /**
     * Builds header for Order Details request
     * @returns {Object} Header object
     */
    getRequestHeaders: function (req) {
        var APIConstants = require("*/cartridge/scripts/APIConstants");
        var AuthHelper = require("*/cartridge/scripts/login/auth");
        var headers = {
            "Content-Type": APIConstants.CONTENT_TYPE_JSON
        };

        try {
            var accessToken = AuthHelper.getOAuthAccessToken();

            if (req.form.trackOrderNumber) {
                accessToken = AuthHelper.obtainAnonymousAccessToken("GapAnonymousAuthentication");
            } else if(empty(accessToken) && req.querystring.orderID) {
                accessToken = AuthHelper.obtainAnonymousAccessToken("GapAnonymousAuthentication");
            }

            if (!accessToken) {
                Logger.error("Attempted to call {0} without access token", APIConstants.ORDER_DETAILS_SERVICE);
            } else {
                headers.Authorization = "Bearer " + accessToken;
            }
        } catch (error) {
            Logger.error("Error occurred while building request header for order details service. Error {0}, Stack Trace:{1}", error.message, error.stack);
        }

        return headers;
    }
};
