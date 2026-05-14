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
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");
    var paymentInstruments = basket.getPaymentInstruments(paymentMethodID);
    Transaction.wrap(function() {
        basketCalculationHelpers.calculateTotals(basket);
    });

    var remainingAmount = COHelpers.calculateNonGiftCardAmount(basket);
    var isFullAmountGC = false, error = false;

    var MAX_GIFT_CARDS = preferences.getValue("MaxgiftCard");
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

    var availableBalance = parseFloat(paymentInformation.gcBalance);
    var expiryDate = paymentInformation.expiry_date;

    var incomingGC = String(paymentInformation.gift_card_identifier).trim().toUpperCase();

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
        var applyAmount = remainingAmount.value < paymentInformation.gcBalance ? remainingAmount.value : paymentInformation.gcBalance;
        Transaction.wrap(function () {
            var paymentInstrument = basket.createPaymentInstrument(
                "GIFT_CARD",
                new Money(applyAmount, basket.currencyCode)
            );
            paymentInstrument.paymentTransaction.custom.giftcardNumber = paymentInformation.gift_card_identifier;
            paymentInstrument.paymentTransaction.custom.gcData =
                JSON.stringify({
                    remainingAmount: availableBalance - applyAmount,
                    availableBalance: availableBalance,
                    expiryDate: expiryDate
                });
            paymentInstrument.paymentTransaction.custom.transactionCode = paymentInformation.response_code;
            paymentInstrument.paymentTransaction.custom.giftcardLastFour = paymentInformation.giftCardNumber ? String(paymentInformation.giftCardNumber).slice(-4) : paymentInformation.gcLastFour;
            paymentInstrument.paymentTransaction.custom.giftCardPin = giftCardRequest.pin;
        });

        if (paymentInformation.gcBalance >= remainingAmount.value) {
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
    return {
        error: error,
        isFullAmountGC: isFullAmountGC,
        remainingOrderAmount: remainingAmount.value,
        balanceResponse: paymentInformation,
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

exports.Handle = Handle;
exports.applyGiftCardsByExpiry = applyGiftCardsByExpiry;
