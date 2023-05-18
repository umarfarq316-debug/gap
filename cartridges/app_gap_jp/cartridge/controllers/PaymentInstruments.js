"use strict";

/**
 * @namespace PaymentInstruments
 */

var server = require("server");
server.extend(module.superModule);

var URLUtils = require("dw/web/URLUtils");
var Resource = require("dw/web/Resource");
var Logger = require("dw/system/Logger").getLogger("CustomerProfile", "Payment");

var csrfProtection = require("*/cartridge/scripts/middleware/csrf");
var userLoggedIn = require("*/cartridge/scripts/middleware/userLoggedIn");
var consentTracking = require("*/cartridge/scripts/middleware/consentTracking");
const JSONHelper = require("*/cartridge/scripts/helpers/json");
var Site = require("dw/system/Site");
var preferences = require("*/cartridge/scripts/helpers/preference");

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
    var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
    seoHelper.getSeoPageTitle(req.pageMetaData, "paymentInstruments.list");

    var gapCreditCardsList = require("*/cartridge/scripts/helpers/CreditCardHelper").getCreditCardsList();
    var creditCardsList = gapCreditCardsList.creditCardsList;

    var metrixUrlPref = Site.current.getCustomPreferenceValue("onlineMertixPrefix");
    var orgJson = preferences.getBrandValueFromJson("fullStoryScriptSettings");
    var sessionID = session.sessionID;

    res.render("account/payment/payment", {
        error: !gapCreditCardsList.valid,
        errorMessage : !gapCreditCardsList.valid ? JSONHelper.parse(gapCreditCardsList.error).userMessage : "",
        paymentInstruments: creditCardsList,
        noSavedPayments: gapCreditCardsList.noSavedPayments,
        deleteUrl: URLUtils.url("PaymentInstruments-DeletePayment").toString(),
        addPaymentUrl: URLUtils.url("PaymentInstruments-AddPayment").toString(),
        editUrl: URLUtils.url("PaymentInstruments-EditPayment").toString(),
        breadcrumbs: [
            {
                htmlValue: Resource.msg("dashboard.header.title", "account", null),
                url: URLUtils.url("Account-Show").toString()
            },
            {
                htmlValue: Resource.msg("label.payment", "account", null),
                url: URLUtils.url("PaymentInstruments-List").toString()
            }
        ],
        orgID : orgJson.org_id,
        sessionID : sessionID,
        metrixUrlPref : metrixUrlPref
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
    var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
    seoHelper.getSeoPageTitle(req.pageMetaData, "paymentInstruments.addPayment");

    var metrixUrlPref = Site.current.getCustomPreferenceValue("onlineMertixPrefix");
    var orgJson = preferences.getBrandValueFromJson("fullStoryScriptSettings");
    var sessionID = session.sessionID;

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
    viewData.breadcrumbs = [
        {
            htmlValue: Resource.msg("dashboard.header.title", "account", null),
            url: URLUtils.url("Account-Show").toString()
        },
        {
            htmlValue: Resource.msg("label.payment", "account", null),
            url: URLUtils.url("PaymentInstruments-List").toString()
        }
    ];
    viewData.orgID = orgJson.org_id;
    viewData.sessionID = sessionID;
    viewData.metrixUrlPref = metrixUrlPref;
    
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
            paymentForm: paymentForm,
            addressID: req.form.addressId,
            bfid: req.form.bfid
        });

        this.on("route:BeforeComplete", function (_req, _res) { // eslint-disable-line no-shadow
            var Enums = require("*/cartridge/scripts/helpers/enum");
            var addressForm = server.forms.getForm("address");
            var viewData = _res.getViewData();

            if (empty(viewData.addressID)) {
                var addressHelper = require("*/cartridge/scripts/helpers/addressHelper");
                var AddressValidatorConfig = require("*/cartridge/scripts/AddressValidatorConfig");
                var formType = _req.querystring.formType || AddressValidatorConfig.ADDRESS_FORM_TYPE.CUSTOMER;

                var avsResponse = addressHelper.validate(formType);

                if (!avsResponse.valid || (!empty(avsResponse.validForm) && !avsResponse.validForm)) {
                    res.json({
                        success: false,
                        invalidFields: avsResponse.invalidFields,
                        invalidAddressMessage: (avsResponse.addressVerifiedStatus && avsResponse.addressVerifiedStatus ===  Enums.AVS_STATUS.NotVerified)
                            ? "<div class=\"alert alert-danger alert-dismissible " +
                            "fade show\" role=\"alert\">" +
                            "</button>" + Resource.msg("address.service.invalid.address.error", "address", null) + "</div>"
                            : ""
                    });

                    return;
                }
            }

            var token, tokenResponse;
            var paymentInfoForm = viewData.paymentForm;

            // validates the payment processor, checks if it is bluefin and call the new vault endpoint to get the vault id
            // if it is not bluefin, it will call the old create token endpoint to get the vault id
            if (require("*/cartridge/scripts/helpers/paymentHelper").isBluefinProcessorEnabled()) {
                var bluefinServices = require("*/cartridge/scripts/services/BluefinServices");
                tokenResponse = bluefinServices.getCreditCardVaultID(paymentInfoForm.cardNumber.value, viewData.bfid);

                var tokenObj =  tokenResponse.parseJSON();
                token = tokenObj.length && !empty(tokenObj[0].responseData) ? tokenObj[0].responseData : "";
            } else {
                tokenResponse = creditCardHelpers.createToken(paymentInfoForm);
                token = tokenResponse && tokenResponse.response.length > 0 ? tokenResponse.response[0].vaultId : "";
            }

            var error = tokenResponse.error;
            var serviceUnavailable = tokenResponse.serviceUnavailable;

            if (!error && token) {
                var saveResponse = creditCardHelpers.saveCreditCard(token, _req.currentCustomer, addressForm, paymentInfoForm);
                error = !saveResponse.valid;
                serviceUnavailable = saveResponse.serviceUnavailable;
            }

            // clear form data after successful card registration
            if (!error) {
                paymentForm.clear();
                addressForm.clear();
            }

            var contentHelper = require("*/cartridge/scripts/helpers/content");

            res.json({
                success: !error,
                serviceErrorMessage: serviceUnavailable ? contentHelper.getUnavailableServiceErrorMessage() : "",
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

/**
 * PaymentInstruments-DeletePayment : The PaymentInstruments-DeletePayment is the endpoint responsible for deleting a shopper's saved payment instrument from their account
 * @name Base/PaymentInstruments-DeletePayment
 * @function
 * @memberof PaymentInstruments
 * @param {middleware} - userLoggedIn.validateLoggedInAjax
 * @param {querystringparameter} - UUID - the universally unique identifier of the payment instrument to be removed from the shopper's account
 * @param {querystringparameter} - addressID - the universally unique identifier of the billing address associated with payment card
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - get
 */
server.replace("DeletePayment", userLoggedIn.validateLoggedInAjax, function (req, res, next) {
    var data = res.getViewData();
    var UUID = req.querystring.UUID;
    var addressID = req.querystring.addressID;

    if (data && data.loggedin && !empty(UUID) && !empty(addressID)) {
        var result = require("*/cartridge/scripts/helpers/CreditCardHelper").removeCreditCard(UUID, addressID);

        // if payment method removed succesfully, then refresh the page with updated payment methods, else display error.
        if (!result.error) {
            res.redirect(URLUtils.url("PaymentInstruments-List").toString());

            return next();
        }
    }

    res.json({
        error: true,
        message: Resource.msg("error.creditcard.remove", "payment", null)
    });

    return next();
});

/**
 * PaymentInstruments-EditPayment : The PaymentInstruments-EditPayment is the endpoint responsible for Updating shopper's saved payment instrument from their account
 * @name Base/PaymentInstruments-EditPayment
 * @function
 * @memberof PaymentInstruments
 * @param {middleware} - userLoggedIn.validateLoggedInAjax
 * @param {querystringparameter} - UUID - the universally unique identifier of the payment instrument to be updated from the shopper's account
 * @param {querystringparameter} - addressID - the universally unique identifier of the billing address associated with payment card
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - get
 */
server.post("EditPayment", userLoggedIn.validateLoggedInAjax, function (req, res, next) {
    var addressFields = {};
    var data = res.getViewData();

    // prepare the billing address object from the request.
    try {
        if (req.form && !empty(req.form.billingAddress)) {
            var billingAddressObj = require("*/cartridge/scripts/helpers/json").parse(req.form.billingAddress);

            Object.keys(billingAddressObj).map(function (key) {
                var formValue = {
                    value: billingAddressObj[key]
                };

                if (key == "stateCode") {
                    return addressFields["states"] = { stateCode: formValue };
                } else if (key == "countryCode") {
                    return addressFields["country"] = formValue;
                }

                return addressFields[key] = formValue;
            });
        }
    } catch (error) {
        Logger.error(error.message + " : " + error.stack);
    }

    // checks the user is logged in and billing address address info ias available
    // if both conditions satisfied, then update the payment instrument.
    if ((data && data.loggedin) && !empty(addressFields)) {
        var result = require("*/cartridge/scripts/helpers/CreditCardHelper").updateCreditCard(req, addressFields);

        // if payment method updated successfully, then refresh the page with updated payment methods, else display error.
        if (result) {
            res.redirect(URLUtils.url("PaymentInstruments-List").toString());

            return next();
        }
    }

    res.json({
        error: true,
        message: Resource.msg("error.creditcard.update", "payment", null)
    });

    return next();
});

module.exports = server.exports();
