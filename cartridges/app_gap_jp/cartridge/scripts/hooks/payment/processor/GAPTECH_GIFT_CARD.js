'use strict';

/* API Includes */
var Transaction = require('dw/system/Transaction');
var Resource = require('dw/web/Resource');
var Money = require('dw/value/Money');
var Status = require('dw/system/Status');
var Logger = require('dw/system/Logger');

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

    var MAX_GIFT_CARDS = 5;
    var existingGiftCards = basket.getPaymentInstruments('GIFT_CARD');
    var existingCount = existingGiftCards.length;

    if ((existingCount) >= MAX_GIFT_CARDS) {
        return {
            error: true,
            isFullAmountGC: false,
            errorMessage: Resource.msg('error.giftcard.max.limit', 'checkout', null),
            existingCount: existingCount
        };
    }
    // No remaining amount
    if (remainingAmount.value === 0) {
        return {
            error: true,
            isFullAmountGC: true,
            errorMessage: Resource.msg('error.giftcard.already.full', 'checkout', null)
        };
    }

    var giftCardRequest = giftCardHelper.buildGiftCardRequest(paymentInformation.vaultEntries);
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
        var expiryDate = details.expiry_date;

        var incomingGC = String(details.gift_card_identifier).trim().toUpperCase();

        var iterator = paymentInstruments.iterator();
        while (iterator.hasNext()) {
            var existingPI = iterator.next();
            var existingGC = String(existingPI.paymentTransaction.custom.giftcardNumber).trim().toUpperCase();

            if (existingGC === incomingGC) {
                return {
                    error: true,
                    isFullAmountGC: false,
                    isDuplicateGC: true,
                    errorMessage: Resource.msg('error.giftcard.duplicate', 'checkout', null)
                };
            }
        }

        if (availableBalance > 0) {
            // Apply gift card
            var applyAmount = remainingAmount.value < result.balance_response_details[0].balance ? remainingAmount.value : result.balance_response_details[0].balance;
            Transaction.wrap(function () {
                var paymentInstrument = basket.createPaymentInstrument(
                    "GIFT_CARD",
                    new Money(applyAmount, basket.currencyCode)
                );
                paymentInstrument.paymentTransaction.custom.giftcardNumber = details.gift_card_identifier;
                paymentInstrument.paymentTransaction.custom.gcData =
                    JSON.stringify({
                        remainingAmount: availableBalance - applyAmount,
                        availableBalance: availableBalance,
                        expiryDate: expiryDate
                    });
                paymentInstrument.paymentTransaction.custom.transactionCode = details.response_code;
                paymentInstrument.paymentTransaction.custom.giftcardLastFour = paymentInformation.giftCardNumber ? String(paymentInformation.giftCardNumber).slice(-4) : details.last_four;
                paymentInstrument.paymentTransaction.custom.giftCardPin = giftCardRequest.pin;
            });

            if (details.balance >= remainingAmount.value) {
                isFullAmountGC = true;
            }
        } else {
            // Fail immediately if gift card has no balance
            return {
                errorMessage: Resource.msg('error.giftcard.no.balance', 'checkout', null),
                isZeroBalanceGC: true,
                error: true,
                isFullAmountGC: isFullAmountGC
            };
        }
    }
    return {
        error: error,
        isFullAmountGC: isFullAmountGC,
        remainingOrderAmount: remainingAmount.value,
        balanceResponse: result.balance_response_details,
        existingCount: existingCount + 1
    };
} 

/**
 * Sorts gift card payment instruments by expiry date (soonest first)
 * and distributes the order total across them accordingly.
 * Cards with remaining balance after full coverage get their amount reset to 0.
 *
 * @param {dw.order.Order} order - The current order
 * @returns {Object} result - { success: boolean, error: string }
 */
