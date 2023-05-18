"use strict";

/**
 * @namespace Account
 */

var server = require("server");
server.extend(module.superModule);

var Resource = require("dw/web/Resource");
var URLUtils = require("dw/web/URLUtils");

var csrfProtection = require("*/cartridge/scripts/middleware/csrf");
var userLoggedIn = require("*/cartridge/scripts/middleware/userLoggedIn");
var consentTracking = require("*/cartridge/scripts/middleware/consentTracking");
var Site = require("dw/system/Site");
var preferences = require("*/cartridge/scripts/helpers/preference");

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
    var viewData = res.getViewData();

    if (req.querystring.mobile) {
        var brandHelper = require("*/cartridge/scripts/helpers/brand");
        viewData.mobileMenuContentID = req.currentCustomer.profile ? brandHelper.getContentId("hamburger-menu-registered") : brandHelper.getContentId("hamburger-menu-unregistered");
    }

    if (req.currentCustomer && req.currentCustomer.raw.authenticated) {
        viewData.wishlistItems = require("*/cartridge/scripts/helpers/productHelpers").getWishlistProducts(req);
    }

    res.setViewData(viewData);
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
    var accountHelpers = require("*/cartridge/scripts/account/accountHelpers");
    var brandHelper = require("*/cartridge/scripts/helpers/brand");
    var contentHelper = require("*/cartridge/scripts/helpers/content");
    var productListHelper = require("*/cartridge/scripts/productList/productListHelpers");
    var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
    seoHelper.getSeoPageTitle(req.pageMetaData, "account.show");

    var accountModel = accountHelpers.getAccountModel(req);
    var marketingBannerContentID = brandHelper.getContentId("membership-marketing-banner");

    var list = productListHelper.getCurrentOrNewList(req.currentCustomer.raw, { type: 10 });
    var wishlistCount = list.items ? list.items.length : null;

    var metrixUrlPref = Site.current.getCustomPreferenceValue("onlineMertixPrefix");
    var orgJson = preferences.getBrandValueFromJson("fullStoryScriptSettings");
    var sessionID = session.sessionID;

    if (session.custom.addToWhishList == true) {
        var redirCgid = session.custom.cgid;
        delete session.custom.redirCgid;
        res.redirect(URLUtils.url("Search-Show", "cgid", redirCgid));
        delete session.custom.addToWhishList;
    } else { 
        res.render("account/accountDashboard", {
            account: accountModel,
            accountlanding: true,
            payment: accountModel.payment,
            viewSavedPaymentsUrl: URLUtils.url("PaymentInstruments-List").toString(),
            addPaymentUrl: URLUtils.url("PaymentInstruments-AddPayment").toString(),
            getDefaultAddressUrl: URLUtils.url("Address-GetDefaultAddress").toString(),
            serviceErrorMessage: contentHelper.getUnavailableServiceErrorMessage(),
            marketingBannerContentID: marketingBannerContentID,
            wishlistCount: wishlistCount,
            metrixUrlPref : metrixUrlPref,
            orgID : orgJson.org_id,
            sessionID : sessionID
        });
    }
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
        var Logger = require("dw/system/Logger");
        var CustomerMgr = require("dw/customer/CustomerMgr");

        var formErrors = require("*/cartridge/scripts/formErrors");
        var registrationForm = server.forms.getForm("profile");

        try {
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

            // checks the account registration form is valid and password matches the password constraints
            // and creates the customer account in GAP external system
            if (registrationFormObj.validForm) {
                var AuthHelper = require("*/cartridge/scripts/login/auth");
                var apiResponse = AuthHelper.createCustomerAccount(registrationFormObj);

                if (apiResponse.error) {
                    var JSONHelper = require("*/cartridge/scripts/helpers/json");
                    var error = JSONHelper.parse(apiResponse.error.message);
                    var statusCode = !empty(apiResponse.svc) && apiResponse.svc.client && apiResponse.svc.client.statusCode ? apiResponse.svc.client.statusCode : "";

                    // if the error is a 400 error, then we will set the error message to the field that is causing the issue
                    // otherwise, set the generic error message
                    if (statusCode == 400 || statusCode == 409) {
                        var errorField = error.errorCode ? AuthHelper.getErrorFieldByCode(error.errorCode) : "";
                        var errorMessage = Resource.msg("error.service.registration." + errorField, "account", error.userMessage);

                        if (error.errorCode && registrationForm.customer[errorField]) {
                            registrationForm.customer[errorField].valid = false;
                            registrationForm.customer[errorField].error = errorMessage;
                        } else if (error.errorCode && registrationForm.login[errorField]) {
                            registrationForm.login[errorField].valid = false;
                            registrationForm.login[errorField].error = errorMessage;
                        }
                    }

                    registrationForm.valid = false;
                }
            }

            if (registrationForm.valid) {
                var target = req.querystring.rurl || 1;
                res.json({
                    success: true,
                    apiResponse: apiResponse,
                    redirectUrl: URLUtils.url("Login-Show", "action", "success", "rurl", target).toString()
                });

                return next();
            }
        } catch (e) {
            Logger.error(e.toString());
        }

        var contentHelper = require("*/cartridge/scripts/helpers/content");
        res.json({
            fields: formErrors.getFormErrors(registrationForm),
            serviceErrorMessage: contentHelper.getUnavailableServiceErrorMessage()
        });

        return next();
    }
);
/**
 * Account-Show : The Account-Show endpoint will render the shopper's account page. Once a shopper logs in they will see is a dashboard that displays profile, address, payment and order information.
 * @name Base/Account-Show
 * @function
 * @memberof Account
 * @param {category} - senstive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.append("Show", function (req, res, next) {
    var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
    var viewData = res.getViewData();

    viewData.returnLink = preferenceHelper.getValue("returnPortalUrl") || " ";
    res.setViewData(viewData);

    next();
});


/**
 * Account-EditProfile : The Account-EditProfile endpoint renders the page that allows a shopper to edit their profile.
 * @name Account-EditProfile
 * @function
 * @memberof Account
 * @param {middleware} - server.middleware.https
 * @param {middleware} - csrfProtection.generateToken
 * @param {middleware} - userLoggedIn.validateLoggedIn
 * @param {middleware} - consentTracking.consent
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.replace(
    "EditProfile",
    server.middleware.https,
    csrfProtection.generateToken,
    userLoggedIn.validateLoggedIn,
    consentTracking.consent,
    function (req, res, next) {
        var accountHelpers = require("*/cartridge/scripts/account/accountHelpers");
        var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
        var brandHelper = require("*/cartridge/scripts/helpers/brand");
        var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
        seoHelper.getSeoPageTitle(req.pageMetaData, "account.editProfile");

        var accountModel = accountHelpers.getAccountModel(req);
        var profileForm = server.forms.getForm("profile");

        profileForm.clear();
        profileForm.customer.firstname.value = accountModel.profile.firstName;
        profileForm.customer.lastname.value = accountModel.profile.lastName;
        profileForm.customer.email.value = accountModel.profile.emailAddress;
        profileForm.customer.postalCode.value = accountModel.profile.zipCode;

        // Get membership link
        var membershipLink = preferenceHelper.getValueFromBrandSpecificJson("membershipLink");
        var membershipURL = membershipLink ? membershipLink.url : "";
        var membershipURLText = (membershipLink && membershipLink.text)
            ? membershipLink.text
            : brandHelper.getResourceMsg("edit.profile.membership", "account");

        var metrixUrlPref = Site.current.getCustomPreferenceValue("onlineMertixPrefix");
        var orgJson = preferences.getBrandValueFromJson("fullStoryScriptSettings");
        var sessionID = session.sessionID;    

        res.render("account/profile", {
            profileForm: profileForm,
            breadcrumbs: [
                {
                    htmlValue: Resource.msg("dashboard.header.title", "account", null),
                    url: URLUtils.url("Account-Show").toString()
                },
                {
                    htmlValue: Resource.msg("label.profile.edit", "account", null),
                    url: URLUtils.url("Account-EditProfile").toString()
                }
            ],
            membershipLink: {
                url: membershipURL,
                text: membershipURLText
            },
            orgID : orgJson.org_id,
            sessionID : sessionID,
            metrixUrlPref : metrixUrlPref,
        });

        next();
    }
);

