'use strict';

var base = module.superModule;
var collections = require('*/cartridge/scripts/util/collections');

function Payment(currentBasket, currentCustomer, countryCode) {
    base.call(this, currentBasket, currentCustomer, countryCode);
    var paymentInstruments = currentBasket.paymentInstruments;

    this.selectedPaymentInstruments = paymentInstruments ?
        collections.map(paymentInstruments, function (paymentInstrument) {
            var results = {
                paymentMethod: paymentInstrument.paymentMethod,
                amount: paymentInstrument.paymentTransaction.amount.value
            };

            if (paymentInstrument.paymentMethod === 'CREDIT_CARD') {
                results.lastFour = paymentInstrument.creditCardNumberLastDigits;
                results.owner = paymentInstrument.creditCardHolder;
                results.expirationYear = paymentInstrument.creditCardExpirationYear;
                results.type = paymentInstrument.creditCardType;
                results.maskedCreditCardNumber = paymentInstrument.maskedCreditCardNumber;
                results.expirationMonth = paymentInstrument.creditCardExpirationMonth;
            } else if (paymentInstrument.paymentMethod === 'GIFT_CERTIFICATE') {
                results.giftCertificateCode = paymentInstrument.giftCertificateCode;
                results.maskedGiftCertificateCode = paymentInstrument.maskedGiftCertificateCode;
            } else if (paymentInstrument.paymentMethod === 'GIFT_CARD') {
                results.giftCardCode = paymentInstrument.paymentTransaction.custom.giftcardNumber;
                results.transactionCode = paymentInstrument.paymentTransaction.custom.transactionCode;
                results.maskedGiftCardCode = paymentInstrument.paymentTransaction.custom.giftcardLastFour;
            }

            return results;
        }) : null;
}

module.exports = Payment;