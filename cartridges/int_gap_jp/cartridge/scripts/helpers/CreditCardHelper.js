"use strict";

// API Includes
const Site = require("dw/system/Site").getCurrent();
const PaymentInstrument = require("dw/order/PaymentInstrument");
const PaymentMgr = require("dw/order/PaymentMgr");
var PaymentStatusCodes = require("dw/order/PaymentStatusCodes");
var Resource = require("dw/web/Resource");
var URLUtils = require("dw/web/URLUtils");
var Logger = require("dw/system/Logger").getLogger("GapTech");
var StringUtils = require("dw/util/StringUtils");

// Script module includes
var preferences = require("*/cartridge/scripts/helpers/preference");
const JSONHelper = require("*/cartridge/scripts/helpers/json");
const addressHelper = require("*/cartridge/scripts/helpers/addressHelper");
const creditCardServices = require("*/cartridge/scripts/services/CreditCardServices");

/**
 * Checks if a credit card is valid or not
 * @param {Object} req - request object
 * @param {Object} form - form object
 * @returns {boolean} a boolean representing card validation
 */
function verifyCard(req, form) {
    var collections = require("*/cartridge/scripts/util/collections");

    var card = {
        name: form.cardOwner.value,
        cardNumber: form.cardNumber.value,
        cardType: form.cardType.value,
        expirationMonth: form.expirationMonth.value,
        expirationYear: form.expirationYear.value
    };

    var currentCustomer = req.currentCustomer.raw;
    var countryCode = preferences.getValue("countryCode").value;
    var creditCardPaymentMethod = PaymentMgr.getPaymentMethod(PaymentInstrument.METHOD_CREDIT_CARD);
    var paymentCard = PaymentMgr.getPaymentCard(card.cardType);
    var error = false;

    var applicablePaymentCards = creditCardPaymentMethod.getApplicablePaymentCards(
        currentCustomer,
        countryCode,
        null
    );


    var cardNumber = card.cardNumber;
    var creditCardStatus;
    var formCardNumber = form.cardNumber;

    if (paymentCard) {
        if (applicablePaymentCards.contains(paymentCard)) {
            creditCardStatus = paymentCard.verify(
                card.expirationMonth,
                card.expirationYear,
                cardNumber
            );
        } else {
            // Invalid Payment Instrument
            formCardNumber.valid = false;
            formCardNumber.error = Resource.msg("error.payment.not.valid", "checkout", null);
            error = true;
        }
    } else {
        formCardNumber.valid = false;
        formCardNumber.error = Resource.msg("error.message.creditnumber.invalid", "forms", null);
        error = true;
    }

    var isBluefinPaymentEnabled = require("*/cartridge/scripts/helpers/paymentHelper").isBluefinProcessorEnabled();
    if (creditCardStatus && creditCardStatus.error
        && (!isBluefinPaymentEnabled || (creditCardStatus.message != PaymentStatusCodes.CREDITCARD_INVALID_CARD_NUMBER))) {
        collections.forEach(creditCardStatus.items, function (item) {
            switch (item.code) {
                case PaymentStatusCodes.CREDITCARD_INVALID_CARD_NUMBER:
                    formCardNumber.valid = false;
                    formCardNumber.error =
                        Resource.msg("error.message.creditnumber.invalid", "forms", null);
                    error = true;
                    break;

                case PaymentStatusCodes.CREDITCARD_INVALID_EXPIRATION_DATE:
                    var expirationMonth = form.expirationMonth;
                    var expirationYear = form.expirationYear;
                    expirationMonth.valid = false;
                    expirationMonth.error =
                        Resource.msg("error.message.creditexpiration.expired", "forms", null);
                    expirationYear.valid = false;
                    error = true;
                    break;
                default:
                    error = true;
            }
        });
    }

    return error;
}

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
    ccTokenResponse.response = ccTokenResponse.parseJSON();

    if (ccTokenResponse.error) {
        var errorCodeList = [1, 6, 7, 9, 10, 11, 12, 13, 16]; // known error codes
        var resultError = JSONHelper.parse(ccTokenResponse.error.message);

        // checks if no error code available or error code is not in the list of known error codes
        // if so then assume service is down or unavailable
        if (empty(resultError.errorCode) || resultError.errorCode && errorCodeList.indexOf(resultError.errorCode) == -1) {
            ccTokenResponse.serviceUnavailable = true;
        }
    }

    return ccTokenResponse;
}

/**
 * This method saves the credit card by sending the request to the GAP service.
 *
 * @param {String} cardToken - the current shopping basket
 * @param {Object} customer - current customer
 * @param {Object} addressFields - billing address fields
 * @param {Object} creditCardFields - credit card form fields
 * @returns {Object} - save credit card response
 */
