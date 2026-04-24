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
var preferenceHelper = require("*/cartridge/scripts/helpers/preference");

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
    var Transaction = require("dw/system/Transaction");

    var accountHelpers = require("*/cartridge/scripts/account/accountHelpers");
    var brandHelper = require("*/cartridge/scripts/helpers/brand");
    var contentHelper = require("*/cartridge/scripts/helpers/content");
    var productListHelper = require("*/cartridge/scripts/productList/productListHelpers");
    var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
    var profileHelper = require("*/cartridge/scripts/helpers/profile");
    var AuthHelper = require("*/cartridge/scripts/login/auth");
    var MarigoldCouponsList = require("*/cartridge/scripts/helpers/marigoldCouponsList");
    var MarigoldMemberAvailablePoint = require("*/cartridge/scripts/helpers/marigoldMemberPoint");
    var memberSummaryList = require("*/cartridge/scripts/helpers/marigoldMemberSummary");

    seoHelper.getSeoPageTitle(req.pageMetaData, "account.show");
    var list = productListHelper.getCurrentOrNewList(req.currentCustomer.raw, { type: 10 });
    var wishlistCount = list.items ? list.items.length : null;
    var currentCustomerProfile = req.currentCustomer.raw ? req.currentCustomer.raw.profile : null;
    var isCRMCustomer = currentCustomerProfile ? profileHelper.getCustomAttribute(currentCustomerProfile, "isCRMCustomer") : false;
    var CRMProfile = null;
    var externalCustomerID = AuthHelper.getExternalCustomerID();
    var rewards = {
        totalCoupons: 0,
        coupons: [],
        moreCoupons: false
    };

    var dwCustomer = req.currentCustomer.raw;
    var accountModel = accountHelpers.getAccountModel(req);
    var isCRMEnabled = preferenceHelper.getBrandValueFromJson("isCRMEnabled");

    if (isCRMEnabled && (isCRMCustomer || (req.referer && req.referer.indexOf(req.host) == -1))) {

        CRMProfile = profileHelper.getCRMProfileData(externalCustomerID, false);
        isCRMCustomer = profileHelper.getCustomAttribute(currentCustomerProfile, "isCRMCustomer");

        if (!isCRMCustomer && !CRMProfile.empty && CRMProfile.active) {
            isCRMCustomer = true;

            Transaction.wrap(function () {
                dwCustomer.profile.custom.isCRMCustomer = true;
            });
        } else if (!isCRMCustomer && !profileHelper.getCustomAttribute(currentCustomerProfile, "doNotRemindCRMUpgrade")) {
            // redirect to CRM upgrade page
            res.redirect(URLUtils.url("Login-Show", "action", "crm_upgrade", "sign_in", "true").toString());

            return next();
        } else if (!isCRMCustomer) {
            CRMProfile = null;
        }

        var CouponListModel = new MarigoldCouponsList();
        var marketingBannerContentID = brandHelper.getContentId("membership-marketing-banner");

        var activeCoupons = CouponListModel.getSortedCouponList();
        var moreCoupons = false;
        var totalCoupons = activeCoupons ? activeCoupons.length : 0;

        if (totalCoupons >= 3) {
            activeCoupons = activeCoupons.slice(0, 2);
            moreCoupons = true ;
        }

        rewards.coupons = activeCoupons;
        rewards.moreCoupons = moreCoupons;
        rewards.totalCoupons = totalCoupons;
        rewards.serviceErrorMessage = CouponListModel.serviceErrorMessage;
    }

    var availablePointsModel = new MarigoldMemberAvailablePoint();
    var availablePoints = availablePointsModel.getAvailablePoints();
    
    var memberSummaryData = new memberSummaryList();
    var memberSummary = memberSummaryData.getMemberSummary();
    // set never remind (CRM) upgrade flag to customer profile
    if (dwCustomer.authenticated && req.querystring && req.querystring.doNotRemind) {
        if (dwCustomer.profile) {
            Transaction.wrap(function () {
                dwCustomer.profile.custom.doNotRemindCRMUpgrade = true;
            });
        }
    }
    var cid = brandHelper.getContentId("contact-us-section");

    if (!empty(session.custom.login_url)) {
        var redirect_url = session.custom.login_url;
        delete session.custom.login_url;
        res.redirect(redirect_url);
        return next();
    }

    if (session.custom.addToWhishList == true) {
        var redirPid = session.custom.pid;
        delete session.custom.redirCgid;
        res.redirect(URLUtils.url("Product-Show", "pid", redirPid));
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
            isCRMCustomer:isCRMCustomer,
            CRMProfile:CRMProfile,
            availablePoints:availablePoints,
            isCRMEnabled: isCRMEnabled,
            memberSummary: memberSummary,
            isCRMProfileDeactivated: req.session.privacyCache.get("CRMProfileDeactivated"),
            rewards : rewards,
            membershipWithdrawalUrl : URLUtils.url("Account-Withdrawal").toString(),
            upgradeInfoBanner: brandHelper.getContentId("upgrade-information-banner"),
            customerCareUrl: URLUtils.url("CustomerService-HelpPage", "fid", "customerServiceContentGap", "cid", cid),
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

        var formErrors = require("*/cartridge/scripts/formErrors");
        var CRMProfileHelper = require("*/cartridge/scripts/helpers/CRMProfileHelper");
        var profileHelper = require("*/cartridge/scripts/helpers/profile");
        var profileHelpers = require("*/cartridge/scripts/helpers/profileHelper");
        var contentHelper = require("*/cartridge/scripts/helpers/content");
        var Enums = require("*/cartridge/scripts/helpers/enum");
        var AuthHelper = require("*/cartridge/scripts/login/auth");

        var isCRMEnabled = preferenceHelper.getBrandValueFromJson("isCRMEnabled");
        var formName = isCRMEnabled ? "registration" : "profile";
        var registrationForm = server.forms.getForm(formName);
        var upgradeOnly = req.form.CRMUpgrade || false;
        var crmMemberID = "";
        var sourceApp = !empty(req.querystring.sourceApp) ? req.querystring.sourceApp : null;
        var redirectEvent = "success";
        try {
            // form validation
            if (CRMProfileHelper.isValidForm(registrationForm, upgradeOnly)) {
                // setting variables for the BeforeComplete function
                var postalCodeForm = isCRMEnabled ? registrationForm.customer.address : registrationForm.customer;
                var passwordForm = isCRMEnabled ? registrationForm.customer : registrationForm.login;

                var registrationFormObj = {
                    firstName: registrationForm.customer.firstname.value,
                    lastName: registrationForm.customer.lastname.value,
                    firstNameKatakana: registrationForm.customer.firstnameKana.htmlValue,
                    lastNameKatakana: registrationForm.customer.lastnameKana.htmlValue,
                    gender: registrationForm.customer.gender.htmlValue,
                    birthDate: registrationForm.customer.birthday.htmlValue,
                    email: registrationForm.customer.email.value,
                    postalCode: postalCodeForm.postalCode.value,
                    password: passwordForm.password.value,
                    passwordConfirm: passwordForm.passwordconfirm.value,
                    validForm: registrationForm.valid,
                    form: registrationForm
                };

                if (registrationFormObj.password !== registrationFormObj.passwordConfirm) {
                    registrationForm.valid = false;
                    registrationFormObj.validForm = false;
                    registrationFormObj.form.login.passwordconfirm.valid = false;
                    registrationFormObj.form.login.passwordconfirm.error = Resource.msg("error.password.mismatch", "account", null);
                }
                // checks the account registration form is valid and password matches the password constraints
                // and creates the customer account in GAP external system
                if (registrationFormObj.validForm && !upgradeOnly) {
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
                    } else {
                        var apiProfile = apiResponse.parseJSON();
                        crmMemberID = apiProfile.externalCustomerId;
                    }
                } else if (registrationFormObj.validForm && upgradeOnly) {
                    // Update user profile in GapTech
                    var profileResult = profileHelpers.updateUserProfile(registrationFormObj);

                    if (empty(profileResult) || !profileResult.valid) {
                        Logger.error("Error updating user profile");
                        res.json({
                            success: false,
                            invalidFields: !empty(profileResult) ? profileResult.invalidFields : [],
                            errorMessage: Resource.msg("edit.profile.service.error", "account", null),
                            serviceErrorMessage: contentHelper.getUnavailableServiceErrorMessage()
                        });
                    }
                }

                var currentCustomer = req.currentCustomer.raw;
                var isCRMCustomer = profileHelper.getCustomAttribute(currentCustomer.profile, "isCRMCustomer");

                if (isCRMEnabled && registrationForm.valid) {
                    crmMemberID = empty(crmMemberID) ? AuthHelper.getExternalCustomerID() : crmMemberID;
                    if (customer.authenticated && empty(crmMemberID)) {
                        crmMemberID = customer.profile && customer.profile.credentials.externalID ? customer.profile.credentials.externalID : "";
                    }
                    var crmAccountStatus = CRMProfileHelper.createProfile(registrationForm, crmMemberID);
                    var crmAccountRes = crmAccountStatus.parseJSON();

                    if (crmAccountStatus.error) {
                        registrationForm.error = crmAccountStatus.error;
                        redirectEvent = "failure";
                    }
                    if (!crmAccountStatus.error) {
                        var marigold = require("*/cartridge/scripts/api/marigoldLoyaltyAPI");
                        var profileUpdateResponse = marigold.updateProfile(registrationForm, crmMemberID, crmAccountRes.message.membershipNumber);

                        if (profileUpdateResponse.error) {
                            Logger.error("Failed to update Marigold profile: {0}", JSON.stringify(profileUpdateResponse));
                        }
                    }

                    if (currentCustomer.authenticated && !isCRMCustomer) {
                        var Transaction = require("dw/system/Transaction");

                        Transaction.wrap(function () {
                            currentCustomer.profile.custom.isCRMCustomer = !empty(crmAccountRes.message);
                        });
                    }

                    registrationForm.clear();
                }
            }
        } catch (e) {
            Logger.error("Error while doing account registration:" + e.message);
        }

        try {
            if (registrationForm.valid) {
                var target = req.querystring.rurl || 1;
                var redirectUrl;
                if (sourceApp) {
                    redirectUrl = URLUtils.url("Login-Show", "action", redirectEvent, "upgrade_profile", upgradeOnly, "rurl", target, "sourceApp", sourceApp).toString()
                } else {
                    redirectUrl = URLUtils.url("Login-Show", "action", redirectEvent, "upgrade_profile", upgradeOnly, "rurl", target).toString();
                }
                res.json({
                    success: true,
                    redirectUrl: redirectUrl
                });
                return next();
            } else {
                res.json({
                    fields: formErrors.getFormErrors(registrationForm),
                    serviceErrorMessage: contentHelper.getUnavailableServiceErrorMessage()
                });
            }
        } catch (e) {
            Logger.error("Error while redirecting post registration:" + e.message);
        }

        return next();
    }
);

