'use strict';

/* API Includes */
var Transaction = require('dw/system/Transaction');
var Resource = require('dw/web/Resource');
var Money = require('dw/value/Money');
var OrderMgr = require('dw/order/OrderMgr');
var Status = require('dw/system/Status');
var Logger = require('dw/system/Logger');
var PaymentInstrument = require('dw/order/PaymentInstrument');

/* Helpers */
var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
var giftCardHelper = require('*/cartridge/scripts/giftCard/giftCardService');


/**
Handle gift card payment — creates one payment instrument per gift card.
@param {Object} basket - The current basket to apply the gift card to
@param {Object} paymentInformation - Payment info containing gift card/vault entries and PIN
@param {string} paymentMethodID - Payment method identifier for the gift card
@returns {Object} Result object containing error (boolean), isFullAmountGC (boolean),
 */
function Handle(basket, paymentInformation, paymentMethodID) {
    var paymentInstruments = basket.getPaymentInstruments(paymentMethodID);
    var remainingAmount = COHelpers.calculateNonGiftCardAmount(basket);
    var isFullAmountGC = false, error = false;
    var giftCardNumber, pin;
    // No remaining amount
   if (remainingAmount.value === 0) {
        return {
            error: true,
            isFullAmountGC: true,
            errorMessage: Resource.msg('error.giftcard.already.full', 'checkout', null)
        };
    }
    var vaultEntries = paymentInformation.vaultEntries; 
    for (var i = 0; i < vaultEntries.length; i++) {
        if (vaultEntries[i].index === 0) {
          giftCardNumber = vaultEntries[i].vaultId;
        } else if (vaultEntries[i].index === 1) {
          pin = vaultEntries[i].vaultId;
        }
    } 
   
    var correlationId= request.httpHeaders.get('x-request-id');
    var userAgent = request.httpHeaders.get('user-agent');
   
    var giftCardRequest = {
        giftCardNumber: giftCardNumber,
        pin: pin,
        correlationId: correlationId,
        userAgent: userAgent,
    }
    // Validate balance (API / service call)
    var result = giftCardHelper.checkGiftCardBalance(giftCardRequest);
    if (!result || !result.balance_response_details || result.balance_response_details.length === 0) {
        return {
            error: true,
            isFullAmountGC: false,
            errorMessage: Resource.msg('error.giftcard.no.balance', 'checkout', null)
        };
    }
    for (var i = 0; i < result.balance_response_details.length; i++) {
        var details = result.balance_response_details[i];
        var availableBalance = parseFloat(details.balance);

        var existingGiftCards = basket.getPaymentInstruments(
            PaymentInstrument.METHOD_GIFT_CERTIFICATE
        );

        var incomingGC = String(details.gift_card_identifier).trim().toUpperCase();

        var iterator = existingGiftCards.iterator();
        while (iterator.hasNext()) {
            var existingPI = iterator.next();
            var existingGC = String(existingPI.getGiftCertificateCode()).trim().toUpperCase();

            if (existingGC === incomingGC) {
                return {
                    error: true,
                    isFullAmountGC: false,
                    errorMessage: Resource.msg('error.giftcard.duplicate', 'checkout', null)
                };
            }
        }

        if (availableBalance > 0) {
            // Apply gift card
            var applyAmount = remainingAmount.value < result.balance_response_details[0].balance ? remainingAmount.value : result.balance_response_details[0].balance;
            Transaction.wrap(function () {
                var paymentInstrument = basket.createGiftCertificatePaymentInstrument(
                    details.gift_card_identifier,
                    new Money(applyAmount, basket.currencyCode)
                );
                paymentInstrument.paymentTransaction.custom.giftcardNumber = details.gift_card_identifier;
                paymentInstrument.paymentTransaction.custom.gcRemainingAmount = availableBalance - applyAmount;
                paymentInstrument.paymentTransaction.custom.transactionCode = details.response_code;
            });
 
            if (details.balance >= remainingAmount.value) {
                isFullAmountGC = true;
            }
        } else {
            // Fail immediately if gift card has no balance
            return {
                errorMessage: Resource.msg('error.giftcard.no.balance', 'checkout', null),
                error: true,
                isFullAmountGC: isFullAmountGC
            };
        }
    }
    return {
        error: error,
        isFullAmountGC: isFullAmountGC,
        remainingOrderAmount: remainingAmount.value,
        balanceResponse: result.balance_response_details
    };
} 

