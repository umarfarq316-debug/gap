"use strict";

/* global request */

//API Includes
var PaymentInstrument = require("dw/order/PaymentInstrument");
var PaymentMgr = require("dw/order/PaymentMgr");
var PaymentStatusCodes = require("dw/order/PaymentStatusCodes");
var Resource = require("dw/web/Resource");
var Transaction = require("dw/system/Transaction");
var Logger = require("dw/system/Logger").getLogger("GapCCPayment");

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
    ccTokenResponse.response = ccTokenResponse.response ? require("*/cartridge/scripts/helpers/json").parse(ccTokenResponse.response) : null;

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
    //scripts Includes
    var collections = require("*/cartridge/scripts/util/collections");
    var customerServiceLink = require("*/cartridge/scripts/helpers/content").getCustomerServiceURL();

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
                    Resource.msgf("error.technical.contact.customer.service", "checkout", null, customerServiceLink)
                );

                return { fieldErrors: [cardErrors], serverErrors: serverErrors, error: true };
            } else if (ccTokenResponse.response && ccTokenResponse.response.length > 0 && ccTokenResponse.response[0].vaultId) {
                ccToken = ccTokenResponse.response[0].vaultId;
            } else {
                Logger.error("GetVaultIds Service: Credit Card Token not found");
                serverErrors.push(
                    Resource.msgf("error.technical.contact.customer.service", "checkout", null, customerServiceLink)
                );

                return { fieldErrors: [cardErrors], serverErrors: serverErrors, error: true };
            }
        } catch (e) {
            Logger.error("Error while making service call to get the Credit Card token. Error message: {0}, Stack trace: {1}", e.message, e.stack);
            serverErrors.push(
                //TODO customer-service-br & customer-service-gap content asset for customer service page should be added in respective tasks.
                Resource.msgf("error.technical.contact.customer.service", "checkout", null, customerServiceLink)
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
                paymentInstrument.setCreditCardNumber(cardNumber);
                paymentInstrument.setCreditCardType(cardType);
                paymentInstrument.setCreditCardExpirationMonth(expirationMonth);
                paymentInstrument.setCreditCardExpirationYear(expirationYear);
                paymentInstrument.setCreditCardToken(ccToken);
            });
        } catch (e) {
            Logger.error("Error while creating payment instrument. Error message: {0}, Stack trace: {1}", e.message, e.stack);
            serverErrors.push(
                Resource.msgf("error.technical.contact.customer.service", "checkout", null, customerServiceLink)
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
function Authorize(orderNumber, paymentInstrument, paymentProcessor, authApplePayInfo, basket, browserInfoObj, isReserved) {
    var Enums = require("*/cartridge/scripts/helpers/enum");
    var serverErrors = [];
    var fieldErrors = {};
    var error = false;
    var rescode = '';
    var errorCode= '';
    var OrderMgr = require("dw/order/OrderMgr");
    var order = OrderMgr.getOrder(orderNumber);
    var ccAuthFraudResBody;
    var fraudValidationCode = Enums.CC_FRAUD_VALIDATION_CODE.NotValidated;

    //Payment Authorization
    try {
        var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");
        var ccAuthFraudHelper = require("*/cartridge/scripts/helpers/authFraudAPIHelper.js");
        var externalCustomerID = paymentRequestDataHelper.getExternalCustomerID(order.customer, order);
        var ccAuthFraudRequestBody = ccAuthFraudHelper.getAuthFraudValidationRequestBody(order, authApplePayInfo, basket, browserInfoObj);
        var ccAuthFraudResponse = ccAuthFraudHelper.getCCAuthFraudService().send({"body": ccAuthFraudRequestBody});
        ccAuthFraudResBody = ccAuthFraudResponse.response ? require("*/cartridge/scripts/helpers/json").parse(ccAuthFraudResponse.response) : ccAuthFraudResponse;
        var rescode, resDetails;

        var authResponse = ccAuthFraudResBody && ccAuthFraudResBody.auth_response ? ccAuthFraudResBody.auth_response : null;
        var threeDSResponse = authResponse && authResponse.three_ds_response ? authResponse.three_ds_response : null;
        var fraudDetail = ccAuthFraudResBody && ccAuthFraudResBody.fraud_response && ccAuthFraudResBody.fraud_response.fraud_validation_response_detail ? ccAuthFraudResBody.fraud_response.fraud_validation_response_detail : null;
        var isApplePayOrder = basket && basket.custom.applePayOrder === "yes" ? true : false;

        if (ccAuthFraudResBody && 'error' in ccAuthFraudResBody) {
            rescode = ccAuthFraudResBody.responseCode;
            if (rescode !== 400) {
                error = false;
            }
            if (!isApplePayOrder) {
                var cancelAuthStatusHelper = require("*/cartridge/scripts/helpers/cancelAuthStatusHelper");
                cancelAuthStatusHelper.cancelAuthorization(order);
            }
            //let the order get placed. Do not throw error
        } else if (!empty(threeDSResponse) && threeDSResponse.status != Enums.PaymentStatus.ERROR) {
            resDetails = threeDSResponse || null;
            rescode = resDetails && resDetails.reason_code ? resDetails.reason_code : null;
        } else if (authResponse && authResponse.result === Enums.AUTH_RESPONSE_CODE.Fail) {
            error = true;
        }

        // Handle Apple Pay soft decline or null response
        if (isApplePayOrder && ((authResponse && authResponse.result === Enums.PaymentStatus.SOFTDECLINE) || (ccAuthFraudResponse && ccAuthFraudResponse.response == null))) {
            error = true;
            errorCode = "APPLEPAY_HARD_DECLINE";
        }

        // Set fraud validation code if present
        if (fraudDetail && fraudDetail.validation_code) {
            fraudValidationCode = fraudDetail.validation_code;
        }

        if (!(authResponse && authResponse.three_ds_response)) {
            setTransactionDetails(paymentInstrument, paymentProcessor, ccAuthFraudResBody, order, externalCustomerID);
            //set fraud status code
            setFraudStatusCode(paymentInstrument, fraudValidationCode, order);
        } else if (authResponse && "three_ds_response" in authResponse && "result" in authResponse && authResponse.result == "SOFTDECLINE") {
            setTransactionDetails(paymentInstrument, paymentProcessor, ccAuthFraudResBody, order, externalCustomerID);
            //set fraud status code
            setFraudStatusCode(paymentInstrument, fraudValidationCode, order);
        }

    } catch (e) {
        if (basket.custom.applePayOrder === "yes") {
            error = true;
            errorCode = "APPLEPAY_HARD_DECLINE";
        } else {
            error = false;
            var messageID = "Error while authorizing CC payment method. Order Number - {0}, Error- {1}, Stack - {2}";
            Logger.error(messageID, orderNumber, e.message, e.stack);
        }
    }


    return { fieldErrors: fieldErrors, serverErrors: serverErrors, error: error, rescode: rescode, resDetails: resDetails, errorCode : errorCode};
}

/**
 * Saves transaction id and processor in order payment instrument
 * @param {dw.order.OrderPaymentInstrument} paymentInstrument
 * @param {dw.order.PaymentProcessor} paymentProcessor
 * @param {Object} ccAuthFraudResBody
 */
function setTransactionDetails(paymentInstrument, paymentProcessor, ccAuthFraudResBody, order, externalCustomerID) {
    try {
        var transactionID;
        if (order.custom.applePayOrder === "yes") {
            transactionID = ccAuthFraudResBody && ccAuthFraudResBody.auth_response && ccAuthFraudResBody.auth_response.authorizations && ccAuthFraudResBody.auth_response.authorizations.apple_pay ? ccAuthFraudResBody.auth_response.authorizations.apple_pay.payment_transaction_guid: "";
            externalCustomerID = session.custom.externalCustomerId;
        } else {
            transactionID = ccAuthFraudResBody && ccAuthFraudResBody.auth_response && ccAuthFraudResBody.auth_response.authorizations && ccAuthFraudResBody.auth_response.authorizations.credit_cards.length > 0 ? ccAuthFraudResBody.auth_response.authorizations.credit_cards[0].payment_transaction_guid: "";
        }
        var paymentTransactions = paymentInstrument.paymentTransaction;
        var authResponseString = ccAuthFraudResBody ? JSON.stringify(ccAuthFraudResBody) : "";

        Transaction.wrap(function () {
            paymentTransactions.setTransactionID(transactionID);
            paymentTransactions.setPaymentProcessor(paymentProcessor);
            paymentTransactions.custom.ccAuthResponse = authResponseString;
            order.custom.externalCustomerID = externalCustomerID ? externalCustomerID : "";
        });

    } catch (error) {
        Logger.error(error);
    }
}

/**
 * Saves fraud validation status in in order payment instrument
 * @param {dw.order.OrderPaymentInstrument} paymentInstrument
 * @param {String} fraudValidationCode
 */
function setFraudStatusCode(paymentInstrument, fraudValidationCode, order) {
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

/**
 * Authorizes a payment using a credit in OOBO Flow. Customizations may use other processors and custom
 * logic to authorize credit card payment.
 * @param {number} orderNumber - The current order's number
 * @param {dw.order.PaymentInstrument} paymentInstrument -  The payment instrument to authorize
 * @param {dw.order.PaymentProcessor} paymentProcessor -  The payment processor of the current
 *      payment method
 * @return {Object} returns an error object
 */
function AuthorizeOOBO(orderNumber, paymentInstrument, paymentProcessor, order) {
    var Enums = require("*/cartridge/scripts/helpers/enum");
    var serverErrors = [];
    var fieldErrors = {};
    var error = false;
    var rescode = '';
    var errorCode = '';
    var authApplePayInfo = null;
    var browserInfoObj = null;
    var ccAuthFraudResBody;
    var fraudValidationCode = Enums.CC_FRAUD_VALIDATION_CODE.NotValidated;

    //Payment Authorization
    try {
        var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");
        var ccAuthFraudHelper = require("*/cartridge/scripts/helpers/authFraudAPIHelper.js");
        var externalCustomerID = paymentRequestDataHelper.getExternalCustomerID(order.customer, order);
        var ccAuthFraudRequestBody = ccAuthFraudHelper.getAuthFraudValidationRequestBody(order, authApplePayInfo, order, browserInfoObj);
        var ccAuthFraudResponse = ccAuthFraudHelper.getCCAuthFraudService().send({ "body": ccAuthFraudRequestBody });
        ccAuthFraudResBody = ccAuthFraudResponse.response ? require("*/cartridge/scripts/helpers/json").parse(ccAuthFraudResponse.response) : ccAuthFraudResponse;
        var rescode, resDetails;

        var authResponse = ccAuthFraudResBody && ccAuthFraudResBody.auth_response ? ccAuthFraudResBody.auth_response : null;
        var threeDSResponse = authResponse && authResponse.three_ds_response ? authResponse.three_ds_response : null;
        var fraudDetail = ccAuthFraudResBody && ccAuthFraudResBody.fraud_response && ccAuthFraudResBody.fraud_response.fraud_validation_response_detail ? ccAuthFraudResBody.fraud_response.fraud_validation_response_detail : null;
        var isApplePayOrder = order && order.custom.applePayOrder === "yes" ? true : false;

        if (ccAuthFraudResBody && 'error' in ccAuthFraudResBody) {
            rescode = ccAuthFraudResBody.responseCode;
            // To handel the InvalidAccessToken error.
            if (rescode === 401) {
                error = true;
                throw new Error("Access Denied to requested resource");
            }
            // To handel the Invalid Request Data.
            if (rescode === 400) {
                error = true;
            }
            if (!isApplePayOrder) {
                var cancelAuthStatusHelper = require("*/cartridge/scripts/helpers/cancelAuthStatusHelper");
                cancelAuthStatusHelper.cancelAuthorization(order);
            }
            //let the order get placed. Do not throw error
        } else if (!empty(threeDSResponse) && threeDSResponse.status != Enums.PaymentStatus.ERROR) {
            resDetails = threeDSResponse || null;
            rescode = resDetails && resDetails.reason_code ? resDetails.reason_code : null;
        } else if (authResponse && authResponse.result === Enums.AUTH_RESPONSE_CODE.Fail) {
            error = true;
        }

        // Set fraud validation code if present
        if (fraudDetail && fraudDetail.validation_code) {
            fraudValidationCode = fraudDetail.validation_code;
        }

        if (!(authResponse && authResponse.three_ds_response)) {
            setTransactionDetails(paymentInstrument, paymentProcessor, ccAuthFraudResBody, order, externalCustomerID);
            //set fraud status code
            setFraudStatusCode(paymentInstrument, fraudValidationCode, order);
        } else if (authResponse && "three_ds_response" in authResponse && "result" in authResponse && authResponse.result == "SOFTDECLINE") {
            setTransactionDetails(paymentInstrument, paymentProcessor, ccAuthFraudResBody, order, externalCustomerID);
            //set fraud status code
            setFraudStatusCode(paymentInstrument, fraudValidationCode, order);
        }
    } catch (e) {
        error = true;
        var messageID = "Error while authorizing CC payment method. Order Number - {0}, Error- {1}, Stack - {2}";
        Logger.error(messageID, orderNumber, e.message, e.stack);
    }


    return { fieldErrors: fieldErrors, serverErrors: serverErrors, error: error, rescode: rescode, resDetails: resDetails, errorCode: errorCode };
}

exports.Handle = Handle;
exports.Authorize = Authorize;
exports.AuthorizeOOBO = AuthorizeOOBO;
