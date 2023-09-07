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
    var queryOrderList = "{\r\n orderDetails (" + inputDeclarations + ") {" + responseFields + "\r\n}";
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
            var profile = req.currentCustomer.profile;
            var email = profile ? profile.email : "";

            if (req.form.trackOrderNumber) {
                orderID = req.form.trackOrderNumber;
                email = req.form.trackOrderEmail;
            }
            inputDeclarations = "\r\n    orderNumber: \"orderNumberAttribute\"\r\n     emailId: \"emailIDAttribute\"\r\n";
            inputDeclarations = inputDeclarations.replace("emailIDAttribute", email);
            inputDeclarations = inputDeclarations.replace("orderNumberAttribute", orderID);
            responseFields = "\r\n    orderNumber\r\n    orderType\r\n    orderFulfillmentType\r\n    localeCode\r\n    giftOrder\r\n    thirdPartyOrderId\r\n    market\r\n    country\r\n    orderPurpose\r\n    currency\r\n    orderDate\r\n    loyaltyTier\r\n    checkoutBrand\r\n    specialOrderType\r\n    totalOrderValue\r\n    shippingSpeed\r\n    shippingAddress {\r\n      person {\r\n        firstName\r\n        lastName\r\n      }\r\n      address {\r\n        addressLine1\r\n        addressLine2\r\n        cityName\r\n        stateProvinceCode\r\n        stateProvinceName\r\n        postalCode\r\n        countryCode\r\n        countryName\r\n        verificationStatus\r\n      }\r\n      phoneNumber\r\n      email\r\n      isResidentialAddress\r\n    }\r\n    payments {\r\n      transactionId\r\n      paymentType\r\n      billingAddress {\r\n        person {\r\n          firstName\r\n          lastName\r\n        }\r\n        address {\r\n          addressLine1\r\n          addressLine2\r\n          cityName\r\n          stateProvinceCode\r\n          stateProvinceName\r\n          postalCode\r\n          countryCode\r\n          countryName\r\n          verificationStatus\r\n        }\r\n        phoneNumber\r\n        email\r\n        isResidentialAddress\r\n      }\r\n    }\r\n    parentOrder\r\n    linkedOrders {\r\n      orderNumber\r\n      linkedOrderType\r\n      linkedOrderPurpose\r\n    }\r\n    itemDetails {\r\n      lineId\r\n      remorseExpiryMinutes\r\n      orderFulfillmentType\r\n      product {\r\n        skuNumber\r\n        skuBrand\r\n        productTypeName\r\n        pricing {\r\n          currentPrice\r\n          paidPrice\r\n          listPrice\r\n          retailPrice\r\n          priceType\r\n        }\r\n        itemStyleNumber\r\n        itemDescription {\r\n          localCode\r\n          description\r\n        }\r\n        itemColorDescription {\r\n          localCode\r\n          description\r\n        }\r\n        itemSizeDescription {\r\n          localCode\r\n          description\r\n        }\r\n        itemStyleDescription {\r\n          localCode\r\n          description\r\n        }\r\n      }\r\n      promisedDates {\r\n        dateType\r\n        date\r\n      }\r\n      unitStatuses {\r\n        crmOrderNumber\r\n        returnByGiftRecipientInd\r\n        status\r\n        statusDescription\r\n        quantity\r\n        timeStamp\r\n        shipNode\r\n        cancelReasonCode\r\n        cancelReasonCategory\r\n        cancelReasonCodeDescription\r\n        returnOrderId\r\n        returnReason\r\n        returnDescription\r\n        shipments {\r\n          shipmentId\r\n          trackingNumber\r\n          shippingCarrier\r\n        }\r\n        sourceStatusTime\r\n        carrierCode\r\n        returnMethod\r\n        cancellationAppeasementCode\r\n        estimatedShipDate\r\n        estimatedDeliveryDate\r\n        taxes {\r\n          chargeCategory\r\n          chargeName\r\n          taxName\r\n          taxPercentage\r\n          taxAmount\r\n          taxableAmount\r\n        }\r\n      }\r\n      backOrdered\r\n      conversionStatus\r\n      pickupVariant {\r\n        customerOrderFulfillmentProgram {\r\n          name\r\n          storeNumber\r\n          storeBrand\r\n        }\r\n        instruction {\r\n          type\r\n          header\r\n          footer\r\n          body\r\n        }\r\n        pickupPerson {\r\n          firstName\r\n          lastName\r\n          phoneNumber\r\n        }\r\n      }\r\n      eligibleReturnLocation\r\n      promotions {\r\n        awardId\r\n        category\r\n        amountPerUnit\r\n        promoId\r\n        type\r\n        description\r\n        promotionCode\r\n      }\r\n      instructions {\r\n        type\r\n        header\r\n        footer\r\n        body\r\n      }\r\n    }\r\n    customerType\r\n    links {\r\n      rel\r\n      href\r\n    }\r\n    posTracking {\r\n      callCenterPOSSource {\r\n        posSource {\r\n          originatingClient\r\n          brand\r\n          type\r\n        }\r\n        enteredBy\r\n        ipAddress\r\n      }\r\n      webPOSSource {\r\n        posSource {\r\n          originatingClient\r\n          brand\r\n          type\r\n        }\r\n        webSessionId\r\n        adCatch\r\n        affiliateSource\r\n        locale\r\n      }\r\n      storePOSSource {\r\n        posSource {\r\n          originatingClient\r\n          brand\r\n          type\r\n        }\r\n        storeNumber\r\n        storeTransactionNumber\r\n        storeAssociateId\r\n        storeRegisterNumber\r\n        storeTransactionDate\r\n      }\r\n      vendorPOSSource {\r\n        posSource {\r\n          originatingClient\r\n          brand\r\n          type\r\n        }\r\n        name\r\n        code\r\n      }\r\n    }\r\n    boxStufferPreference {\r\n      operationalMsg\r\n      marketingMsg\r\n    }\r\n    shipmentPreference {\r\n      maxDaysToDeliver\r\n      minDaysToDeliver\r\n      businessDay\r\n      withinCutoff\r\n      shipMethod\r\n      shipChargeOverrideReason\r\n      instruction {\r\n        type\r\n        header\r\n        footer\r\n        body\r\n      }\r\n      charges {\r\n        name\r\n        category\r\n        amount\r\n      }\r\n      taxes {\r\n        chargeCategory\r\n        chargeName\r\n        taxName\r\n        taxPercentage\r\n        taxAmount\r\n        taxableAmount\r\n      }\r\n    }\r\n    donations {\r\n      amount\r\n      programName\r\n      description\r\n    }\r\n    giftPreference {\r\n      giftIndicator\r\n    }\r\n    originalShippingAddress {\r\n      person {\r\n        firstName\r\n        lastName\r\n      }\r\n      address {\r\n        addressLine1\r\n        addressLine2\r\n        cityName\r\n        stateProvinceCode\r\n        stateProvinceName\r\n        postalCode\r\n        countryCode\r\n        countryName\r\n        verificationStatus\r\n      }\r\n      phoneNumber\r\n      email\r\n      isResidentialAddress\r\n    }\r\n    client\r\n    summaryOfCharges {\r\n      promotion\r\n      subTotal\r\n      totalTax\r\n      shippingAndHandling\r\n      total\r\n      chargedQty\r\n    }\r\n    returnCharges {\r\n      subTotal\r\n      tax\r\n      total\r\n      returnShippingFee\r\n      quantity\r\n    }\r\n  }\r\n";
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