// /**
//  * Account-Show : The Account-Show endpoint will render the shopper's account page. Once a shopper logs in they will see is a dashboard that displays profile, address, payment and order information.
//  * @name Base/Account-Show
//  * @function
//  * @memberof Account
//  * @param {category} - senstive
//  * @param {renders} - isml
//  * @param {serverfunction} - get
//  */
// server.append("Show", function (req, res, next) {
//     var viewData = res.getViewData();

//     viewData.returnLink = preferenceHelper.getValue("returnPortalUrl") || " ";
//     res.setViewData(viewData);

//     next();
// });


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
        var brandHelper = require("*/cartridge/scripts/helpers/brand");
        var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
        seoHelper.getSeoPageTitle(req.pageMetaData, "account.editProfile");
        var profileHelper = require("*/cartridge/scripts/helpers/profile");
        var AuthHelper = require("*/cartridge/scripts/login/auth");
        var contentHelper = require("*/cartridge/scripts/helpers/content");
        var CRMProfileHelper = require("*/cartridge/scripts/helpers/CRMProfileHelper");

        var accountModel = accountHelpers.getAccountModel(req);
        var profileForm = server.forms.getForm("profile");
        var registrationForm = server.forms.getForm("registration");

        profileForm.clear();
        profileForm.customer.firstname.value = accountModel.profile.firstName;
        profileForm.customer.lastname.value = accountModel.profile.lastName;
        profileForm.customer.email.value = accountModel.profile.emailAddress;
        profileForm.customer.postalCode.value = accountModel.profile.zipCode;
        profileForm.customer.firstnameKana.value = !empty(accountModel.profile.firstNameKatakana) ? accountModel.profile.firstNameKatakana: '';
        profileForm.customer.lastnameKana.value = !empty(accountModel.profile.lastNameKatakana) ? accountModel.profile.lastNameKatakana : '';
        profileForm.customer.gender.value = !empty(accountModel.profile.gender)? accountModel.profile.gender: '';
        profileForm.customer.birthdate.value = !empty(accountModel.profile.dateOfBirth) ? accountModel.profile.dateOfBirth: '';

        // Get membership link
        var externalLinks = CRMProfileHelper.getExternalLinks();
        var membershipURL = externalLinks ? externalLinks.membershipLink : "";
        var membershipURLText = (externalLinks && externalLinks.membershipURLText)
            ? externalLinks.membershipURLText
            : brandHelper.getResourceMsg("edit.profile.membership", "account");
        var currentCustomerProfile = req.currentCustomer.raw ? req.currentCustomer.raw.profile : null;
        var isCRMCustomer = currentCustomerProfile ? profileHelper.getCustomAttribute(currentCustomerProfile, "isCRMCustomer") : false;
        var isCRMEnabled = preferenceHelper.getBrandValueFromJson("isCRMEnabled");
        var isGapMembership = false;
        var isBrMembership = false;

        var customerBirthDate = "";

        if (isCRMEnabled && isCRMCustomer) {
            var collection = require("*/cartridge/scripts/util/collections");
            var CRMProfile = require("*/cartridge/scripts/helpers/profile");
            var externalCustomerID = AuthHelper.getExternalCustomerID();
            var customerProfile = CRMProfile.getCRMProfileData(externalCustomerID, false);

            registrationForm.clear();

            if (!customerProfile.empty) {
                customerBirthDate = customerProfile.formattedBirthDate;

                registrationForm.customer.firstname.value = customerProfile.firstName;
                registrationForm.customer.firstnameKana.value = !empty(accountModel.profile.firstNameKatakana) ? accountModel.profile.firstNameKatakana : '';
                registrationForm.customer.lastname.value = customerProfile.lastName;
                registrationForm.customer.lastnameKana.value = !empty(accountModel.profile.lastNameKatakana) ? accountModel.profile.lastNameKatakana : '';
                registrationForm.customer.email.value = customerProfile.email;
                registrationForm.customer.birthday.value = accountModel.profile.dateOfBirth ? accountModel.profile.dateOfBirth : '';
                registrationForm.customer.dmsubscription.checked = customerProfile.dmSubscribed;
                var genderValue = (!empty(accountModel.profile.gender) && accountModel.profile.gender !== "null" && accountModel.profile.gender !== undefined) ? accountModel.profile.gender : '';
                registrationForm.customer.gender.options.forEach(function (gender) {
                    if (gender.value === genderValue) {
                        gender.checked = true;
                        registrationForm.customer.gender.selectedOption = gender;
                    }
                });

                registrationForm.customer.livewith.options.forEach(function (livewith) {
                    if ((customerProfile.livesWith || []).indexOf(livewith.value) != -1) {
                        livewith.checked = true;
                    }
                });

                collection.toUpperCaseArray(customerProfile.receiveRewardBrands);
                collection.toUpperCaseArray(customerProfile.news);


                registrationForm.customer.emailsubscription.options.forEach(function (subscription) {
                    if ((customerProfile.news || []).indexOf(subscription.label.toUpperCase()) != -1) {
                        subscription.checked = true;
                    }
                });

                registrationForm.customer.address.phone.value = customerProfile.phone || "";

                if (customerProfile.address) {
                    registrationForm.customer.address.city.value = customerProfile.address.address1 || "";
                    registrationForm.customer.address.address1.value = customerProfile.address.address2 || "";
                    registrationForm.customer.address.address2.value = customerProfile.address.address3 || "";
                    registrationForm.customer.address.postalCode.value = customerProfile.address.zipCode || "";
                    registrationForm.customer.address.states.stateCode.options.forEach(function (state) {
                        if (state.value === customerProfile.address.prefecture) {
                            state.selected = true;
                        }
                    });
                }
            }
        }

        res.render("account/profile", {
            profileForm: profileForm,
            registrationForm: registrationForm,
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
            upgradeInfoBanner: brandHelper.getContentId("upgrade-information-banner"),
            isCRMCustomer: isCRMCustomer,
            isCRMEnabled : isCRMEnabled,
            isCRMProfileDeactivated: req.session.privacyCache.get("CRMProfileDeactivated"),
            customerBirthDate: customerBirthDate,
            isEditForm : true,
            isBrMembership : isBrMembership,
            isGapMembership:isGapMembership,
            serviceErrorMessage: contentHelper.getUnavailableServiceErrorMessage()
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
        var Logger = require("dw/system/Logger");
        var profileHelper = require("*/cartridge/scripts/helpers/profileHelper");
        var contentHelper = require("*/cartridge/scripts/helpers/content");
        var formErrors = require("*/cartridge/scripts/formErrors");
        var CRMProfileHelper = require("*/cartridge/scripts/helpers/CRMProfileHelper");
        var profileForm = server.forms.getForm("profile");
        var registrationForm = server.forms.getForm("registration");
        var isCRMEnabled = preferenceHelper.getBrandValueFromJson("isCRMEnabled");
        var profile = require("*/cartridge/scripts/helpers/profile");

        var isCRMCustomer = profile.getCustomAttribute(req.currentCustomer.raw.profile, "isCRMCustomer");

        if (isCRMCustomer && isCRMEnabled) {
            profileForm.customer.firstname.value = registrationForm.customer.firstname.value;
            profileForm.customer.lastname.value = registrationForm.customer.lastname.value;
            profileForm.customer.email.value = registrationForm.customer.email.value;
            profileForm.customer.postalCode.value = registrationForm.customer.address.postalCode.value;
            profileForm.customer.firstnameKana.value = registrationForm.customer.firstnameKana.value;
            profileForm.customer.lastnameKana.value = registrationForm.customer.lastnameKana.value;
            profileForm.customer.gender.value = registrationForm.customer.gender.value;
            profileForm.customer.birthdate.value = registrationForm.customer.birthday.value;
        }

        var result = {
            firstName: profileForm.customer.firstname.value,
            lastName: profileForm.customer.lastname.value,
            emailAddress: profileForm.customer.email.value,
            zipCode: profileForm.customer.postalCode.value,
            firstNameKatakana: profileForm.customer.firstnameKana.htmlValue,
            lastNameKatakana: profileForm.customer.lastnameKana.htmlValue,
            gender: profileForm.customer.gender.htmlValue,
            birthDate: profileForm.customer.birthdate.htmlValue,
            profileForm: profileForm
        };

        if (!profileForm.valid || (isCRMEnabled && !CRMProfileHelper.isValidForm(registrationForm, false))) {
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

                profile = customer.getProfile();

                if (formInfo.emailAddress !== profile.email) {
                    // Update user email address in GapTech
                    profileResult = profileHelper.updateEmailAddress(formInfo.emailAddress);
                }

                if (isCRMEnabled && isCRMCustomer) {
                    var memberID = req.form.crmMemberID;
                    var crmAccountStatus = CRMProfileHelper.editProfile(memberID, registrationForm);

                    if (crmAccountStatus.error) {
                        registrationForm.error = crmAccountStatus.error;
                        registrationForm.valid = false;
                    }

                    if (!crmAccountStatus.error) {
                        var marigold = require("*/cartridge/scripts/api/marigoldLoyaltyAPI");
                        var profileUpdateResponse = marigold.updateProfile(registrationForm, memberID, null);

                        if (profileUpdateResponse.error) {
                            Logger.error("Failed to update Marigold profile: {0}", JSON.stringify(profileUpdateResponse));
                        }
                    }
                } else {
                    registrationForm.valid = true;
                }

                if (empty(profileResult) || !profileResult.valid || !registrationForm.valid) {
                    registrationForm.clear();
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

                if (status.responseCode == 401) {
                    var errObj = JSON.parse(status.error.message);
                    if (errObj.errorCode == "9") {
                        formInfo.profileForm.login.currentpassword.valid = false;
                        formInfo.profileForm.login.currentpassword.error = Resource.msg("error.message.currentpasswordnomatch", "forms", null);
                        res.json({
                            success: false,
                            fields: formErrors.getFormErrors(profileForm)
                        });
                    } else {
                        formInfo.profileForm.login.newpasswords.newpasswordconfirm.valid = false;
                        formInfo.profileForm.login.newpasswords.newpasswordconfirm.error = Resource.msg("error.message.servererror", "forms", null);
                        res.json({
                            success: false,
                            fields: formErrors.getFormErrors(profileForm)
                        });
                    }
                    
                    delete formInfo.currentPassword;
                    delete formInfo.newPassword;
                    delete formInfo.newPasswordConfirm;
                    delete formInfo.profileForm;
                } else if (status.responseCode == 400) {
                    formInfo.profileForm.login.newpasswords.newpassword.valid = false;
                    formInfo.profileForm.login.newpasswords.newpassword.error = Resource.msg("error.message.pastpasswordused", "forms", null);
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
                // redirectLink =  URLUtils.url("Account-DoSetNewPassword", "prl", resetLink).toString();
                passwordForm.newpassword.valid = false;
                passwordForm.newpassword.error = Resource.msg("error.message.pastpasswordused", "forms", null);
                res.json({
                    success: false,
                    fields: formErrors.getFormErrors(passwordForm)
                });
            } else {
                res.json({
                    success: true,
                    redirectUrl: redirectLink,
                    serviceErrorMessage: serviceErrorMessage
                });
            }

            // clear reset link hash from privacy cache and clears session form
            _req.session.privacyCache.set("prl", null);
            passwordForm.clear();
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

        next();
    }
);

/**
 * Account-Rewards : The Account-Rewards endpoint renders the customer rewards page. This page allows the shopper to view their rewards and redeem them

 * @name Base/Account-Rewards
 * @function
 * @memberof Account
 * @param {middleware} - server.middleware.https
 * @param {middleware} - userLoggedIn.validateLoggedIn
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.get(
    "Rewards",
    server.middleware.https,
    userLoggedIn.validateLoggedIn,
    function (req, res, next) {
        var MarigoldCouponsList = require("*/cartridge/scripts/helpers/marigoldCouponsList");
        var contentHelper = require("*/cartridge/scripts/helpers/content");

        var CouponListModel = new MarigoldCouponsList();
        var rewards = CouponListModel.getSortedCouponList();

        res.render("account/rewards", {
            rewards: rewards,
            CouponListModel: CouponListModel,
            serviceErrorMessage: contentHelper.getUnavailableServiceErrorMessage(),
            breadcrumbs: [
                {
                    htmlValue: Resource.msg("dashboard.header.title", "account", null),
                    url: URLUtils.url("Account-Show").toString()
                },
                {
                    htmlValue: Resource.msg("label.profile.coupons.all", "account", null),
                    url: URLUtils.url("Account-Rewards").toString()
                }
            ]
        });

        next();
    }
);

