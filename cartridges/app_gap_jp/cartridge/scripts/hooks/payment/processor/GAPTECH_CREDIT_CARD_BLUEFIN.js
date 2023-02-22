"use strict";

/* global request */

//API Includes
var PaymentInstrument = require("dw/order/PaymentInstrument");
var PaymentMgr = require("dw/order/PaymentMgr");
var PaymentStatusCodes = require("dw/order/PaymentStatusCodes");
var Resource = require("dw/web/Resource");
var Transaction = require("dw/system/Transaction");
var Logger = require("dw/system/Logger").getLogger("GapCCPayment");
var URLUtils = require("dw/web/URLUtils");


var GAPTECH_CREDITCARD = require("./GAPTECH_CREDIT_CARD");

/**
 * Verifies that entered credit card information is a valid card. If the information is valid a
 * credit card payment instrument is created
 * @param {dw.order.Basket} basket Current users's basket
 * @param {Object} paymentInformation - contains information of a Credit Card
 * @param {string} paymentMethodID - paymentmethodID
 * @param {Object} req the request object
 * @return {Object} returns an error object
 */
function Handle(basket, paymentInformation, paymentMethodID, req) {
    //scripts Includes
    var brandHelper = require("*/cartridge/scripts/helpers/brand");
    var collections = require("*/cartridge/scripts/util/collections");

    var currentBasket = basket;
    var cardErrors = {};
    var cardNumber = paymentInformation.cardNumber.value;
    var cardSecurityCode = paymentInformation.securityCode.value;
    var expirationMonth = paymentInformation.expirationMonth.value;
    var expirationYear = paymentInformation.expirationYear.value;
    var serverErrors = [];
    var creditCardStatus;

    var cardType = paymentInformation.cardType.value;
    var paymentCard = PaymentMgr.getPaymentCard(cardType);

    // Validates payment instrument
    if (paymentMethodID === PaymentInstrument.METHOD_CREDIT_CARD) {
        var creditCardPaymentMethod = PaymentMgr.getPaymentMethod(PaymentInstrument.METHOD_CREDIT_CARD);
        var paymentCardValue = PaymentMgr.getPaymentCard(cardType);

        //gets the list of configured online credit cards
        var applicablePaymentCards = creditCardPaymentMethod.getApplicablePaymentCards(
            req.currentCustomer.raw,
            req.geolocation.countryCode,
            null
        );

        //checks if the entered CC type is available in the list of applicable credit card types
        if (!applicablePaymentCards.contains(paymentCardValue)) {
            Logger.error("Credit Card type - {0} is not found in applicable CC types", paymentCardValue);
            // Invalid Payment Instrument
            var invalidPaymentMethod = Resource.msg("error.payment.not.valid", "checkout", null);

            return { fieldErrors: [], serverErrors: [invalidPaymentMethod], error: true };
        }
    }
    var ccToken = paymentInformation.creditCardToken ? paymentInformation.creditCardToken : null;

    // Do CC Validation or Generate CC token only for new credit card
    if (!ccToken) {
        var bluefinServices = require("*/cartridge/scripts/services/BluefinServices");

        if (paymentCard) {
            creditCardStatus = paymentCard.verify(
                expirationMonth,
                expirationYear,
                cardNumber,
                cardSecurityCode
            );
        } else {
            cardErrors[paymentInformation.cardNumber.htmlName] =
                Resource.msg("error.invalid.card.number", "creditCard", null);

            return { fieldErrors: [cardErrors], serverErrors: serverErrors, error: true };
        }

        if (creditCardStatus.error && creditCardStatus.message != PaymentStatusCodes.CREDITCARD_INVALID_CARD_NUMBER) {
            collections.forEach(creditCardStatus.items, function (item) {
                switch (item.code) {
                    case PaymentStatusCodes.CREDITCARD_INVALID_CARD_NUMBER:
                        cardErrors[paymentInformation.cardNumber.htmlName] =
                            Resource.msg("error.invalid.card.number", "creditCard", null);
                        break;

                    case PaymentStatusCodes.CREDITCARD_INVALID_EXPIRATION_DATE:
                        cardErrors[paymentInformation.expirationMonth.htmlName] =
                            Resource.msg("error.expired.credit.card", "creditCard", null);
                        cardErrors[paymentInformation.expirationYear.htmlName] =
                            Resource.msg("error.expired.credit.card", "creditCard", null);
                        break;

                    case PaymentStatusCodes.CREDITCARD_INVALID_SECURITY_CODE:
                        cardErrors[paymentInformation.securityCode.htmlName] =
                            Resource.msg("error.invalid.security.code", "creditCard", null);
                        break;
                    default:
                        serverErrors.push(
                            Resource.msg("error.card.information.error", "creditCard", null)
                        );
                }
            });

            return { fieldErrors: [cardErrors], serverErrors: serverErrors, error: true };
        }

        try {
            // calling createToken method make service call to retrive the CC token
            var ccTokenResponse = bluefinServices.getCreditCardVaultID(paymentInformation.cardNumber.value, paymentInformation.bluefintokenId);
            var responseObj = ccTokenResponse.parseJSON();

            if (ccTokenResponse.error) {
                serverErrors.push(
                    Resource.msgf("error.technical.contact.customer.service", "checkout", null, URLUtils.url("Page-Show", "cid", brandHelper.getContentId("customer-service")).toString())
                );

                return { fieldErrors: [cardErrors], serverErrors: serverErrors, error: true };
            } else if (responseObj && responseObj.length > 0 && responseObj[0].responseData) {
                ccToken = responseObj[0].responseData;
            } else {
                Logger.error("GetVaultIds Service: Credit Card Token not found");
                serverErrors.push(
                    Resource.msgf("error.technical.contact.customer.service", "checkout", null, URLUtils.url("Page-Show", "cid", brandHelper.getContentId("customer-service")).toString())
                );

                return { fieldErrors: [cardErrors], serverErrors: serverErrors, error: true };
            }
        } catch (e) {
            Logger.error("Error while making service call to get the Credit Card token. Error message: {0}, Stack trace: {1}", e.message, e.stack);
            serverErrors.push(
                Resource.msgf("error.technical.contact.customer.service", "checkout", null, URLUtils.url("Page-Show", "cid", brandHelper.getContentId("customer-service")).toString())
            );

            return { fieldErrors: [cardErrors], serverErrors: serverErrors, error: true };
        }
    }

    //create order payment instrument when we have credit card token available
    if (ccToken) {

        try {
            var server = require("server");
            var blackboxform = server.forms.getForm("blackbox");
            blackboxform.clear();

            blackboxform.blackboxDeviceID.value = request.httpParameterMap.blackboxdeviceid.stringValue || "";

            Transaction.wrap(function () {
                var paymentInstruments = currentBasket.getPaymentInstruments(
                    PaymentInstrument.METHOD_CREDIT_CARD
                );

                //remove existing Credit Card payment instruments
                collections.forEach(paymentInstruments, function (item) {
                    currentBasket.removePaymentInstrument(item);
                });

                var paymentInstrument = currentBasket.createPaymentInstrument(
                    PaymentInstrument.METHOD_CREDIT_CARD, currentBasket.totalGrossPrice
                );

                paymentInstrument.setCreditCardHolder(currentBasket.billingAddress.fullName);
                paymentInstrument.setCreditCardNumber(paymentInformation.cardNumber.value);
                paymentInstrument.setCreditCardType(cardType);
                paymentInstrument.setCreditCardExpirationMonth(expirationMonth);
                paymentInstrument.setCreditCardExpirationYear(expirationYear);
                paymentInstrument.setCreditCardToken(ccToken);
            });
        } catch (e) {
            Logger.error("Error while creating payment instrument. Error message: {0}, Stack trace: {1}", e.message, e.stack);
            serverErrors.push(
                Resource.msgf("error.technical.contact.customer.service", "checkout", null, URLUtils.url("Page-Show", "cid", brandHelper.getContentId("customer-service")).toString())
            );

            return { fieldErrors: [cardErrors], serverErrors: serverErrors, error: true };
        }

    }

    return { fieldErrors: cardErrors, serverErrors: serverErrors, error: false };
}

exports.Handle = Handle;
exports.Authorize = GAPTECH_CREDITCARD.Authorize;
