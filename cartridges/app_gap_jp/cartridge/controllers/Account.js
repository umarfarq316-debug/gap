"use strict";

/**
 * @namespace Account
 */

var server = require("server");
server.extend(module.superModule);
var csrfProtection = require("*/cartridge/scripts/middleware/csrf");
var userLoggedIn = require("*/cartridge/scripts/middleware/userLoggedIn");
var consentTracking = require("*/cartridge/scripts/middleware/consentTracking");

/**
 * Account-Header : The Account-Header endpoint is used as a remote include to include the login/account menu in the header
 * @name Base/Account-Header
 * @function
 * @memberof Account
 * @param {middleware} - server.middleware.include
 * @param {querystringparameter} - mobile - a flag determining whether or not the shopper is on a mobile sized screen this determines what isml template to render
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.prepend("Header", function (req, res, next) {
    if (req.querystring.mobile) {
        var viewData = res.getViewData();
        var brandHelper = require("*/cartridge/scripts/helpers/brand");
        viewData.mobileMenuContentID = req.currentCustomer.profile ? brandHelper.getContentId("hamburger-menu-registered") : brandHelper.getContentId("hamburger-menu-unregistered");
        res.setViewData(viewData);
    }
    next();
});


/**
 * Account-Show : The Account-Show endpoint will render the shopper's account page. Once a shopper logs in they will see is a dashboard that displays profile, address, payment and order information.
 * @name Account-Show
 * @function
 * @memberof Account
 * @param {middleware} - server.middleware.https
 * @param {middleware} - userLoggedIn.validateLoggedIn
 * @param {middleware} - consentTracking.consent
 * @param {querystringparameter} - registration - A flag determining whether or not this is a newly registered account
 * @param {category} - senstive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.replace("Show", server.middleware.https, userLoggedIn.validateLoggedIn, consentTracking.consent, function (req, res, next) {
    var URLUtils = require("dw/web/URLUtils");
    var accountHelpers = require("*/cartridge/scripts/account/accountHelpers");
    var brandHelper = require("*/cartridge/scripts/helpers/brand");
    var preferenceHelper = require("*/cartridge/scripts/helpers/preference");

    var accountModel = accountHelpers.getAccountModel(req);
    var marketingBannerContentName = brandHelper.getContentId("membership-marketing-banner");

    var customerServiceAssetName = preferenceHelper.getValue("customerServiceAssetName");
    var customerServiceUrl = customerServiceAssetName ? URLUtils.url("Page-Show", "cid", customerServiceAssetName).toString() : "";

    res.render("account/accountDashboard", {
        account: accountModel,
        accountlanding: true,
        payment: accountModel.payment,
        viewSavedPaymentsUrl: URLUtils.url("PaymentInstruments-List").toString(),
        addPaymentUrl: URLUtils.url("PaymentInstruments-AddPayment").toString(),
        customerServiceUrl: customerServiceUrl,
        marketingBannerContentName: marketingBannerContentName
    });

    next();
});

/**
 * Account-SubmitRegistration : The Account-SubmitRegistration endpoint is the endpoint that gets hit when a shopper submits their registration for a new account
 * @name Base/Account-SubmitRegistration
 * @function
 * @memberof Account
 * @param {middleware} - server.middleware.https
 * @param {middleware} - csrfProtection.validateAjaxRequest
 * @param {querystringparameter} - rurl - redirect url. The value of this is a number. This number then gets mapped to an endpoint set up in oAuthRenentryRedirectEndpoints.js
 * @param {httpparameter} - dwfrm_profile_customer_firstname - Input field for the shoppers's first name
 * @param {httpparameter} - dwfrm_profile_customer_lastname - Input field for the shopper's last name
 * @param {httpparameter} - dwfrm_profile_customer_phone - Input field for the shopper's phone number
 * @param {httpparameter} - dwfrm_profile_customer_email - Input field for the shopper's email address
 * @param {httpparameter} - dwfrm_profile_customer_emailconfirm - Input field for the shopper's email address
 * @param {httpparameter} - dwfrm_profile_login_password - Input field for the shopper's password
 * @param {httpparameter} - dwfrm_profile_login_passwordconfirm: - Input field for the shopper's password to confirm
 * @param {httpparameter} - dwfrm_profile_customer_addtoemaillist - Checkbox for whether or not a shopper wants to be added to the mailing list
 * @param {httpparameter} - csrf_token - hidden input field CSRF token
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.replace(
    "SubmitRegistration",
    server.middleware.https,
    csrfProtection.validateAjaxRequest,
    function (req, res, next) {
        var CustomerMgr = require("dw/customer/CustomerMgr");
        var Resource = require("dw/web/Resource");
        var URLUtils = require("dw/web/URLUtils");

        var formErrors = require("*/cartridge/scripts/formErrors");

        var registrationForm = server.forms.getForm("profile");

        // form validation
        if (registrationForm.login.password.value
            !== registrationForm.login.passwordconfirm.value
        ) {
            registrationForm.login.password.valid = false;
            registrationForm.login.passwordconfirm.valid = false;
            registrationForm.login.passwordconfirm.error =
                Resource.msg("error.message.mismatch.password", "forms", null);
            registrationForm.valid = false;
        }

        if (!CustomerMgr.isAcceptablePassword(registrationForm.login.password.value)) {
            registrationForm.login.password.valid = false;
            registrationForm.login.passwordconfirm.valid = false;
            registrationForm.login.passwordconfirm.error =
                Resource.msg("error.message.password.constraints.not.matched", "forms", null);
            registrationForm.valid = false;
        }

        // setting variables for the BeforeComplete function
        var registrationFormObj = {
            firstName: registrationForm.customer.firstname.value,
            lastName: registrationForm.customer.lastname.value,
            email: registrationForm.customer.email.value,
            password: registrationForm.login.password.value,
            passwordConfirm: registrationForm.login.passwordconfirm.value,
            validForm: registrationForm.valid,
            form: registrationForm
        };

        //Create account in external system
        var AuthHelper = require("*/cartridge/scripts/login/auth");
        var apiResponse = AuthHelper.createCustomerAccount(registrationFormObj);

        if (apiResponse.error) {
            var error = JSON.parse(apiResponse.error.message);

            if (error.errorCode) {
                var errorField = AuthHelper.getErrorFieldByCode(error.errorCode);
                registrationForm.customer[errorField].valid = false;
                registrationForm.customer[errorField].error = error.userMessage;
                registrationForm.valid = false;
            }
        }

        if (registrationForm.valid) {
            res.json({
                success: true,
                apiResponse: apiResponse,
                redirectUrl: URLUtils.url("Login-Show", "action", "success").toString()
            });
        } else {
            res.json({
                fields: formErrors.getFormErrors(registrationForm)
            });
        }

        return next();
    }
);

module.exports = server.exports();