/**
 * Account-CouponDetail : The Account-CouponDetail endpoint renders the selected Coupon detail modal

 * @name Base/Account-CouponDetail
 * @function
 * @memberof Account
 * @param {middleware} - server.middleware.https
 * @param {middleware} - userLoggedIn.validateLoggedIn
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.get(
    "CouponDetail",
    server.middleware.https,
    userLoggedIn.validateLoggedInAjax,
    function (req, res, next) {
        var Template = require("dw/util/Template");
        var HashMap = require("dw/util/HashMap");

        var contentHelper = require("*/cartridge/scripts/helpers/content");
        var isPointToCoupon = req.querystring.isPointToCoupon == "true";
        var isRedeemable = false;

        if (isPointToCoupon) {
            var marigoldPointToCouponModel = require("*/cartridge/scripts/helpers/marigoldPointDetails");
            var MarigoldMemberAvailablePoint = require("*/cartridge/scripts/helpers/marigoldMemberPoint");

            var pointToCouponModel = new marigoldPointToCouponModel();
            var pointToCoupon = pointToCouponModel.getPoint(req.querystring.rewardID);

            var availablePointsModel = new MarigoldMemberAvailablePoint();
            var availablePoints = availablePointsModel.getAvailablePoints();

            var availablePoint = parseInt(availablePoints.availablePoint, 10);
            var requiredPoint = parseInt(pointToCoupon.requiredPoints, 10);
            if (availablePoint >= requiredPoint) {
                isRedeemable = true;
            } else {
                isRedeemable = false;
            }
        }

        var marigoldCouponModel = require("*/cartridge/scripts/helpers/marigoldCouponDetails");
        var coupon = new marigoldCouponModel();

        var model = new HashMap();
        model.coupon = coupon.getCoupon(req.querystring.couponID);
        model.isCartPage = req.querystring.isCart == "true";
        model.serviceErrorMessage = contentHelper.getUnavailableServiceErrorMessage();

        if (model.isCartPage) {
            var content = new Template("account/components/couponDetailCart").render(model).text;
            res.json({
                success: true,
                markup: content
            });

            return next();
        }

        if (model.coupon && (model.coupon.inStore || model.coupon.hybrid)) {
            var crmProfileCouponHelper = require("*/cartridge/scripts/helpers/crmCouponHelper");
            model.QR_code = crmProfileCouponHelper.getInStoreCouponQRCode(req.querystring.couponID);
            model.membershipID = crmProfileCouponHelper.getMembershipNumber() || '';
        }
        res.render("account/components/couponDetail", {
            couponDetails: model,
            pointToCoupon: pointToCoupon,
            isRedeemable: isRedeemable,
            availablePoints: availablePoints,
            isPointToCoupon: isPointToCoupon,
            breadcrumbs: [
                {
                    htmlValue: Resource.msg("dashboard.header.title", "account", null),
                    url: URLUtils.url("Account-Show").toString()
                },
                {
                    htmlValue: Resource.msg("label.coupon.available", "account", null),
                    url: URLUtils.url("Account-Rewards").toString()
                },
                {
                    htmlValue: Resource.msg("label.coupon.details", "account", null),
                    url: URLUtils.url("Account-CouponDetail").toString()
                }
            ],
        });   

        next();
    }
);