/**
 * Account-SaveProfile : The Account-SaveProfile endpoint is the endpoint that gets hit when a shopper has edited their profile
 * @name Account-SaveProfile
 * @function
 * @memberof Account
 * @param {middleware} - server.middleware.https
 * @param {middleware} - csrfProtection.validateAjaxRequest
 * @param {httpparameter} - dwfrm_profile_customer_firstname - Input field for the shoppers's first name
 * @param {httpparameter} - dwfrm_profile_customer_lastname - Input field for the shopper's last name
 * @param {httpparameter} - dwfrm_profile_customer_email - Input field for the shopper's email address
 * @param {httpparameter} - dwfrm_profile_customer_zipcode  - Input field for the shopper's zip code
 * @param {httpparameter} - csrf_token - hidden input field CSRF token
 * @param {category} - sensititve
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.replace(
    "SaveProfile",
    server.middleware.https,
    csrfProtection.validateAjaxRequest,
    function (req, res, next) {
        var Transaction = require("dw/system/Transaction");
        var CustomerMgr = require("dw/customer/CustomerMgr");
        var profileHelper = require("*/cartridge/scripts/helpers/profileHelper");
        var contentHelper = require("*/cartridge/scripts/helpers/content");
        var formErrors = require("*/cartridge/scripts/formErrors");
        var profileForm = server.forms.getForm("profile");

        var result = {
            firstName: profileForm.customer.firstname.value,
            lastName: profileForm.customer.lastname.value,
            emailAddress: profileForm.customer.email.value,
            zipCode: profileForm.customer.postalCode.value,
            profileForm: profileForm
        };

        if (!profileForm.valid) {
            res.json({
                success: false,
                fields: formErrors.getFormErrors(profileForm)
            });

            return next();
        }

        res.setViewData(result);
        this.on("route:BeforeComplete", function () { // eslint-disable-line no-shadow
            var formInfo = res.getViewData();

            // Update user profile in GapTech
            var profileResult = profileHelper.updateUserProfile(formInfo);

            if (empty(profileResult) || !profileResult.valid) {
                res.json({
                    success: false,
                    invalidFields: !empty(profileResult) ? profileResult.invalidFields : [],
                    errorMessage: Resource.msg("edit.profile.service.error", "account", null),
                    serviceErrorMessage: contentHelper.getUnavailableServiceErrorMessage()
                });
            } else {
                var customer = CustomerMgr.getCustomerByCustomerNumber(
                    req.currentCustomer.profile.customerNo
                );

                var profile = customer.getProfile();

                if (formInfo.emailAddress !== profile.email) {
                    // Update user email address in GapTech
                    profileResult = profileHelper.updateEmailAddress(formInfo.emailAddress);
                }

                if (empty(profileResult) || !profileResult.valid) {
                    res.json({
                        success: false,
                        invalidFields: !empty(profileResult) ? profileResult.invalidFields : [],
                        errorMessage: Resource.msg("edit.profile.service.error", "account", null),
                        serviceErrorMessage: contentHelper.getUnavailableServiceErrorMessage()
                    });
                } else {
                    Transaction.wrap(function () {
                        profile.firstName = profileResult.profileInfo.firstName || profile.firstName;
                        profile.lastName = profileResult.profileInfo.lastName || profile.lastName;
                        profile.email = profileResult.profileInfo.emailAddress || profile.email;
                    });

                    res.json({
                        success: true,
                        redirectUrl: URLUtils.url("Account-Show").toString()
                    });
                }
            }

            delete formInfo.profileForm;
            delete formInfo.emailAddress;
        });

        return next();
    }
);

