"use strict";

//scripts Includes
var collections = require("*/cartridge/scripts/util/collections");
var brandHelper = require("*/cartridge/scripts/helpers/brand");

//API Includes
var PaymentInstrument = require("dw/order/PaymentInstrument");
var PaymentMgr = require("dw/order/PaymentMgr");
var PaymentStatusCodes = require("dw/order/PaymentStatusCodes");
var Resource = require("dw/web/Resource");
var Transaction = require("dw/system/Transaction");
var Logger = require("dw/system/Logger").getLogger("GapCCPayment");
var URLUtils = require("dw/web/URLUtils");

/**
 * Makes a service call to GAP to retrive a Credit Card Token for the CC number sent in the request
 * @param {Object} paymentInformation - contains information of a Credit Card
 * @returns {Object} a token service response
 */
function createToken(paymentInformation) {
    var ccTokenHelper = require("*/cartridge/scripts/token/ccTokenHelper");
    //Makes a call to the Vault service to get our token, if we need to tokenize from the billing page
    // && only tokenize if we dont have a saved card, which should already have a token attached
    var tokenService = ccTokenHelper.getTokenService();
    var ccTokenResponse = tokenService.send({"body": ccTokenHelper.getVaultIDRequestBody(paymentInformation)});
    ccTokenResponse.response = ccTokenResponse.response ? JSON.parse(ccTokenResponse.response) : null;

    return ccTokenResponse;
}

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
            Logger.error(Resource.msgf("error.applicable.cc.type.not.found", "checkout", "", paymentCardValue));
            // Invalid Payment Instrument
            var invalidPaymentMethod = Resource.msg("error.payment.not.valid", "checkout", null);

            return { fieldErrors: [], serverErrors: [invalidPaymentMethod], error: true };
        }
    }
    var ccToken = paymentInformation.creditCardToken ? paymentInformation.creditCardToken : null;

    // Do CC Validation or Generate CC token only for new credit card
    if (!ccToken) {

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

        if (creditCardStatus.error) {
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
            var ccTokenResponse = createToken(paymentInformation);

            if (ccTokenResponse.error) {
                serverErrors.push(
                    //TODO customer-service-br & customer-service-gap content asset for customer service page should be added in respective tasks.
                    Resource.msgf("error.technical.contact.customer.service", "checkout", null, URLUtils.url("Page-Show", "cid", brandHelper.getContentId("customer-service")).toString())
                );

                return { fieldErrors: [cardErrors], serverErrors: serverErrors, error: true };
            } else if (ccTokenResponse.response && ccTokenResponse.response.length > 0 && ccTokenResponse.response[0].vaultId) {
                ccToken = ccTokenResponse.response[0].vaultId;
            } else {
                Logger.error(Resource.msg("error.token.not.found", "checkout", null));
                serverErrors.push(
                    Resource.msgf("error.technical.contact.customer.service", "checkout", null, URLUtils.url("Page-Show", "cid", brandHelper.getContentId("customer-service")).toString())
                );

                return { fieldErrors: [cardErrors], serverErrors: serverErrors, error: true };
            }
        } catch (e) {
            Logger.error(Resource.msgf("error.CC.token.service.call", "checkout", "", e.message, e.stack));
            serverErrors.push(
                //TODO customer-service-br & customer-service-gap content asset for customer service page should be added in respective tasks.
                Resource.msgf("error.technical.contact.customer.service", "checkout", null, URLUtils.url("Page-Show", "cid", brandHelper.getContentId("customer-service")).toString())
            );

            return { fieldErrors: [cardErrors], serverErrors: serverErrors, error: true };
        }
    }

    //create order payment instrument when we have credit card token available
    if (ccToken) {
        try {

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
                paymentInstrument.setCreditCardNumber(cardNumber);
                paymentInstrument.setCreditCardType(cardType);
                paymentInstrument.setCreditCardExpirationMonth(expirationMonth);
                paymentInstrument.setCreditCardExpirationYear(expirationYear);
                paymentInstrument.setCreditCardToken(ccToken);
            });
        } catch (e) {
            Logger.error(Resource.msgf("error.creating.payment.instrument", "checkout", "", e.message, e.stack));
            serverErrors.push(
                Resource.msgf("error.technical.contact.customer.service", "checkout", null, URLUtils.url("Page-Show", "cid", brandHelper.getContentId("customer-service")).toString())
            );

            return { fieldErrors: [cardErrors], serverErrors: serverErrors, error: true };
        }
    }

    return { fieldErrors: cardErrors, serverErrors: serverErrors, error: false };
}

/**
 * Authorizes a payment using a credit card. Customizations may use other processors and custom
 * logic to authorize credit card payment.
 * @param {number} orderNumber - The current order's number
 * @param {dw.order.PaymentInstrument} paymentInstrument -  The payment instrument to authorize
 * @param {dw.order.PaymentProcessor} paymentProcessor -  The payment processor of the current
 *      payment method
 * @return {Object} returns an error object
 */
function Authorize(orderNumber, paymentInstrument, paymentProcessor) {
    var serverErrors = [];
    var fieldErrors = {};
    var error = false;

    var OrderMgr = require("dw/order/OrderMgr");
    var order = OrderMgr.getOrder(orderNumber);
    var ccAuthResBody;
    var { AUTH_RESPONSE_CODE } = require("*/cartridge/scripts/helpers/enum");

    //Payment Authorization
    try {
        var ccAuthHelper = require("*/cartridge/scripts/ccAuth/ccAuthHelper");
        var ccAuthRequestBody = ccAuthHelper.getCCAuthRequestBody(order);
        var ccAuthResponse = ccAuthHelper.getCCAuthService().send({"body": ccAuthRequestBody});
        ccAuthResBody = ccAuthResponse.response ? JSON.parse(ccAuthResponse.response) : null;

        if (ccAuthResponse.error) {
            error = true;
        } else if (ccAuthResBody && ccAuthResBody.header && ccAuthResBody.header.result && ccAuthResBody.header.result === AUTH_RESPONSE_CODE.Fail) {
            error = true;
            Logger.error(Resource.msgf("error.cc.not.authorized", "checkout", "", orderNumber, ccAuthResBody.authorizations && ccAuthResBody.authorizations.length > 0 ? ccAuthResBody.authorizations[0].status : "",  ccAuthResBody.header.result));
        } else if (ccAuthResBody && ccAuthResBody.header && ccAuthResBody.header.result && ccAuthResBody.header.result === AUTH_RESPONSE_CODE.Success) {
            //Do fraud validation when status is SUCCESS.
        } else if (ccAuthResBody && ccAuthResBody.header && ccAuthResBody.header.result && ccAuthResBody.header.result === AUTH_RESPONSE_CODE.SoftDecline) {
            //When status is SOFTDECLINE, skip fraud validation.
        } else {
            error = true;
            Logger.error(Resource.msgf("error.cc.auth.no.authorizations.found", "checkout", "", orderNumber));
        }

        Transaction.wrap(function () {
            paymentInstrument.paymentTransaction.setTransactionID(orderNumber);
            paymentInstrument.paymentTransaction.setPaymentProcessor(paymentProcessor);
        });
    } catch (e) {
        error = true;
        Logger.error(Resource.msgf("error.authorize.cc", "checkout", "", orderNumber, e.message, e.stack));
    }

    return { fieldErrors: fieldErrors, serverErrors: serverErrors, error: error };
}

exports.Handle = Handle;
exports.Authorize = Authorize;