/**
 * Account-MembershipWithdrawal : The Account-MembershipWithdrawal endpoint renders the page that allows a shopper to remove their profile.
 * @memberof Account
 * @param {middleware} - server.middleware.https
 * @param {renders} - isml
 * @param {serverfunction} - post
 */
server.get(
    "Withdrawal",
    server.middleware.https, function (req, res, next) {
        var brandHelper = require("*/cartridge/scripts/helpers/brand");
        var profileHelper = require("*/cartridge/scripts/helpers/profile");
        var withdrawalForm = server.forms.getForm("withdrawal");
        withdrawalForm.clear();

        var currentCustomerProfile = req.currentCustomer.raw ? req.currentCustomer.raw.profile : null;
        var isCRMCustomer = currentCustomerProfile ? profileHelper.getCustomAttribute(currentCustomerProfile, "isCRMCustomer") : false;

        res.render("account/membershipWithdrawal", {
            breadcrumbs: [
                {
                    htmlValue: Resource.msg("dashboard.header.title", "account", null),
                    url: URLUtils.url("Account-Show").toString()
                },
                {
                    htmlValue: Resource.msg("label.profile.membership.withdrawal", "account", null),
                    url: URLUtils.url("Account-MembershipWithdrawal").toString()
                }
            ],
            withdrawalHeading : isCRMCustomer ? brandHelper.getContentId("crm-membership-withdrawal-heading") : brandHelper.getContentId("withdrawal-section-heading"),
            withdrawalDescription : isCRMCustomer ? brandHelper.getContentId("crm-membership-withdrawal-body") : brandHelper.getContentId("withdrawal-section-description"),
            withdrawalMessageLink : brandHelper.getContentId("withdrawal-section-message-link"),
            orderHistory : brandHelper.getContentId("orderHistoryWithdrawal-text"),
            withdrawalForm : withdrawalForm,
            isCRMCustomer: isCRMCustomer
        });

        next();
    }
);