function saveCreditCard(cardToken, customer, addressFields, creditCardFields) {

    if (empty(cardToken)) {
        return { valid: false };
    }

    var cardType = creditCardFields.cardType.value;
    var paymentCard = PaymentMgr.getPaymentCard(cardType);
    var countryCode = addressFields.country.value.toUpperCase() || preferences.getValue("countryCode").value;

    // Credit card object to send to save credit card service call
    var creditCardObj = getSaveCreditCardObj(customer, addressFields, creditCardFields, paymentCard, cardToken, countryCode);
    // Response object from save credit card service call
    var saveCreditCardResult = creditCardServices.saveCreditCard(creditCardObj, countryCode);

    if (saveCreditCardResult.error) {
        var serviceUnavailable = false;
        var errorCodeList = [2, 14, 15, 19, 27, 28, 29, 30, 32, 46, 47, 48]; // known error codes
        var resultError = JSONHelper.parse(saveCreditCardResult.error.message);

        // checks if no error code available or error code is not in the list of known error codes
        // if so then assume service is down or unavailable
        if (empty(resultError.errorCode) || resultError.errorCode && errorCodeList.indexOf(resultError.errorCode) == -1) {
            serviceUnavailable = true;
        }

        return {
            valid : false,
            serviceUnavailable: serviceUnavailable,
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
        expirationMonth: StringUtils.formatNumber(creditCardFields.expirationMonth.value, "00"),
        expirationYear: creditCardFields.expirationYear.value || "",
        default: creditCardFields.defaultPayment || false,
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
            guest: !customer.raw.authenticated
        }
    } : {};
}

/**
 * This method get the Credit Cards list of a GAP customer from the GAP service.
 * * @returns {Object} Credit Cards list response with status
 */
function getCreditCardsList() {
    var countryCode = Site.getCustomPreferenceValue("countryCode").value || "JP";
    var creditCardsList = [];

    var creditCardsListResult = creditCardServices.getCreditCardsList(countryCode);

    if (creditCardsListResult.error) {
        var Enums = require("*/cartridge/scripts/helpers/enum");

        // Gets the errorCode to determine the error is API internal error or empty card list error
        var cardListError = JSONHelper.parse(creditCardsListResult.error.message);
        var errorCode = !empty(cardListError) ? cardListError.errorCode : null;

        return {
            valid: false,
            creditCardsList: creditCardsList,
            error: creditCardsListResult.error.message,
            noSavedPayments: errorCode == Enums.CreditCard.ERROR_CODE_CARD_LIST_EMPTY
        };
    }

    // Gets the creditCardsList
    var creditCardsListObj = JSONHelper.parse(creditCardsListResult.response);

    if (creditCardsListObj) {
        creditCardsList = getCreditCardsListObj(creditCardsListObj);

        return {
            valid: true,
            creditCardsList: creditCardsList
        };
    }

    return {
        valid: false,
        creditCardsList: creditCardsList
    };
}

/**
 * Returns only necessary fields for credit cards list
 *
 * @param {Object} creditCardsList - Credit cards list
 * @returns {Array}
 */
function getCreditCardsListObj(creditCardsList) {
    if (empty(creditCardsList)) {
        return [];
    }

    try {
        // Sorts the credit cards list by latest/update date
        var sortedCardList = creditCardsList.sort(function (card1, card2) {
            return new Date(card2.updateDate) - new Date(card1.updateDate);
        });

        creditCardsList = sortedCardList.map(function (card) {
            return {
                creditCardHolder: card.billingAddress.firstName + " " + card.billingAddress.lastName,
                maskedCreditCardNumber: Resource.msgf("credit.card.masked.value", "payment", null, card.lastFourDigits),
                creditCardType: card.type,
                creditCardLastFourDigits: card.lastFourDigits,
                creditCardExpirationMonth: card.expirationMonth,
                creditCardExpirationYear: card.expirationYear,
                UUID: card.id,
                isDefaultPayment: card.default,
                billingAddress: getBillingAddressObj(card),
                cardTypeImage: {
                    src: URLUtils.staticURL("/images/icons/" + card.type.toLowerCase().replace(/\s/g, "") + ".svg"),
                    alt: card.type
                }
            };
        });

        // finds the position of the default payment card
        var defaultPaymentCardIndex = creditCardsList.findIndex(function (card) {
            return card.isDefaultPayment;
        });

        // move the default card to be the first card in the list
        if (defaultPaymentCardIndex > 0) {
            var defaultCard = creditCardsList[defaultPaymentCardIndex];
            creditCardsList.splice(defaultPaymentCardIndex, 1);
            creditCardsList.unshift(defaultCard);
        }

    } catch (error) {
        Logger.error("Error occurred while building request body for cancel authorization service. Error {0}, Stack Trace:{1}", error.message, error.stack);
        creditCardsList = [];
    }

    return creditCardsList;
}

/**
 * Returns the billing address associated with the GAP credit card response by manipulating attributes to match the SFRA format
 * @param {Object} card
 * @returns {Object}
 */
