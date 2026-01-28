"use strict";

var Logger = require("dw/system/Logger").getLogger("PayPay", "PayPayAuthFraud");
var Resource = require("dw/web/Resource");
var Transaction = require("dw/system/Transaction");
var Order = require("dw/order/Order");
var authFraudHelper = require("*/cartridge/scripts/helpers/authFraudAPIHelper.js");
var JSONHelper = require("*/cartridge/scripts/helpers/json");
var cancelAuthStatusHelper = require("*/cartridge/scripts/helpers/cancelAuthStatusHelper");
var Enums = require("*/cartridge/scripts/helpers/enum");
var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");
var Collection = require("app_storefront_base/cartridge/scripts/util/collections");

function setPayPayTransactionDetails(payment_Instrument, paypayAuthFraudResponse, order, externalCustomerID) {
    try {
        var transactionID = paypayAuthFraudResponse && paypayAuthFraudResponse.auth_response && paypayAuthFraudResponse.auth_response.authorizations && paypayAuthFraudResponse.auth_response.authorizations.wallet.length > 0 ? paypayAuthFraudResponse.auth_response.authorizations.wallet.payment_transaction_guid: "";
        var paymentTransactions = payment_Instrument.paymentTransaction;
        var authResponseString = paypayAuthFraudResponse ? JSON.stringify(paypayAuthFraudResponse) : "";

        Transaction.wrap(function () {
            paymentTransactions.setTransactionID(transactionID);
            paymentTransactions.custom.ccAuthResponse = authResponseString;
            order.custom.externalCustomerID = externalCustomerID;
        });

    } catch (error) {
        Logger.error("Error while setting paymentTransaction details : " + error.message + " " + error.stack);
    }
}

function setPayPayFraudStatusCode(payment_Instrument, fraudValidationCode, order) {
    try {
        Transaction.wrap(function () {
            // payment_Instrument.paymentTransaction.custom.fraudValidationCode = fraudValidationCode;
            //when fraud validation code is ACCEPT that mean, CC Auth is SUCCESS. Because fraud call is made only when CC Auth is success.
            //So when Auth is SUCCESS and Fraud validation status is ACCEPT, we set the payment status to paid
            if (fraudValidationCode && fraudValidationCode === Enums.PAYPAY_FRAUD_VALIDATION_CODE.NotEligible) {
                payment_Instrument.paymentTransaction.custom.fraudValidationCode = Enums.PAYPAY_FRAUD_VALIDATION_CODE.Accept;
                order.setPaymentStatus(Order.PAYMENT_STATUS_PAID);
            }
        });
    } catch (error) {
        Logger.error(error);
    }
}

function setPayPayPaymentAndFraudInfo(order, paypayAuthFraudResponse, externalCustomerID, fraudValidationCode) {
    try {
        var payment_Instrument = Collection.find(order.paymentInstruments, function (pi) {
            return pi.paymentMethod === 'PAYPAY';
        });
        setPayPayTransactionDetails(payment_Instrument, paypayAuthFraudResponse, order, externalCustomerID);
        setPayPayFraudStatusCode(payment_Instrument, fraudValidationCode, order);
    } catch (error) {
        Logger.error("Error in setPaymentAndFraudInfo: {0}", error.message);
    }
}

/**
 * Runs PayPay Auth + Fraud validation and handles the response.
 *
 * @param {dw.order.Order} order - Current order
 * @param {dw.order.Basket} currentBasket - Current basket
 * @param {string} redirectResult - Redirect result from PayPay
 * @returns {Object} Response object for controllers
 */