server.post(
    "MemberWithdrawal",
    server.middleware.https, function (req, res, next) {
        var Transaction = require("dw/system/Transaction");

        var gapProfileHelper = require("*/cartridge/scripts/services/ProfileServices");
        var AuthHelper = require("*/cartridge/scripts/login/auth");
        var CRMProfileHelper = require("*/cartridge/scripts/helpers/CRMProfileHelper");
        var profileHelper = require("*/cartridge/scripts/helpers/profile");
        var JSONHelper = require("*/cartridge/scripts/helpers/json");
        var CustomerMgr = require("dw/customer/CustomerMgr");
        var profileDelLogger = require("dw/system/Logger").getLogger("profileDel", "ProfileDel");
        var UUIDUtils = require("dw/util/UUIDUtils");
        var preferences = require("*/cartridge/scripts/helpers/preference");

        var withdrawalForm = server.forms.getForm("withdrawal");
        var orderHistoryWithdrawal = withdrawalForm.orderhistorywithdrawal.htmlValue ;
        var reactivate = withdrawalForm.reactivate.htmlValue;
        var redirectTemplate = "account/failedWithdrawal";
        var withdrawalSuccess = false;
        var CRMWithdrawResponse;

        if (orderHistoryWithdrawal && reactivate) {
            var memberID = AuthHelper.getExternalCustomerID();
            var customerCrmProfile = CRMProfileHelper.getCustomerProfile(memberID, false);
            var crmProfileResponse = customerCrmProfile.error == null && customerCrmProfile.response ?
                JSONHelper.parse(customerCrmProfile.response) : null;
            var profileData = crmProfileResponse !=null && crmProfileResponse.message ? crmProfileResponse.message : null;

            // Proceed only if CRM Service is available and customer is CRM customer
            if (profileData != null) {
                var payload = {
                    "active": false
                };

                CRMWithdrawResponse = CRMProfileHelper.updateProfileInfo(memberID, payload);
            }

            // If CRM withdraw is successful
            if (profileData && CRMWithdrawResponse.error == null && CRMWithdrawResponse.responseCode
                && CRMWithdrawResponse.responseCode == 200 && !profileHelper.getCRMProfileData().active) {
                var currentCustomer = req.currentCustomer.raw;
                var profile = currentCustomer.profile;

                // Remove CRM customer flag
                if (profile) {
                    Transaction.wrap(function () {
                        profile.custom.isCRMCustomer = false;
                    });
                }
                //CCPA profile Delete implementation
                try {
                    
                    var profileServiceHeaders = JSONHelper.parse(preferences.getValue("profileServiceHeaders"));
                    var uuid = UUIDUtils.createUUID();
                    var serviceParams = {
                        appName: profileServiceHeaders.appName,
                        correlationId: profile ? profile.customerNo : "",
                        emailAddress: profile ? profile.email : "",
                        requestId: uuid
                    };
                    var serviceResult = gapProfileHelper.deleteCustomerAccount(serviceParams);
                    if (serviceResult && serviceResult.responseCode == "200") {
                        profileDelLogger.info("Profile Delete Response Code: {0} : {1} for profile id : {2}", JSON.stringify(serviceResult.responseCode), JSON.stringify(serviceResult.response), profile.email);
                    } else {
                        Transaction.wrap(function () {
                            var  ProfileDeleteInfoObj = require('dw/object/CustomObjectMgr').createCustomObject("ProfileDeleteInfoObj", serviceParams.correlationId.toString());
                            ProfileDeleteInfoObj.custom.profileDeletePayload = serviceResult.svc.requestData;
                        });

                        profileDelLogger.error(serviceResult.response + ": " + serviceResult.responseCode);
                    }
                } catch (error) {
                    profileDelLogger.error(error.message + ": " + error.stack);
                }

                var gapProfile = JSONHelper.parse(gapProfileHelper.getUserProfile().userInfo);
                // Proceed only if GAP Profile service is available
                if (gapProfile) {
                    var gapProfileData = {
                        "firstName": gapProfile.firstName,
                        "lastName": gapProfile.lastName,
                        "zipCode": gapProfile.zipCode,
                        "emailAddress": gapProfile.emailAddress,
                        "firstNameKatakana": gapProfile.firstNameKatakana,
                        "lastNameKatakana": gapProfile.lastNameKatakana,
                        "gender": gapProfile.gender,
                        "dateOfBirth": gapProfile.dateOfBirth,
                        "active": false
                    };
                    var deactivateResponse = gapProfileHelper.updateUserProfile(gapProfileData);

                    if (deactivateResponse.error == null && deactivateResponse.responseCode == 200) {
                        //Remove SFCC Profile
                        Transaction.wrap(function () {
                            CustomerMgr.removeCustomer(currentCustomer);
                        });

                        redirectTemplate = "account/successfulWithdrawal";
                        withdrawalSuccess = true;
                    }
                }
            }
        }

        res.redirect(URLUtils.url("Account-WithdrawalResult", "redirectTemplate", redirectTemplate, "withdrawalSuccess", withdrawalSuccess));

        next();
    }
);


