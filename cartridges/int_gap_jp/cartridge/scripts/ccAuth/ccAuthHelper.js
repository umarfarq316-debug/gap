"use strict";

//Scripts Includes
var APIConstants = require("*/cartridge/scripts/APIConstants");
var PaymentApiConst = require("*/cartridge/scripts/PaymentAPIConstants");
var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");

//API Includes
var Logger = require("dw/system/Logger").getLogger("GapCCAuthorization");

module.exports = {
    /**
     * Returns the payload for the CC Authorization API
     * @param {dw.order.Order} order
     * @returns {Object}
     */
    getCCAuthRequestBody: function (order) {
        var paymentApiAttributes = paymentRequestDataHelper.getPaymentApiAttributes(order);

        //request object for fraud validation/check
        var authReqBody = {};

        //auditData
        authReqBody.auditData = paymentRequestDataHelper.getAuditData({}, order, paymentApiAttributes);

        //header
        authReqBody.header = paymentRequestDataHelper.getHeaders({}, order, paymentApiAttributes);

        //payments
        var payments = authReqBody.payments = [];

        var payment = {};
        var billingAddress = paymentRequestDataHelper.copyAddressToObject(order.billingAddress, null);
        var paymentInstrument = paymentRequestDataHelper.getCCPaymentInstrument(order);
        var server = require("server");
        var paymentForm = server.forms.getForm("billing");

        if (paymentInstrument && paymentForm) {
            payment.amount = order.getTotalGrossPrice().getDecimalValue().round(2).toString();
            payment.billingAddress = billingAddress;
            payment.customerFirstName = order.billingAddress.firstName;
            payment.customerLastName = order.billingAddress.lastName;
            payment.cvv = paymentForm.creditCardFields.securityCode.value;
            payment.expiryMonth = ("0" + paymentInstrument.getCreditCardExpirationMonth()).slice(-2);
            payment.expiryYear = paymentInstrument.getCreditCardExpirationYear();
            payment.paymentIdentifier = paymentInstrument.getCreditCardToken();
            payment.paymentIdentifierFormat = PaymentApiConst.PAYMENT_ID_FORMAT;
            payment.paymentMode = paymentInstrument.getPaymentMethod();
        }

        payments.push(payment);

        return authReqBody;
    },

    /**
     * Returns GapServicesManager instance for the CC Authorization Service
     * @returns {Object} service object instantiated for the CC Authorization
     */
    getCCAuthService: function () {
        var AuthHelper = require("*/cartridge/scripts/login/auth");
        var headers = {
            "Content-Type": APIConstants.CONTENT_TYPE_JSON,
            "Accept": APIConstants.CONTENT_TYPE_JSON,
        };

        try {
            var accessToken = AuthHelper.getOAuthAccessToken();
            if (!accessToken) {
                Logger.error("Attempted to call {0} without access token", APIConstants.CC_AUTH_SERVICE);
            } else {
                headers.Authorization = "Bearer " + accessToken;
            }
        } catch (error) {
            Logger.error(error);
        }

        return GapServicesManager.post(APIConstants.CC_AUTH_SERVICE).setHeaders(headers);
    }
};