function applyGiftCardsByExpiry(order, removeGCData) {
    try {
        var paymentInstruments = order.getPaymentInstruments('GIFT_CARD');

        if (!paymentInstruments || paymentInstruments.length === 0) {
            return { success: true };
        }

        // Convert to plain array for sorting
        var gcList = [];
        var iter = paymentInstruments.iterator();
        while (iter.hasNext()) {
            if (removeGCData) {
                order.removePaymentInstrument(iter.next());
            } else {
                gcList.push(iter.next());
            }
        }

        if (gcList.length > 1) {
            gcList.sort(function (giftCardA, giftCardB) {
                var gcDataA = giftCardA.paymentTransaction.custom.gcData ? JSON.parse(giftCardA.paymentTransaction.custom.gcData) : null;
                var gcDataB = giftCardB.paymentTransaction.custom.gcData ? JSON.parse(giftCardB.paymentTransaction.custom.gcData) : null;

                var expiryA = gcDataA && gcDataA.expiryDate ? new Date(gcDataA.expiryDate) : null;
                var expiryB = gcDataB && gcDataB.expiryDate ? new Date(gcDataB.expiryDate) : null;

                // Primary sort: soonest expiry first
                if (!expiryA && !expiryB) {
                    // both have no expiry — fall through to balance sort
                } else {
                    if (!expiryA) return 1;   // no expiry goes last
                    if (!expiryB) return -1;

                    var expiryDiff = expiryA.getTime() - expiryB.getTime();
                    if (expiryDiff !== 0) return expiryDiff;
                    // expiry is equal — fall through to balance sort
                }

                // Secondary sort: higher available balance first (when expiry is equal or both null)
                var gcBalanceA = gcDataA && gcDataA.availableBalance ? parseFloat(gcDataA.availableBalance) : 0;
                var gcBalanceB = gcDataB && gcDataB.availableBalance ? parseFloat(gcDataB.availableBalance) : 0;
                return gcBalanceB - gcBalanceA; // descending — higher balance first
            });
        }
        if (gcList.length >= 1) {
            var remainingAmount = order.totalGrossPrice.value;
            var currencyCode = order.currencyCode;
            for (var i = 0; i < gcList.length; i++) {
                var pi = gcList[i];
                var gcData = pi.paymentTransaction.custom.gcData ? JSON.parse(pi.paymentTransaction.custom.gcData) : null;
                var gcBalance = gcData && gcData.availableBalance ? parseFloat(gcData.availableBalance) : 0;
                if (remainingAmount <= 0) {
                    Transaction.wrap(function () {
                        order.removePaymentInstrument(pi);
                    });
                    continue;
                }

                var deductAmount = Math.min(gcBalance, remainingAmount);
                remainingAmount -= deductAmount;
                remainingAmount = parseFloat(remainingAmount.toFixed(2));

                Transaction.wrap(function () {
                    pi.paymentTransaction.setAmount(new Money(deductAmount, currencyCode));
                });
            }
        }
        return { success: true };

    } catch (e) {
        return { success: false, error: e.message };
    }
}