/**
 * Account-SavePassword : The Account-SavePassword endpoint is the endpoit that handles changing the shopper's password
 * @name Base/Account-SavePassword
 * @function
 * @memberof Account
 * @param {middleware} - server.middleware.https
 * @param {middleware} - csrfProtection.validateAjaxRequest
 * @param {httpparameter} - dwfrm_profile_login_currentpassword - Input field for the shopper's current password
 * @param {httpparameter} - dwfrm_profile_login_newpasswords_newpassword - Input field for the shopper's new password
 * @param {httpparameter} - dwfrm_profile_login_newpasswords_newpasswordconfirm - Input field for the shopper to confirm their new password
 * @param {httpparameter} - csrf_token - hidden input field CSRF token
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.replace(
    "SavePassword",
    server.middleware.https,
    csrfProtection.validateAjaxRequest,
    function (req, res, next) {

        var formErrors = require("*/cartridge/scripts/formErrors");

        var profileForm = server.forms.getForm("profile");
        var newPasswords = profileForm.login.newpasswords;

        // form validation
        if (newPasswords.newpassword.value !== newPasswords.newpasswordconfirm.value) {
            profileForm.valid = false;
            newPasswords.newpassword.valid = false;
            newPasswords.newpasswordconfirm.valid = false;
            newPasswords.newpasswordconfirm.error =
                Resource.msg("error.message.mismatch.newpassword", "forms", null);
        }

        var result = {
            currentPassword: profileForm.login.currentpassword.value,
            newPassword: newPasswords.newpassword.value,
            newPasswordConfirm: newPasswords.newpasswordconfirm.value,
            profileForm: profileForm
        };

        if (profileForm.valid) {
            res.setViewData(result);
            this.on("route:BeforeComplete", function () {

                var profileServices = require("*/cartridge/scripts/services/ProfileServices");
                var formInfo = res.getViewData();
                var status = profileServices.updateUserPassword(result);

                if (status.error || status.responseCode != 200) {
                    formInfo.profileForm.login.currentpassword.valid = false;
                    formInfo.profileForm.login.currentpassword.error = Resource.msg("error.message.currentpasswordnomatch", "forms", null);

                    delete formInfo.currentPassword;
                    delete formInfo.newPassword;
                    delete formInfo.newPasswordConfirm;
                    delete formInfo.profileForm;

                    res.json({
                        success: false,
                        fields: formErrors.getFormErrors(profileForm)
                    });
                } else {
                    delete formInfo.currentPassword;
                    delete formInfo.newPassword;
                    delete formInfo.newPasswordConfirm;
                    delete formInfo.profileForm;

                    res.json({
                        success: true,
                        redirectUrl: URLUtils.url("Account-ShowPasswordSuccess").toString()
                    });
                }
            });
        } else {
            res.json({
                success: false,
                fields: formErrors.getFormErrors(profileForm)
            });
        }
        return next();
    }
);