/**
 * Renders the withdrawal result page
 * @param {Object} req - The request object
 * @param {Object} res - The response object
 * @param {Function} next - The next middleware function in the stack
 * @returns {void}
 */
server.get(
    "WithdrawalResult",
    server.middleware.https, function (req, res, next) {
        var redirectTemplate = req.querystring.redirectTemplate || "account/failedWithdrawal";
        var withdrawalSuccess = req.querystring.withdrawalSuccess;
        var brandHelper = require("*/cartridge/scripts/helpers/brand");

        res.render(redirectTemplate, {
            breadcrumbs: [
                {
                    htmlValue: Resource.msg("dashboard.header.title", "account", null),
                    url: URLUtils.url("Account-Show").toString()
                },
                {
                    htmlValue: Resource.msg("label.profile.membership.withdrawal", "account", null),
                    url: URLUtils.url("Account-MembershipWithdrawal").toString()
                }
            ],
            descriptionText : withdrawalSuccess == "true" ? brandHelper.getContentId("withdrawal-success") : brandHelper.getContentId("withdrawal-fail"),
            ReturnURL : withdrawalSuccess == "true" ? URLUtils.url("Home-Show") : URLUtils.url("Account-Show")
        });

        next();
    }
);

/**
 * Account-GetMemberDetail : The Account-GetMemberDetail endpoint renders the CRM member detail modal

 * @name Base/Account-GetMemberDetail
 * @function
 * @memberof Account
 * @param {middleware} - server.middleware.https
 * @param {middleware} - userLoggedIn.validateLoggedIn
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.get(
    "GetMemberDetail",
    server.middleware.https,
    userLoggedIn.validateLoggedInAjax,
    function (req, res, next) {
        var Template = require("dw/util/Template");
        var HashMap = require("dw/util/HashMap");

        var model = new HashMap();
        var contentHelper = require("*/cartridge/scripts/helpers/content");
        var profileHelper = require("*/cartridge/scripts/helpers/profile");

        var marigold = require("*/cartridge/scripts/api/marigoldLoyaltyAPI");
        var marigoldMemberProfile = require("*/cartridge/scripts/helpers/marigoldProfile");

        model.CRMProfile = profileHelper.getCRMProfileData(null, true);
        var marigoldProfileRes = marigold.getMemberProfile();
        model.marigoldProfile = ((marigoldProfileRes && marigoldProfileRes.success) ? marigoldMemberProfile.GetMembershipDetail(marigoldProfileRes) : null);
        model.serviceErrorMessage = contentHelper.getUnavailableServiceErrorMessage();
        model.isMemberSummaryAvailable = ('isMemberSummaryAvailable' in req.querystring && req.querystring.isMemberSummaryAvailable) == "true";

        var content = new Template("account/components/membershipDetail").render(model).text;
        res.json({
            markup: content,
            membershipID: model.CRMProfile.membershipNumber
        });

        next();
    }
);

