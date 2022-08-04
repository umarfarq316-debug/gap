"use strict";

// API Includes
const Site = require("dw/system/Site").getCurrent();
const PaymentInstrument = require("dw/order/PaymentInstrument");
const PaymentMgr = require("dw/order/PaymentMgr");

// Script module includes
const addressHelper = require("*/cartridge/scripts/helpers/addressHelper");
const ccServices = require("*/cartridge/scripts/services/CCServices");

/**
 * This method saves the credit card by sending the request to the GAP service.
 *
 * @param {Object} currentBasket - the current shopping basket
 * @param {Object} customer - current customer
 * @param {Object} addressFields - billing address fields
 * @param {Object} creditCardFields - credit card form fields
 * @returns {Object} - save credit card response
 */
function saveCreditCard(currentBasket, customer, addressFields, creditCardFields) {
    // Getting credit card payment instrument from basket
    var paymentInstruments = currentBasket.getPaymentInstruments(PaymentInstrument.METHOD_CREDIT_CARD);

    if (empty(paymentInstruments)) {
        return { valid: false };
    }

    var cardType = creditCardFields.cardType.value;
    var paymentCard = PaymentMgr.getPaymentCard(cardType);
    var countryCode = addressFields.country.value.toUpperCase() || Site.getCustomPreferenceValue("countryCode").value;

    // Credit card object to send to save credit card service call
    var creditCardObj = getSaveCreditCardObj(customer, addressFields, creditCardFields, paymentCard, paymentInstruments[0].creditCardToken, countryCode);
    // Response object from save credit card service call
    var saveCreditCardResult = ccServices.saveCreditCard(creditCardObj, countryCode);

    if (saveCreditCardResult.error) {
        return {
            valid : false,
            errorMessage: saveCreditCardResult.error.message
        };
    }

    return {
        valid : true,
        result: saveCreditCardResult.parseJSON()
    };
}

/**
 * Constructs the payload object to send to save credit card service call
 *
 * @param {Object} customer - current customer
 * @param {Object} addressFields - billing address fields
 * @param {Object} creditCardFields - credit card form fields
 * @param {Object} paymentCard - payment card holds gapTechID info
 * @param {String} creditCardToken - vault id in payment instrument
 * @param {String} countryCode - current country code
 * @returns {Object}
 */
function getSaveCreditCardObj(customer, addressFields, creditCardFields, paymentCard, creditCardToken, countryCode) {
    return !empty(addressFields) ? {
        id: creditCardToken,
        idType: "VAULT",
        lastFourDigits: creditCardFields.cardNumber.value ? creditCardFields.cardNumber.value.substr(creditCardFields.cardNumber.value.length - 4) : "",
        type: paymentCard ? paymentCard.custom.gapTechID : "",
        expirationMonth: creditCardFields.expirationMonth.value || "",
        expirationYear: creditCardFields.expirationYear.value || "",
        billingAddress: {
            firstName: addressFields.firstName.value || "",
            lastName: addressFields.lastName.value || "",
            addressLine1: addressFields.address1.value || "",
            addressLine2: addressFields.address2.value || "",
            city: addressFields.city.value || "",
            zipCode: addressFields.postalCode.value || "",
            state: addressHelper.getPrefectureCode(addressFields),
            countryCode: countryCode,
            dayPhone: addressFields.phone.value || "",
            isGuest: !customer.raw.authenticated
        }
    } : {};
}

module.exports = {
    saveCreditCard: saveCreditCard
};