function Authorize(orderNumber, paymentInstrument, paymentProcessor, authApplePayInfo, currentBasket, browserInfoObj, isReserved) {
    var ccAuthFraudHelper = require('*/cartridge/scripts/helpers/authFraudAPIHelper');
    var Enums = require("*/cartridge/scripts/helpers/enum");
    var OrderMgr = require("dw/order/OrderMgr");
    var order = OrderMgr.getOrder(orderNumber);
    var fraudValidationCode = Enums.CC_FRAUD_VALIDATION_CODE.NotValidated;
    var error = false;
    var errorCode = '';
    var serverErrors = [];
    var fieldErrors = {};
    var rescode = null;
    var resDetails = null;

    if (!order) {
        return new Status(Status.ERROR, 'ERROR', 'Order not found');
    }

    try {
        var giftCardrequestBody = ccAuthFraudHelper.getGiftCardFraudRequestBody(
            order,
            paymentInstrument,
            paymentProcessor,
            authApplePayInfo,
            currentBasket,
            browserInfoObj
        );
        var giftCardAuthFraudResponse = ccAuthFraudHelper.getCCAuthFraudService().send({"body": giftCardrequestBody});
        giftCardAuthFraudResponse = giftCardAuthFraudResponse.response ? require("*/cartridge/scripts/helpers/json").parse(giftCardAuthFraudResponse.response) : giftCardAuthFraudResponse;
        var authResponse = giftCardAuthFraudResponse && giftCardAuthFraudResponse.auth_response ? giftCardAuthFraudResponse.auth_response : null;
        var isApplePayOrder = currentBasket && currentBasket.custom.applePayOrder === "yes" ? true : false;
        if (giftCardAuthFraudResponse && 'error' in giftCardAuthFraudResponse) {
            rescode = ccAuthFraudResBody.responseCode;
            if (rescode !== 400) {
                error = false;
            }
            if (!isApplePayOrder) {
                var cancelAuthStatusHelper = require("*/cartridge/scripts/helpers/cancelAuthStatusHelper");
                cancelAuthStatusHelper.cancelAuthorization(order);
            }
            //let the order get placed. Do not throw error
        } else if (authResponse && authResponse.result === Enums.AUTH_RESPONSE_CODE.Fail) {
            error = true;
        }

        var giftCards = authResponse.authorizations && authResponse.authorizations.gift_cards ? authResponse.authorizations.gift_cards : null;
        var giftCardAuth = giftCards && giftCards.length > 0 ? giftCards[0]: null;

        if (!giftCardAuth) {
            return {
                error: true,
                errorMessage: Resource.msg("error.technical", "checkout", null),
            };
        }

        // Validate GC authorization
        if (!giftCardAuth.details ||
            giftCardAuth.details.response_code !== "AUTHORIZED") {
            return {
                error: true,
                rescode: giftCardAuth.details ? giftCardAuth.details.response_code: null,
                errorMessage: Resource.msg("error.technical", "checkout", null),
            };
        }

        // Extract fraud result
        if (giftCardAuthFraudResponse.fraud_response && giftCardAuthFraudResponse.fraud_response.fraud_validation_response_detail) {
           fraudValidationCode =giftCardAuthFraudResponse.fraud_response.fraud_validation_response_detail.validation_code;
        }

        if (authResponse && "result" in authResponse) {
            if(authResponse.result == "SUCCESS" || authResponse.result == "SOFTDECLINE") {
                giftCardsetTransactionDetails(paymentInstrument, paymentProcessor, giftCardAuthFraudResponse);
                //set fraud status code
                giftCardsetFraudStatusCode(paymentInstrument, fraudValidationCode, order);
            }
        }

    } catch (e) {
        Logger.error("Error while authorizing GC payment method. Order {0}, Error- {1}, Stack - {2}", order.orderNumber, e.message, e.stack);
        return {
            error: true,
            serverErrors: ["Technical error during Gift Card authorization."],
            errorMessage: Resource.msg("error.technical", "checkout", null)
        };
    }
    return { fieldErrors: fieldErrors, serverErrors: serverErrors, error: error, rescode: rescode, resDetails: resDetails, errorCode : errorCode};
}


function giftCardsetTransactionDetails(paymentInstrument, paymentProcessor, giftCardAuthFraudResponse) {
    try {
        var transactionID;
        var transactionID = giftCardAuthFraudResponse && giftCardAuthFraudResponse.auth_response && giftCardAuthFraudResponse.auth_response.authorizations && giftCardAuthFraudResponse.auth_response.authorizations.gift_cards.length > 0 ? giftCardAuthFraudResponse.auth_response.authorizations.gift_cards[0].payment_transaction_guid: "";
        var paymentTransactions = paymentInstrument.paymentTransaction;
        var authResponseString = giftCardAuthFraudResponse ? JSON.stringify(giftCardAuthFraudResponse) : "";

        Transaction.wrap(function () {
            paymentTransactions.setTransactionID(transactionID);
            paymentTransactions.setPaymentProcessor(paymentProcessor);
            paymentTransactions.custom.gcAuthResponse = authResponseString;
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
exports.applyGiftCardsByExpiry = applyGiftCardsByExpiry;