/**
* Account-RedeemInStoreCoupons : The Account-RedeemInStoreCoupons endpoint calls the CRM API to redeem the in-store coupons as soon as SQRC generated.

 * @name Base/Account-RedeemInStoreCoupons
 * @function
 * @memberof Account
 * @param {middleware} - server.middleware.https
 * @param {middleware} - userLoggedIn.validateLoggedIn
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - post
 */
server.post(
    "RedeemInStoreCoupons",
    server.middleware.https,
    userLoggedIn.validateLoggedInAjax,
    function (req, res, next) {
        var CRMProfileHelper = require("*/cartridge/scripts/helpers/CRMProfileHelper");
        var AuthHelper = require("*/cartridge/scripts/login/auth");

        var couponRedemptionStatus;
        var externalCustomerID = AuthHelper.getExternalCustomerID();
        var result = CRMProfileHelper.redeemCoupon(externalCustomerID, req.querystring.rewardId);

        var marigold = require("*/cartridge/scripts/api/marigoldLoyaltyAPI");
        couponRedemptionStatus = marigold.redeemCoupon(req.querystring.rewardId);
    
        res.json({
            success: !result.error,
            sqrcImageUrl: result.message ? result.message.sqrcImageUrl : null,
            sqrcHint: Resource.msg("msg.sqrc.display.hint", "account", null),
            sqrcErrorText: Resource.msg("msg.sqrc.error.msg", "account", null)
        });

        next();
    }
);

server.post(
    "PointExchange",
    server.middleware.https,
    userLoggedIn.validateLoggedIn,
    function (req, res, next) {
        var marigold = require("*/cartridge/scripts/api/marigoldLoyaltyAPI");
        var rewardID = req.querystring.rewardID;
        var pointExchangeData = marigold.getPointExchange(rewardID);
        if (pointExchangeData && pointExchangeData.data) {
            var pointToCouponRedeem = marigold.pointToCouponRedeem();
            if (pointToCouponRedeem.data.responses.length > 0) {
                for (var i = 0; i < pointToCouponRedeem.data.responses.length; i++) {
                    if (pointToCouponRedeem.data.responses[i].granting_object.id === pointExchangeData.data.reward_response.id) {
                        var pointToCouponRedeemID = pointToCouponRedeem.data.responses[i].id;
                        break;
                    }
                }
            }
        }
        res.json({
            success:true,
            redirectUrl: URLUtils.https("Account-CouponDetail", "couponID", pointToCouponRedeemID).toString(),
        });
        next();
    }
);

/**
 * Account-ShowPoints : The Account-ShowPoints endpoint renders the Points History page of the Customer
 * @name Base/Account-CouponDetail
 * @function
 * @memberof Account
 * @param {middleware} - server.middleware.https
 * @param {middleware} - userLoggedIn.validateLoggedIn
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.get(
    "ShowPoints",
    server.middleware.https,
    userLoggedIn.validateLoggedIn,
    function (req, res, next) {
        var pointHistoryHelper = require("*/cartridge/scripts/helpers/marigoldPointsHistory");
        var MarigoldPointsList = require("*/cartridge/scripts/helpers/marigoldPointsList");
        var pageNumber = 1; // On page load, to fetch 1st page set of records
        var morePointsCoupons = false;
        var activityData = pointHistoryHelper.getPointsHistory(pageNumber);

        var marigoldPointsList = new MarigoldPointsList();
        var points = marigoldPointsList.getSortedPointList();

        var totalPointsToCoupons = points ? Number(points.length) : 0;

        if (totalPointsToCoupons > 10) {
            points = points.slice(0, 10);
            morePointsCoupons = true ;
        }

        var tab = req.querystring.tab;
        res.render("account/points", { 
            breadcrumbs: [
                {
                    htmlValue: Resource.msg("dashboard.header.title", "account", null),
                    url: URLUtils.url("Account-Show").toString()
                },
                {
                    htmlValue: Resource.msg("label.profile.showpoints", "account", null),
                    url: URLUtils.url("Account-ShowPoints").toString()
                }
            ],
            tab: tab, 
            points: points,
            totalPointsToCouponslength: totalPointsToCoupons,
            morePointsCoupons: morePointsCoupons,
            activities: activityData.activities, 
            activitiesCount:activityData.totalCount, 
            activitiesPageCount:activityData.totalPages,
            memberAvailablePoints: activityData.summary.balance,
            memberPointsValidity: activityData.summary.expiry_date
        });
    next();
});

