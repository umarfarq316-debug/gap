"use strict";

/**
 * @fileoverview This file contains helper functions for payment
 */

var pref = require("*/cartridge/scripts/helpers/preference");

/**
 * @summary Returns the payment processor for the credit card payment.nt.
 * @returns {dw.order.PaymentProcessor} The payment processor.
 */
function getCreditCardPaymentProcessor() {
    var PaymentMgr = require("dw/order/PaymentMgr");
    var PaymentInstrument = require("dw/order/PaymentInstrument");

    var ccPaymentMethod = PaymentMgr.getPaymentMethod(PaymentInstrument.METHOD_CREDIT_CARD);

    return ccPaymentMethod.getPaymentProcessor();
}

/**
 * Check if the Bluefin payment processor is enabled
 *
 * @returns {boolean}
 */
function isBluefinProcessorEnabled() {
    var creditCardPaymentProcessor = getCreditCardPaymentProcessor();

    return creditCardPaymentProcessor && creditCardPaymentProcessor.ID === getBluefinApiConfig().paymentProcessorID;
}

/**
 * @name getBluefinApiConfig
 * @description Returns the Bluefin API configuration object
 * @returns {Object}
 */
function getBluefinApiConfig() {

    var JSONHelper = require("*/cartridge/scripts/helpers/json");

    var apiConfigs = pref.getValue("bluefin_api_config");
    return JSONHelper.parse(apiConfigs);
}


/**
 * @name getIframeConfig
 * @description Returns the configuration object for the Bluefin iframe.
 * @returns {Object}
 */
function getIframeConfig() {
    var URLUtils = require("dw/web/URLUtils");
    var Resource = require("dw/web/Resource");
    var config = getBluefinApiConfig();

    return {
        baseUrl: config.baseURL,
        templateID: config.templateID,
        templateName: config.templateName,
        shieldConexLibUrl: config.libraryURL,
        iframeStyle: config.iframeStyle,
        tokenUrl: URLUtils.url("CheckoutServices-ReadToken").toString(),
        genericError: Resource.msg("error.bluefin.generic.error", "error", null),
        errors: {
            required: Resource.msg("error.bluefin.field.required", "error", null),
            minlength: Resource.msg("error.bluefin.field.minlength", "error", null),
            creditcard: Resource.msg("error.bluefin.field.creditcard", "error", null)
        }
    };
}

module.exports = {
    getCreditCardPaymentProcessor: getCreditCardPaymentProcessor,
    isBluefinProcessorEnabled: isBluefinProcessorEnabled,
    getBluefinApiConfig: getBluefinApiConfig,
    getIframeConfig: getIframeConfig
};