function Authorize(currentBasket, paymentInstrument, paymentProcessor, authApplePayInfo, basket, browserInfoObj) {
    var ccAuthFraudHelper = require('*/cartridge/scripts/helpers/authFraudAPIHelper');
    var Enums = require("*/cartridge/scripts/helpers/enum");
    var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");
    var order = COHelpers.createOrder(currentBasket);
    var fraudValidationCode = Enums.CC_FRAUD_VALIDATION_CODE.NotValidated;
    var error = false;
    var errorCode= '';
    var serverErrors = [];
    var fieldErrors = {};
    var rescode = null;
    var resDetails = null;
    var externalCustomerID = paymentRequestDataHelper.getExternalCustomerID(order.customer, order);

    if (!order) {
        return new Status(Status.ERROR, 'ERROR', 'Order not found');
    }

    try {
        var giftCardrequestBody = ccAuthFraudHelper.getGiftCardFraudRequestBody(
            order,
            paymentInstrument,
            paymentProcessor,
            authApplePayInfo,
            basket,
            browserInfoObj, 
        );
        var giftCardAuthFraudResponse = ccAuthFraudHelper.getCCAuthFraudService().send({"body": giftCardrequestBody});
        giftCardAuthFraudResponse = giftCardAuthFraudResponse.response ? require("*/cartridge/scripts/helpers/json").parse(giftCardAuthFraudResponse.response) : giftCardAuthFraudResponse;
        var authResponse = giftCardAuthFraudResponse && giftCardAuthFraudResponse.auth_response ? giftCardAuthFraudResponse.auth_response : null;

        if (!giftCardAuthFraudResponse || !authResponse) {
            return {
                error: true,
                serverErrors: ["Invalid Gift Card response."]
            };
        }

       var giftCards =giftCardAuthFraudResponse.auth_response.authorizations && giftCardAuthFraudResponse.auth_response.authorizations.gift_cards;

       var giftCardAuth =giftCards && giftCards.length > 0 ? giftCards[0]: null;

        if (!giftCardAuth) {
            return {
                error: true,
                serverErrors: ["Gift Card authorization missing."]
            };
        }

        // Validate GC authorization
        if (!giftCardAuth.details ||
            giftCardAuth.details.response_code !== "AUTHORIZED") {

            return {
                error: true,
                rescode: giftCardAuth.details ? giftCardAuth.details.response_code: null
            };
        }

        // Extract fraud result
        if (giftCardAuthFraudResponse.fraud_response && giftCardAuthFraudResponse.fraud_response.fraud_validation_response_detail) {
           fraudValidationCode =giftCardAuthFraudResponse.fraud_response.fraud_validation_response_detail.validation_code;
        }

        if (!(authResponse && authResponse.three_ds_response)) {
            giftCardsetTransactionDetails(paymentInstrument, paymentProcessor, giftCardAuthFraudResponse, order, externalCustomerID);
            //set fraud status code
            giftCardsetFraudStatusCode(paymentInstrument, fraudValidationCode, order);
        } else if (authResponse && "three_ds_response" in authResponse && "result" in authResponse && authResponse.result == "SOFTDECLINE") {
            giftCardsetTransactionDetails(paymentInstrument, paymentProcessor, giftCardAuthFraudResponse, order, externalCustomerID);
            //set fraud status code
            giftCardsetFraudStatusCode(paymentInstrument, fraudValidationCode, order);
        }

    } catch (e) {
           Logger.error(
            "Error while authorizing GC payment method. Order {0}, Error- {1}, Stack - {2}",
            orderNumber,
            e.message,
            e.stack
        );
           return {
            error: true,
            serverErrors: ["Technical error during Gift Card authorization."]
        };
    }
    return { fieldErrors: fieldErrors, serverErrors: serverErrors, error: error, rescode: rescode, resDetails: resDetails, errorCode : errorCode};
}


function giftCardsetTransactionDetails(paymentInstrument, paymentProcessor, giftCardAuthFraudResponse, order, externalCustomerID) {
    try {
        var transactionID;
        var transactionID = giftCardAuthFraudResponse && giftCardAuthFraudResponse.auth_response && giftCardAuthFraudResponse.auth_response.authorizations && giftCardAuthFraudResponse.auth_response.authorizations.gift_cards.length > 0 ? giftCardAuthFraudResponse.auth_response.authorizations.gift_cards[0].payment_transaction_guid: "";
        var paymentTransactions = paymentInstrument.paymentTransaction;
        var authResponseString = giftCardAuthFraudResponse ? JSON.stringify(giftCardAuthFraudResponse) : "";

        Transaction.wrap(function () {
            paymentTransactions.setTransactionID(transactionID);
            paymentTransactions.setPaymentProcessor(paymentProcessor);
            paymentTransactions.custom.ccAuthResponse = authResponseString;
        });

    } catch (error) {
        Logger.error(error);
    }
}

function giftCardsetFraudStatusCode(paymentInstrument, fraudValidationCode, order) {
    var Enums = require("*/cartridge/scripts/helpers/enum");
    var Order = require("dw/order/Order");

    try {
        Transaction.wrap(function () {
            paymentInstrument.paymentTransaction.custom.fraudValidationCode = fraudValidationCode;
            //when fraud validation code is ACCEPT that mean, CC Auth is SUCCESS. Because fraud call is made only when CC Auth is success.
            //So when Auth is SUCCESS and Fraud validation status is ACCEPT, we set the payment status to paid
            if (fraudValidationCode && fraudValidationCode == Enums.CC_FRAUD_VALIDATION_CODE.Accept) {
                order.setPaymentStatus(Order.PAYMENT_STATUS_PAID);
            }
        });
    } catch (error) {
        Logger.error(error);
    }
}

exports.Handle = Handle;
exports.Authorize = Authorize;
