"use strict";

//API Includes
var Logger = require("dw/system/Logger").getLogger("GapTech");
var Collection = require("app_storefront_base/cartridge/scripts/util/collections");

/**
 * Builds header object for Cancel Auth API request body
 * @param {Object} header
 * @param {dw.order.Order} order
 * @returns
 */
function getHeaders(header, order, paymentApiAttributes) {
    var PaymentApiConst = require("*/cartridge/scripts/PaymentAPIConstants");

    header.brand = paymentApiAttributes.brand;
    header.channel = PaymentApiConst.CHANNEL;
    header.currency = PaymentApiConst.CURRENCY;
    header.marketCode = paymentApiAttributes.marketCode;
    header.reversalTrackingId = order.getOrderNo();

    return header;
}

module.exports = {
    /**
     * Returns the payload for the Cancel CC Authorization API
     * @param {dw.order.Order} order
     * @returns {Object}
     */
    getCancelAuthRequestBody: function (order) {
        var cancelAuthReqBody = {};
        var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");

        try {
            var paymentApiAttributes = paymentRequestDataHelper.getPaymentApiAttributes(order);
            var orderPaymentInstrument = paymentRequestDataHelper.getCCPaymentInstrument(order);

            if (!orderPaymentInstrument) {
                orderPaymentInstrument = Collection.find(order.paymentInstruments, function (pi) {
                    return pi.paymentMethod === 'PAYPAY';
                });
            }

            if (!orderPaymentInstrument) {
                orderPaymentInstrument = Collection.find(order.paymentInstruments, function (pi) {
                    return pi.paymentMethod === 'GIFT_CARD';
                });
            }

            //header
            cancelAuthReqBody.header = getHeaders({}, order, paymentApiAttributes);

            //authCancel
            cancelAuthReqBody.authCancel = {};
            var authCancel = cancelAuthReqBody.authCancel;
            var paymentAmount = orderPaymentInstrument.paymentTransaction.amount;
            authCancel.amount = paymentAmount.getDecimalValue().round(2).toString();
            authCancel.orderNumber = order.getOrderNo();

            //auditData
            cancelAuthReqBody.auditData = {};
            var auditData = cancelAuthReqBody.auditData;
            auditData.clientApp = paymentApiAttributes.clientApp || "ECOM";

        } catch (error) {
            Logger.error("Error occurred while building request body for cancel authorization service. Error {0}, Stack Trace:{1}", error.message, error.stack);
        }

        return cancelAuthReqBody;
    },

    /**
     * Builds header for Cancel Authorization request
     * @returns {Object} Header object
     */
    getHeaders: function () {
        var APIConstants = require("*/cartridge/scripts/APIConstants");
        var AuthHelper = require("*/cartridge/scripts/login/auth");
        var headers = {
            "Content-Type": APIConstants.CONTENT_TYPE_JSON,
            "Accept": APIConstants.CONTENT_TYPE_JSON,
        };

        try {
            var accessToken = AuthHelper.getOAuthAccessToken();

            if (!accessToken) {
                Logger.error("Attempted to call {0} without access token", APIConstants.CC_CANCEL_AUTH_SERVICE);
            } else {
                headers.Authorization = "Bearer " + accessToken;
            }

        } catch (error) {
            Logger.error("Error occurred while building header for cancel authorization service. Error {0}, Stack Trace:{1}", error.message, error.stack);
        }

        return headers;
    }
};
