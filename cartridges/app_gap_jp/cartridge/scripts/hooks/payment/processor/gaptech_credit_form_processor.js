"use strict";

//API Includes
var PaymentInstrument = require("dw/order/PaymentInstrument");
var PaymentMgr = require("dw/order/PaymentMgr");

// Script modules
var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");

/**
 * Verifies the required information for billing form is provided.
 * @param {Object} req - The request object
 * @param {Object} paymentForm - the payment form
 * @param {Object} viewFormData - object contains billing form data
 * @returns {Object} an object that has error information or payment information
 */
function processForm(req, paymentForm, viewFormData) {

    var viewData = viewFormData;
    var creditCardErrors = {};

    if (!req.form.storedPaymentUUID) {
        // verify credit card form data
        creditCardErrors = COHelpers.validateCreditCard(paymentForm);
    }

    if (Object.keys(creditCardErrors).length) {
        return {
            fieldErrors: creditCardErrors,
            error: true
        };
    }

    viewData.paymentMethod = {
        value: paymentForm.paymentMethod.value,
        htmlName: paymentForm.paymentMethod.value
    };

    viewData.paymentInformation = {
        cardType: {
            value: paymentForm.creditCardFields.cardType.value,
            htmlName: paymentForm.creditCardFields.cardType.htmlName
        },
        cardNumber: {
            value: paymentForm.creditCardFields.cardNumber.value,
            htmlName: paymentForm.creditCardFields.cardNumber.htmlName
        },
        securityCode: {
            value: paymentForm.creditCardFields.securityCode.value,
            htmlName: paymentForm.creditCardFields.securityCode.htmlName
        },
        expirationMonth: {
            value: parseInt(
                paymentForm.creditCardFields.expirationMonth.selectedOption,
                10
            ),
            htmlName: paymentForm.creditCardFields.expirationMonth.htmlName
        },
        expirationYear: {
            value: parseInt(paymentForm.creditCardFields.expirationYear.value, 10),
            htmlName: paymentForm.creditCardFields.expirationYear.htmlName
        }
    };

    if (req.form.storedPaymentUUID) {
        viewData.storedPaymentUUID = req.form.storedPaymentUUID;
    }

    viewData.saveCard = paymentForm.creditCardFields.saveCard.checked;

    // process payment information
    if (viewData.storedPaymentUUID
        && req.currentCustomer.raw.authenticated
        && req.currentCustomer.raw.registered
    ) {
        var paymentMethod = PaymentMgr.getPaymentMethod(PaymentInstrument.METHOD_CREDIT_CARD);
        var allPaymentCards = paymentMethod ? paymentMethod.getActivePaymentCards().toArray() : [];

        // get the equivalent sfcc payment card type for the the GAP credit card service card type
        var gapCreditCardType = allPaymentCards.filter(function (paymentCard) {
            var requestedCardType = req.form.creditCardType;
            var gapCardType = "gapTechID" in paymentCard.custom && paymentCard.custom.gapTechID ? paymentCard.custom.gapTechID : "";

            return  requestedCardType == gapCardType || requestedCardType == paymentCard.cardType.toUpperCase();
        });

        viewData.paymentInformation.cardNumber.value = req.form.creditCardNumber;
        viewData.paymentInformation.cardType.value = gapCreditCardType.length > 0 ? gapCreditCardType[0].cardType : "";
        viewData.paymentInformation.securityCode.value = req.form.securityCode;
        viewData.paymentInformation.expirationMonth.value = Number(req.form.creditCardExpirationMonth);
        viewData.paymentInformation.expirationYear.value = Number(req.form.creditCardExpirationYear);
        viewData.paymentInformation.creditCardToken = req.form.storedPaymentUUID;

    }

    if (req.form.bfid) {
        viewData.paymentInformation.bluefintokenId = req.form.bfid;
    }

    return {
        error: false,
        viewData: viewData
    };
}

exports.processForm = processForm;
