"use strict";

/**
 * @namespace PaymentInstruments
 */

var server = require("server");
server.extend(module.superModule);

var URLUtils = require("dw/web/URLUtils");
var Resource = require("dw/web/Resource");

var csrfProtection = require("*/cartridge/scripts/middleware/csrf");
var userLoggedIn = require("*/cartridge/scripts/middleware/userLoggedIn");
var consentTracking = require("*/cartridge/scripts/middleware/consentTracking");
const JSONHelper = require("*/cartridge/scripts/helpers/json");

/**
 * PaymentInstruments-List : Extended endpoint PaymentInstruments-List to fetch and list GAP User Credit cards
 * @name Base/PaymentInstruments-List
 * @function
 * @memberof PaymentInstruments
 * @param {middleware} - userLoggedIn.validateLoggedIn
 * @param {middleware} - consentTracking.consent
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.replace("List", userLoggedIn.validateLoggedIn, consentTracking.consent, function (req, res, next) {
    var gapCreditCardsList = require("*/cartridge/scripts/helpers/CreditCardHelper").getCreditCardsList();
    var creditCardsList = gapCreditCardsList.creditCardsList;

    res.render("account/payment/payment", {
        error: !gapCreditCardsList.valid,
        errorMessage : !gapCreditCardsList.valid ? JSONHelper.parse(gapCreditCardsList.error).userMessage : "",
        paymentInstruments: creditCardsList,
        noSavedPayments: gapCreditCardsList.noSavedPayments,
        actionUrl: URLUtils.url("PaymentInstruments-DeletePayment").toString(),
        addPaymentUrl: URLUtils.url("PaymentInstruments-AddPayment").toString(),
        breadcrumbs: [
            {
                htmlValue: Resource.msg("global.home", "common", null),
                url: URLUtils.home().toString()
            },
            {
                htmlValue: Resource.msg("page.title.myaccount", "account", null),
                url: URLUtils.url("Account-Show").toString()
            }
        ]
    });
    next();
});

/**
 * PaymentInstruments-AddPayment : The endpoint PaymentInstruments-AddPayment endpoint renders the page that allows a shopper to save a payment instrument to their account
 * @name Base/PaymentInstruments-AddPayment
 * @function
 * @memberof PaymentInstruments
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.append("AddPayment", function (req, res, next) {
    var profileAddressHelper = require("*/cartridge/scripts/helpers/profileAddressHelper");

    var viewData = res.getViewData();
    var addressList = [];

    if (req.currentCustomer.raw.authenticated) {
        var addressListResult = profileAddressHelper.getAddressList();

        if (addressListResult.valid) {
            addressList = addressListResult.addressList;
        }
    }

    viewData.addressList = addressList;
    viewData.addressForm = server.forms.getForm("address");

    res.setViewData(viewData);

    next();
});


/**
 * PaymentInstruments-SavePayment : The PaymentInstruments-SavePayment endpoint is the endpoit responsible for saving a shopper's payment to their account
 * @name Base/PaymentInstruments-SavePayment
 * @function
 * @memberof PaymentInstruments
 * @param {middleware} - csrfProtection.validateAjaxRequest
 * @param {querystringparameter} - UUID - the universally unique identifier of the payment instrument
 * @param {httpparameter} - dwfrm_creditCard_cardType - Input field credit card type (example visa)
 * @param {httpparameter} - paymentOption-Credit - Radio button, They payment instrument type (credit card is the only one subborted OOB with SFRA)
 * @param {httpparameter} - dwfrm_creditCard_cardOwner -  Input field, the name on the credit card
 * @param {httpparameter} - dwfrm_creditCard_cardNumber -  Input field, the credit card number
 * @param {httpparameter} - dwfrm_creditCard_expirationMonth -  Input field, the credit card's expiration month
 * @param {httpparameter} - dwfrm_creditCard_expirationYear -  Input field, the credit card's expiration year
 * @param {httpparameter} - makeDefaultPayment - Checkbox for whether or not a shopper wants to enbale the payment instrument as the default (This feature does not exist in SFRA OOB)
 * @param {httpparameter} - csrf_token - hidden input field CSRF token
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.replace("SavePayment", csrfProtection.validateAjaxRequest, function (req, res, next) {
    var formErrors = require("*/cartridge/scripts/formErrors");
    var creditCardHelpers = require("*/cartridge/scripts/helpers/CreditCardHelper");

    var paymentForm = server.forms.getForm("creditCard");

    //default card flag
    paymentForm.defaultPayment = req.form.makeDefaultPayment == "on";

    if (paymentForm.valid && !creditCardHelpers.verifyCard(req, paymentForm)) {
        res.setViewData({
            paymentForm: paymentForm
        });

        this.on("route:BeforeComplete", function (_req, _res) { // eslint-disable-line no-shadow
            var addressForm = server.forms.getForm("address");

            var viewData = _res.getViewData();
            var paymentInfoForm = viewData.paymentForm;
            var tokenResponse = creditCardHelpers.createToken(paymentInfoForm);
            var error = tokenResponse.error;

            if (!error) {
                var token = tokenResponse && tokenResponse.response.length > 0 ? tokenResponse.response[0].vaultId : "";

                var saveResponse = creditCardHelpers.saveCreditCard(token, _req.currentCustomer, addressForm, paymentInfoForm);
                error = !saveResponse.valid;
            }


            res.json({
                success: !error,
                redirectUrl: URLUtils.url("PaymentInstruments-List").toString()
            });
        });
    } else {
        res.json({
            success: false,
            fields: formErrors.getFormErrors(paymentForm)
        });
    }

    return next();
});

module.exports = server.exports();