function getBillingAddressObj(card) {
    var billingAddress = null;
    var billingAddressRaw = card.billingAddress;
    if (billingAddressRaw) {
        billingAddress = {
            addressId: billingAddressRaw.addressId,
            firstName: billingAddressRaw.firstName,
            lastName: billingAddressRaw.lastName,
            address1: billingAddressRaw.addressLine1,
            address2: billingAddressRaw.addressLine2,
            city: billingAddressRaw.city,
            stateCode: addressHelper.getPrefectureName(billingAddressRaw.state),
            countryCode: billingAddressRaw.countryCode,
            postalCode: billingAddressRaw.zipCode.includes("-") ? billingAddressRaw.zipCode : billingAddressRaw.zipCode.slice(0, 3) + "-" + billingAddressRaw.zipCode.slice(3),
            phone: billingAddressRaw.dayPhone
        };
    }

    return billingAddress;
}

/**
 * Creates and sends GAP credit card update request
 * @param {sfraRequest} req
 * @param {SfraFormAddress} addressFields
 * @returns {Object}
 */
function updateCreditCard(req, addressFields) {
    var error = "";
    var result = null;

    try {
        var countryCode = addressFields.country.value.toUpperCase() || preferences.getValue("countryCode").value;
        var expirationMonth = req.form.creditCardExpirationMonth || "";
        var expirationYear = req.form.creditCardExpirationYear || "";
        var addressID = req.form.addressId;
        var UUID = req.form.storedPaymentUUID;

        // checks if sufficient payment card info available and bypass the API call if any of the below info is missing
        //  1. Country code
        //  2. Expiration month
        //  3. Expiration year
        //  4. Address ID
        //  5. UUID
        if (countryCode && !empty(expirationMonth) && !empty(expirationYear)
            && !empty(addressID) && !empty(UUID)) {
            // Credit card object to send to save credit card service call
            var creditCardObj = {
                default: req.form.defaultPayment == "true" || false,
                expirationMonth: StringUtils.formatNumber(expirationMonth, "00"),
                expirationYear: expirationYear,
                billingAddress: {
                    firstName: addressFields.firstName ? addressFields.firstName.value : "",
                    lastName: addressFields.lastName ? addressFields.lastName.value : "",
                    addressLine1: addressFields.address1? addressFields.address1.value : "",
                    addressLine2: addressFields.address2 ? addressFields.address2.value : "",
                    city: addressFields.city ? addressFields.city.value : "",
                    zipCode:  addressFields.postalCode ? addressFields.postalCode.value : "",
                    state: addressHelper.getStateCode(addressFields.states.stateCode.value),
                    countryCode: countryCode,
                    dayPhone: addressFields.phone.value || session.forms.billing.contactInfoFields.phone.value,
                    guest: !req.currentCustomer.raw.authenticated
                }
            };

            // Response object from update credit card service call
            var updateResponse = creditCardServices.updateCreditCard(addressID, creditCardObj, UUID);

            if (updateResponse.error) {
                Logger.error(updateResponse.error.message);

                error = updateResponse.error.message;
            }

            result = updateResponse.parseJSON();

        } else {
            error = Resource.msg("error.msg.creditcards.info.insufficient", "payment", null);

            Logger.error(error);
        }
    } catch (err) {
        Logger.error(err.message + " : " + err.stack);

        error = err.messsage;
    }

    return {
        valid : empty(error),
        result: result
    };
}

/**
 * Creates a DELETE request to remove a credit card
 * @param {String} uuid
 * @param {String} addressid
 * @return {Object}
 */
function removeCreditCard(uuid, addressid) {
    var errorMessage = null;
    try {
        // credit card delete request
        var deleteResponse = creditCardServices.removeCreditCard(uuid, addressid);

        if (deleteResponse.error) {
            errorMessage = deleteResponse.error.message;

            Logger.error(deleteResponse.error.message);
        }
    } catch (err) {
        errorMessage = err.message;

        Logger.error(err.message + " : " + err.stack);
    }

    return {
        error: errorMessage
    };
}

/**
 * Search for payment transactions information associated with the order or the transaction ID
 * @param {String} transactionID
 * @param {String} orderID
 * @returns
 */
function searchOrderPaymentTransactions(transactionID, orderID) {
    var contentHelper = require("*/cartridge/scripts/helpers/content");
    var error = false;
    var paymentTransactions = [];

    try {
        var searchResult = creditCardServices.searchOrderPaymentTransactions({
            transactionID: transactionID,
            orderID: orderID
        });

        if (searchResult.error) {
            error = true;
        }

        paymentTransactions = searchResult.parseJSON();
    } catch (err) {
        error = true;

        Logger.error(err.message + " : " + err.stack);
    }

    return {
        error: error,
        errorMessage: error ? contentHelper.getUnavailableServiceErrorMessage() : "",
        paymentTransactions: paymentTransactions
    };
}

module.exports = {
    verifyCard: verifyCard,
    createToken: createToken,
    saveCreditCard: saveCreditCard,
    updateCreditCard: updateCreditCard,
    removeCreditCard: removeCreditCard,
    getCreditCardsList: getCreditCardsList,
    searchOrderPaymentTransactions: searchOrderPaymentTransactions
};