/**
 * Account-FetchRewardPoints : The Account-FetchRewardPoints endpoint renders the Points History of the Customer through Ajax call.
 * @name Base/Account-FetchRewardPoints
 * @function
 * @memberof Account
 * @param {middleware} - server.middleware.https
 * @param {middleware} - userLoggedIn.validateLoggedInAjax
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.get(
    "FetchRewardPoints",
    server.middleware.https,
    userLoggedIn.validateLoggedInAjax,
    function (req, res, next) {
        var pointHistoryHelper = require("*/cartridge/scripts/helpers/marigoldPointsHistory");
        var pageNumber = req.querystring.pageNumber;
        var activityData = pointHistoryHelper.getPointsHistory(pageNumber);
        res.render("account/pointsHistory", { 
            activities: activityData.activities, 
            activitiesCount: activityData.totalCount, 
            activitiesPageCount: activityData.totalPages });
        next();
    });

server.get(
    "FetchCoupons",
    server.middleware.https,
    userLoggedIn.validateLoggedIn,
    function (req, res, next) {

        var MarigoldPointsList = require("*/cartridge/scripts/helpers/marigoldPointsList");
        var pageSize = 10;

        var start = parseInt(req.querystring.start, 10) || 0;
        var pageEnd = start + pageSize;

        var marigoldPointsList = new MarigoldPointsList();
        var points = marigoldPointsList.getSortedPointList() || [];

        var nextPoints = points.slice(start, pageEnd);

        var hasMore = pageEnd < points.length;

        res.render("account/usePoints", {
            points: nextPoints,
            morePointsCoupons: hasMore,
        });

        next();
    }
);

/**
 * Account-ReturnRequest : Renders Return Request page with optional pre-selected order.
 * @name Base/Account-ReturnRequest
 * @function
 * @memberof Account
 * @param {middleware} server.middleware.https
 * @param {middleware} csrfProtection.generateToken
 * @param {middleware} userLoggedIn.validateLoggedIn
 * @param {middleware} consentTracking.consent
 * @param {serverfunction} get
 */
server.get("ReturnRequest",
    server.middleware.https,
    csrfProtection.generateToken,
    userLoggedIn.validateLoggedIn,
    consentTracking.consent,
    function (req, res, next) {
        var preSelectedOrderNo = req.querystring.orderNo || null;
        res.render("account/returnRequest", {
            preSelectedOrderNo: preSelectedOrderNo,
            breadcrumbs: [
                {
                    htmlValue: Resource.msg("dashboard.header.title", "account", null),
                    url: URLUtils.url("Account-Show").toString()
                },
                {
                    htmlValue: Resource.msg("label.profile.edit", "returnRequest", null),
                    url: URLUtils.url("Account-ReturnRequest").toString()
                }
            ]
        });

        return next();
    }
);

/**
 * Account-GetRecentOrders : Returns last 30 days customer orders (max 30).
 * @name Base/Account-GetRecentOrders
 * @function
 * @memberof Account
 * @param {middleware} server.middleware.https
 * @param {middleware} userLoggedIn.validateLoggedIn
 * @param {serverfunction} get
 */
server.get(
    "GetRecentOrders",
    server.middleware.https,
    userLoggedIn.validateLoggedIn,
    function (req, res, next) {

        var OrderMgr = require("dw/order/OrderMgr");
        var Calendar = require("dw/util/Calendar");

        var customer = req.currentCustomer.profile;
        var orders = [];

        if (!customer) {
            res.json({ success: false, orders: [] });
            return next();
        }

        var calendar = new Calendar();
        calendar.add(Calendar.DAY_OF_MONTH, -30);
        var fromDate = calendar.getTime();

        var orderIterator = OrderMgr.searchOrders(
            "customerNo = {0} AND creationDate >= {1}",
            "creationDate desc",
            customer.customerNo,
            fromDate
        );

        var count = 0;

        while (orderIterator.hasNext() && count < 30) {
            var order = orderIterator.next();

            orders.push({
                orderNo: order.orderNo
            });

            count++;
        }

        orderIterator.close();

        res.json({
            success: true,
            orders: orders
        });

        return next();
    }
);

/**
 * Account-SubmitReturnRequest : Processes return request and returns vendor redirect URL.
 * @name Base/Account-SubmitReturnRequest
 * @function
 * @memberof Account
 * @param {middleware} server.middleware.https
 * @param {middleware} csrfProtection.validateAjaxRequest
 * @param {middleware} userLoggedIn.validateLoggedIn
 * @param {serverfunction} post
 */
server.post(
    "SubmitReturnRequest",
    server.middleware.https,
    csrfProtection.validateAjaxRequest,
    userLoggedIn.validateLoggedIn,
    function (req, res, next) {

        var params = req.form;
        var vendor = params.vendor;
        var orderNo = params.orderNo || null;

        var redirectUrl = "";
        var returnPortal = null;

        try {
            returnPortal = JSON.parse(preferenceHelper.getValue("returnPortalUrl"));
        } catch (e) {
            returnPortal = null;
        }

        if (returnPortal && vendor) {
            if (vendor === "yamato") {
                redirectUrl = returnPortal.yamato || "";
            }

            if (vendor === "smari" && orderNo) {
                redirectUrl = (returnPortal.smari || "") + orderNo;
            }
        }

        res.json({
            success: true,
            redirectUrl: redirectUrl
        });

        return next();
    }
);

module.exports = server.exports();
