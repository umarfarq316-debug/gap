'use strict';

/* API Includes */
var Transaction = require('dw/system/Transaction');
var Resource = require('dw/web/Resource');
var Money = require('dw/value/Money');
var PaymentTransaction = require('dw/order/PaymentTransaction');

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
        isFullAmountGC = true;
    }

    // Prevent duplicate gift cards
    for (var i = 0; i < paymentInstruments.length; i++) {
        if (paymentInstruments[i].getGiftCertificateCode() === paymentInformation.giftCardNumber) {
            return {
                error: true,
                isFullAmountGC: false,
                errorMessage: Resource.msg('error.giftcard.duplicate', 'checkout', null)
            };
        }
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

        if (availableBalance > 0) {
            // Apply gift card
            Transaction.wrap(function () {
                var applyAmount = Math.min(remainingAmount.value, availableBalance);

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

exports.Handle = Handle;