function processPayPayAuthFraud(order, currentBasket, redirectResult) {
    var error, rescode;
    var externalCustomerID = paymentRequestDataHelper.getExternalCustomerID(order.customer);
    var fraudValidationCode = Enums.CC_FRAUD_VALIDATION_CODE.NotValidated;

    try {
        // Build request + call service
        var paypayAuthFraudRequestBody = authFraudHelper.getAuthFraudValidationRequestBody(
            order,
            null,
            currentBasket,
            null,
            redirectResult
        );

        var paypayAuthFraudResponse = authFraudHelper.getCCAuthFraudService().send({
            "body": paypayAuthFraudRequestBody
        });

        paypayAuthFraudResponse = paypayAuthFraudResponse && paypayAuthFraudResponse.response
            ? JSONHelper.parse(paypayAuthFraudResponse.response)
            : null;

        if (!paypayAuthFraudResponse) {
            error = true;
            Logger.error("auth status for order : " + order.orderNo + " authStatus: SERVICE_UNAVAILABLE");
            cancelAuthStatusHelper.cancelAuthorization(order);
            return {
                error: true,
                errorMessage: Resource.msg("error.technical.payment", "checkout", null)
            };
        } else if (("error" in paypayAuthFraudResponse && paypayAuthFraudResponse.error) && ("responseCode" in paypayAuthFraudResponse && paypayAuthFraudResponse.responseCode === 401)) {
            error = true;
            rescode = paypayAuthFraudResponse.responseCode;
            Logger.error("auth status for order : " + order.orderNo + " authStatus: " + rescode);
            return {
                error: true,
                errorMessage: Resource.msg("error.technical.payment", "checkout", null)
            };
        } else if ("error" in paypayAuthFraudResponse && paypayAuthFraudResponse.error) {
            error = true;
            rescode = paypayAuthFraudResponse.responseCode;
            Logger.error("auth status for order : " + order.orderNo + " authStatus: " + rescode);
            if (rescode !== 400) {
                error = false; // let the order place in some cases
            }
            cancelAuthStatusHelper.cancelAuthorization(order);
            return {
                error: true,
                errorMessage: Resource.msg("error.technical.payment", "checkout", null)
            };
        } else if (paypayAuthFraudResponse &&
            paypayAuthFraudResponse.auth_response &&
            paypayAuthFraudResponse.auth_response.result &&
            paypayAuthFraudResponse.auth_response.result === Enums.AUTH_RESPONSE_CODE.Fail) {
            Logger.error("PayPay auth status for order : '" + order.orderNo +
                " status:" + paypayAuthFraudResponse.auth_response.authorizations.wallet.status +
                "responseCode:" + paypayAuthFraudResponse.auth_response.authorizations.wallet.details.response_code);
            return {
                error: true,
                errorMessage: Resource.msg("error.technical.payment", "checkout", null)
            };
        } else if (!empty(paypayAuthFraudResponse) &&
            ("auth_response" in paypayAuthFraudResponse &&
             "wallet" in paypayAuthFraudResponse.auth_response.authorizations &&
             !empty(paypayAuthFraudResponse.auth_response.authorizations.wallet))) {
            rescode = paypayAuthFraudResponse.auth_response.authorizations.wallet.details.response_code;
        }

        // Update fraud info if present
        if (!empty(paypayAuthFraudResponse) && !empty(paypayAuthFraudResponse.auth_response)) {
            fraudValidationCode = paypayAuthFraudResponse && paypayAuthFraudResponse.fraud_response && paypayAuthFraudResponse.fraud_response.fraud_validation_response_detail && paypayAuthFraudResponse.fraud_response.fraud_validation_response_detail.validation_code ? paypayAuthFraudResponse.fraud_response.fraud_validation_response_detail.validation_code : fraudValidationCode;
            setPayPayPaymentAndFraudInfo(order, paypayAuthFraudResponse, externalCustomerID, fraudValidationCode);
        }

        return {
            error: false,
            paypayAuthFraudResponse: paypayAuthFraudResponse,
        };
    } catch (e) {
        Logger.error("Error in processPayPayAuthFraud for order {0}: {1}", order.orderNo, e.message);
        return {
            error: true,
        };
    }
}

module.exports = {
    processPayPayAuthFraud: processPayPayAuthFraud
};