/**
 * Account-ShowPasswordSuccess : The Account-ShowPasswordSuccess GET endpoint displays success message on password reset
 * @name Base/Account-ShowPasswordSuccess
 * @function
 * @memberof Account
 * @param {middleware} - server.middleware.https
 * @param {middleware} - consentTracking.consent
 * @param {querystringparameter} - Token - SFRA utilizes this token to retrieve the shopper
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.get("ShowPasswordSuccess", server.middleware.https, consentTracking.consent, function (req, res, next) {
    res.render("account/passwordSuccessPage");

    next();
});

/**
 * Account-PasswordResetEmail : The Account-PasswordResetEmail endpoint is the endpoint that gets hit once the shopper has clicked forgot password and has submitted their email address to request to reset their password
 * @name Base/Account-PasswordResetEmail
 * @function
 * @memberof Account
 * @param {middleware} - server.middleware.https
 * @param {querystringparameter} - mobile - a flag determining whether or not the shopper is on a mobile sized screen
 * @param {httpparameter} - loginEmail - Input field, the shopper's email address
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.post("PasswordResetEmail", server.middleware.https, function (req, res, next) {
    var profileServices = require("*/cartridge/scripts/services/ProfileServices");
    var emailHelpers = require("*/cartridge/scripts/helpers/emailHelpers");

    var email = req.form.loginEmail;
    var errorMsg;
    var mobile = req.querystring.mobile;
    var receivedMsgHeading = Resource.msg("label.forgot.password.received", "account", null);
    var receivedMsgBody = Resource.msgf("msg.forgot.password.received", "account", null, email);
    var buttonText = Resource.msg("button.forgot.password.received", "account", null);
    var returnUrl = URLUtils.url("Login-Show").toString();

    if (email && emailHelpers.validateEmail(email)) {

        var triggeredEmailResponse = profileServices.sendPasswordResetEmail(email);
        if (!triggeredEmailResponse.error) {
            res.json({
                success: true,
                receivedMsgHeading: receivedMsgHeading,
                receivedMsgBody: receivedMsgBody,
                buttonText: buttonText,
                mobile: mobile === "true",
                returnUrl: returnUrl
            });
        } else {
            errorMsg = Resource.msg("error.message.passwordreset", "login", null);
            res.json({
                fields: {
                    loginEmail: errorMsg
                }
            });
        }
    } else {
        errorMsg = Resource.msg("error.message.required", "login", null);
        res.json({
            fields: {
                loginEmail: errorMsg
            }
        });
    }
    next();
});

/**
 * Account-DoSetNewPassword : The Account-DoSetNewPassword endpoint renders the page that displays the password reset form
 * @name Base/Account-DoSetNewPassword
 * @function
 * @memberof Account
 * @param {middleware} - server.middleware.https
 * @param {middleware} - consentTracking.consent
 * @param {httpparameter} - token - SFRA utilizes this token to retrieve the shopper
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - post
 */
server.replace("DoSetNewPassword",
    server.middleware.https,
    consentTracking.consent,
    function (req, res, next) {
        var passwordForm = server.forms.getForm("newPasswords");

        var profileServices = require("*/cartridge/scripts/services/ProfileServices");
        var validationResult = profileServices.validatePasswordResetLink(req);

        var oneTimeCode = validationResult.response.tempPassword;
        var externalCustomerId = validationResult.response.externalCustomerId;

        req.session.privacyCache.set("externalCustomerId", externalCustomerId);
        req.session.privacyCache.set("prl", req.querystring.prl);

        res.render("account/password/newPassword", {
            isValidResetLink: !validationResult.error,
            oneTimeCode: oneTimeCode,
            passwordForm: passwordForm
        });

        next();
    }
);

/**
 * Account-SaveNewPassword : The Account-SaveNewPassword endpoint handles resetting a shoppers password. This is the last step in the forgot password user flow. (This step does not log the shopper in.)
 * @name Base/Account-SaveNewPassword
 * @function
 * @memberof Account
 * @param {middleware} - server.middleware.https
 * @param {httpparameter} - token - SFRA utilizes this token to retrieve the shopper
 * @param {httpparameter} - dwfrm_newPasswords_newpassword - Input field for the shopper's new password
 * @param {httpparameter} - dwfrm_newPasswords_newpasswordconfirm  - Input field to confirm the shopper's new password
 * @param {httpparameter} - save - unutilized param
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - post
 */
server.replace("SaveNewPassword", server.middleware.https, function (req, res, next) {
    var formErrors = require("*/cartridge/scripts/formErrors");

    var passwordForm = server.forms.getForm("newPasswords");
    // Token used to be a query parameter, now it's in the body. Support both.
    var token = req.form.token || req.querystring.Token;

    if (passwordForm.newpassword.value !== passwordForm.newpasswordconfirm.value) {
        passwordForm.valid = false;
        passwordForm.newpassword.valid = false;
        passwordForm.newpasswordconfirm.valid = false;
        passwordForm.newpasswordconfirm.error =
            Resource.msg("error.message.mismatch.newpassword", "forms", null);
    }

    if (passwordForm.valid) {
        var result = {
            newPassword: passwordForm.newpassword.value,
            newPasswordConfirm: passwordForm.newpasswordconfirm.value,
            token: token,
            passwordForm: passwordForm,
            externalCustomerId: req.session.privacyCache.get("externalCustomerId")
        };

        res.setViewData(result);

        this.on("route:BeforeComplete", function (_req, _res) {
            var profileServices = require("*/cartridge/scripts/services/ProfileServices");

            var formInfo = res.getViewData();
            var resetLink = _req.session.privacyCache.get("prl");
            var redirectLink = URLUtils.url("Account-ShowPasswordSuccess").toString();
            var serviceErrorMessage = "";

            var status = profileServices.setNewPassword(
                formInfo.externalCustomerId,
                formInfo.token,
                formInfo.newPassword
            );

            if (status.error) {
                var contentHelper = require("*/cartridge/scripts/helpers/content");
                serviceErrorMessage =  status.serviceUnavailable ? contentHelper.getUnavailableServiceErrorMessage() : serviceErrorMessage;
                redirectLink =  URLUtils.url("Account-DoSetNewPassword", "prl", resetLink).toString();
            }

            // clear reset link hash from privacy cache and clears session form
            _req.session.privacyCache.set("prl", null);
            passwordForm.clear();

            res.json({
                success: true,
                redirectUrl: redirectLink,
                serviceErrorMessage: serviceErrorMessage
            });
        });
    } else {
        res.json({
            success: false,
            fields: formErrors.getFormErrors(passwordForm)
        });
    }

    next();
});

/**
 * Account-EditPassword : The Account-EditPassword endpoint renders thes edit password pages. This page allows the shopper to change their password for their account
 * @name Base/Account-EditPassword
 * @function
 * @memberof Account
 * @param {middleware} - server.middleware.https
 * @param {middleware} - csrfProtection.generateToken
 * @param {middleware} - userLoggedIn.validateLoggedIn
 * @param {middleware} - consentTracking.consent
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.append("EditPassword",
    function (req, res, next) {
        var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
        seoHelper.getSeoPageTitle(req.pageMetaData, "account.editPassword");

        var metrixUrlPref = Site.current.getCustomPreferenceValue("onlineMertixPrefix");
        var orgJson = preferences.getBrandValueFromJson("fullStoryScriptSettings");
        var sessionID = session.sessionID;

        var viewData = res.getViewData();

        viewData.breadcrumbs = [
            {
                htmlValue: Resource.msg("dashboard.header.title", "account", null),
                url: URLUtils.url("Account-Show").toString()
            },
            {
                htmlValue: Resource.msg("label.profile.changepassword", "account", null),
                url: URLUtils.url("Account-EditPassword").toString()
            }
        ];
        viewData.orgID = orgJson.org_id;
        viewData.sessionID = sessionID;
        viewData.metrixUrlPref = metrixUrlPref;

        next();
    }
);

module.exports = server.exports();
