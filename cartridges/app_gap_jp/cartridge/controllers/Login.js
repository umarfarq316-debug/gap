"use strict";

/**
 * @namespace Login
 */

var server = require("server");

server.extend(module.superModule);

var consentTracking = require("*/cartridge/scripts/middleware/consentTracking");
var csrfProtection = require("*/cartridge/scripts/middleware/csrf");
var AuthHelper = require("*/cartridge/scripts/login/auth");
var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
var marigold = require("*/cartridge/scripts/api/marigoldLoyaltyAPI");

/**
 * Login-Show : This endpoint is called to load the login page
 * @name Base/Login-Show
 * @function
 * @memberof Login
 * @param {middleware} - consentTracking.consent
 * @param {middleware} - server.middleware.https
 * @param {middleware} - csrfProtection.generateToken
 * @param {querystringparameter} - rurl - Redirect URL
 * @param {querystringparameter} - action - Action on submit of Login Form
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.replace(
    "Show",
    consentTracking.consent,
    server.middleware.https,
    csrfProtection.generateToken,
    function (req, res, next) {
        var URLUtils = require("dw/web/URLUtils");
        var Resource = require("dw/web/Resource");
        var reentryRedirectUrls = require("*/cartridge/config/oAuthRenentryRedirectEndpoints");
        var brandHelper = require("*/cartridge/scripts/helpers/brand");
        var marketingBannerContentID = brandHelper.getContentId("membership-marketing-banner");
        var CRMProfileHelper = require("*/cartridge/scripts/helpers/CRMProfileHelper");
        var accountHelpers = require("*/cartridge/scripts/account/accountHelpers");
        var preferences = require("*/cartridge/scripts/helpers/preference");
        var JSONHelper = require("*/cartridge/scripts/helpers/json");
        var Enums = require("*/cartridge/scripts/helpers/enum");
        var Logger = require("dw/system/Logger");
        var profileLog = Logger.getLogger("PTJE-2684", "PTJE-2684");
        var activeBrandID = brandHelper.getActiveBrandId();

        var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
        seoHelper.getSeoPageTitle(req.pageMetaData, "login.show");

        var brandurl = preferences.getValue("CRMExternalLinkUrls");
        var app = JSONHelper.parse(brandurl);
        var baseURL = app[activeBrandID] || null;
        var sourceApp = !empty(req.querystring.sourceApp) ? req.querystring.sourceApp : null;
        var action = req.querystring.action === "crm_upgrade" ? "crm_upgrade" : null;
        if (!empty(sourceApp)) {
            var sourceAppMapping = {
                nativeAppLogin: "nativeRedirectLink",
                crmLogin: "crmRedirectLink",
                lineAppLogin: "crmRedirectLink"
            };

            if (sourceAppMapping[sourceApp]) {
                session.custom.nativeURL = baseURL[sourceAppMapping[sourceApp]];
                session.custom.sourceApp = sourceApp;
            }
        } else if (empty(action)) {
            session.custom.nativeURL = null;
        }

        var target = req.querystring.rurl || 1;

        var userName = "";
        var actionUrl = URLUtils.url("Account-Login", "rurl", target);
        var createAccountUrl = URLUtils.url("Account-SubmitRegistration", "rurl", target, "mlink", "JP_REGISTER_NEW","sourceApp", session.custom.sourceApp).relative().toString();
        var continueLoginUrl = !empty(reentryRedirectUrls[target]) ? reentryRedirectUrls[target] : "Login-Show";
        var navTabValue = req.querystring.action;
        var profileDeactivated =  req.querystring.profileDeactivated;

        if (req.currentCustomer.credentials) {
            userName = req.currentCustomer.credentials.username;
        }


        var breadcrumbs = [
            {
                htmlValue: Resource.msg("global.home", "common", null),
                url: URLUtils.home().toString()
            }
        ];

        var profileForm = server.forms.getForm("profile");
        var registrationForm = server.forms.getForm("registration");
        var accountModel = accountHelpers.getAccountModel(req);
        if (accountModel && accountModel.profile && empty(accountModel.profile.dateOfBirth)) {
            var customerNo = customer.profile && customer.profile.customerNo ? customer.profile.customerNo : ""
            profileLog.info("dateOfBirth is empty for profile: " + customerNo);
        }
        if(!empty(accountModel && accountModel.profile && accountModel.profile.firstNameKatakana && accountModel.profile.lastNameKatakana)) {
            registrationForm.customer.firstnameKana.value = accountModel.profile.firstNameKatakana;
            registrationForm.customer.lastnameKana.value = accountModel.profile.lastNameKatakana;
            registrationForm.customer.birthday.value = accountModel.profile.dateOfBirth;
            registrationForm.customer.gender.options.forEach(function (gender) {
            if (gender.value === accountModel.profile.gender) {
                    gender.checked = true;
                    registrationForm.customer.gender.selectedOption = gender;
                }
            });
        };

        session.custom.oauthRedirect = req.querystring.rurl || URLUtils.url("Account-Show", "sign_in", true).toString();

        if (navTabValue === "failure") {
            if (req.currentCustomer.raw && req.currentCustomer.raw.authenticated) {
                session.custom.login_url = URLUtils.url("Account-Show").toString();
            }
        } else {
            var clicks = session.getClickStream().getClicks();
            var url;
            for (var i = clicks.length -1; i >= 0; i--) {
                var pipelineName = clicks[i].pipelineName;
                if (pipelineName == "Product-Show") {
                    url = clicks[i].url;
                    break;
                } else if (pipelineName == "Search-Show") {
                    url = clicks[i].url;
                    break;
                } else if (pipelineName == "Cart-Show") {
                    url = clicks[i].url;
                    break;
                } else if (pipelineName == "Checkout-Begin") {
                    url = clicks[i].url;
                    break;
                } else if (pipelineName == "Home-Show" || pipelineName == "Default-Start") {
                    url = clicks[i].url;
                    break;
                }
            }
            var redirectUrl = url ? url : "";

            if (!empty(redirectUrl)) {
                session.custom.login_url = redirectUrl;
            }
        }

        var externalCRMLinks = CRMProfileHelper.getExternalLinks();
        
        var AuthServerHelper = require("*/cartridge/scripts/helpers/AuthServerHelper");
        var cdpAuthEnabled = AuthServerHelper.isEnabled();
        var LlsiAuthState = cdpAuthEnabled ? AuthServerHelper.getLlsiState() : null;
        
        res.render("/account/login", {
            navTabValue: navTabValue || "login",
            userName: userName,
            actionUrl: actionUrl,
            profileForm: profileForm,
            registrationForm: registrationForm,
            breadcrumbs: breadcrumbs,
            oAuthReentryEndpoint: 1,
            continueLoginUrl: URLUtils.https(continueLoginUrl),
            createAccountUrl: createAccountUrl,
            profileDeactivated: profileDeactivated,
            marketingBannerContentID: marketingBannerContentID,
            privacyPolicyUrl : preferenceHelper.getValueFromBrandSpecificJson("privacyPolicyUrl"),
            termsUrl: preferenceHelper.getValueFromBrandSpecificJson("termsUrl"),
            redirectUrl : redirectUrl,
            loginMembershipContent: brandHelper.getContentId("login-membership-account"),
            informationBannerAsset : brandHelper.getContentId("information-announcement"),
            isCRMEnabled: preferenceHelper.getBrandValueFromJson("isCRMEnabled"),
            crmProfileUpgrade: req.querystring.upgrade_profile == "true",
            membershipTermsGap: externalCRMLinks.membershipTermsGAP,
            membershipTermsBr: externalCRMLinks.membershipTermsBR,
            integrationUrl: URLUtils.url("Login-CRMLogin"),
            sourceApp: sourceApp,
            linkRedirectUrl: session.custom.nativeURL || null,
            cdpAuthEnabled: cdpAuthEnabled,
            cdpLlsiState: LlsiAuthState
        });

        next();
    }
);

/**
 * Login-OAuthLoginInclude : This endpoint invokes the External OAuth Providers Login
 * @name Base/Login-OAuthLoginInclude
 * @function
 * @memberof Login
 * @param {middleware} - server.middleware.https
 * @param {middleware} - consentTracking.consent
 * @param {querystringparameter} - oauthProvider - ID of the OAuth Provider. e.g. Facebook, Google
 * @param {category} - sensitive
 * @param {redirect} - External OAuth provider iframe
 * @param {serverfunction} - get
 */
server.get("OAuthLoginInclude", server.middleware.https, consentTracking.consent, function (req, res, next) {
    var Resource = require("dw/web/Resource");
    var brandHelper = require("*/cartridge/scripts/helpers/brand");
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var showMyDeviceCheckboxEnable = preferences.getValue("showMyDeviceCheckbox");
    
    var oauthProvider = req.querystring.oauthProvider;

    if (!empty(oauthProvider)) {
        req.session.privacyCache.set("oauthProvider", oauthProvider); // sets the OAuth provider ID to session.
        var result = AuthHelper.initiateOAuthLogin(oauthProvider); // builds the external OAuth login url

        if (result) { // checks if external login iframe url available and renders iframe.
            var activeBrandID = brandHelper.getActiveBrandId() || Resource.msg("global.brand.gap", "common", null);
            var checkBoxEnable = showMyDeviceCheckboxEnable === true ? "&llsi=on" : "";

            result.location = result.location + "&brand=" + activeBrandID + checkBoxEnable;

            res.redirect(result.location);

            return next();
        }
    }

    // renders error page if no OAuth provider ID present in request or iframe url not found.
    res.render("/error", {
        message: Resource.msg("error.oauth.login.failure", "login", null)
    });

    return next();
});

/**
 * Login-OAuthReentryPost : This endpoint is called by the GAP OAuth Login Provider (ping)
 * @name Base/Login-OAuthReentryPost
 * @function
 * If the user has been authenticated by the external provider and the provider returns an authentication code,
 * @memberof Login
 * @param {middleware} - server.middleware.https
 * @param {middleware} - consentTracking.consent
 * @param {querystringparameter} - code - given by OAuth provider
 * @param {querystringparameter} - state - given by OAuth provider
 * @param {renders} - isml only if there is a error
 * @param {serverfunction} - post
 */
server.post("OAuthReentryPost", server.middleware.https, consentTracking.consent, function (req, res, next) {
    var URLUtils = require("dw/web/URLUtils");
    var CustomerMgr = require("dw/customer/CustomerMgr");
    var Transaction = require("dw/system/Transaction");
    var Resource = require("dw/web/Resource");
    var Logger = require("dw/system/Logger").getLogger("CustomerProfile", "OAuth");
    var oAuthRedirectEndpoints = require("*/cartridge/config/oAuthRenentryRedirectEndpoints");
    var CRMProfileHelper = require("*/cartridge/scripts/helpers/CRMProfileHelper");
    var auth = require("*/cartridge/scripts/login/auth");
    var LLSILogger = require("dw/system/Logger").getLogger("LLSISession", "OAuth");

    // script modules
    var JSONHelper = require("*/cartridge/scripts/helpers/json");
    var Enums = require("*/cartridge/scripts/helpers/enum");

    var destination = session.custom.oauthRedirect;

    Object.keys(oAuthRedirectEndpoints).forEach(function (id) {
        if (destination == oAuthRedirectEndpoints[id]) {
            destination = URLUtils.url(destination).toString();
        }
    });

    var userInfo, oauthProviderID, externalProfile, userID;
    var oauthProvider = Enums.OAuthProviders.GAP_REG_USER_AUTHENTICATION;

    try {
        // final OAuth call, this internally calls the token and profile API to get the access token and customer profile.
        var finalizeOAuthLoginResult = AuthHelper.finalizeOAuthLogin(oauthProvider);
        var user_Type = JSONHelper.parse(session.privacy.auth);
        if (user_Type.userType2 && user_Type.userType2 === "challenged" && user_Type.piSriValue) {
            var piSriValue = user_Type.piSriValue;
            var revokeResponse = auth.revokeLLSISession(piSriValue);
            if (revokeResponse.error) {
                // Log the error
                LLSILogger.error("Failed to revoke LLSI session: " + revokeResponse.error);
            }
        }
        var enableDNSSConentObject = preferenceHelper.getValue("enableDNSSConentObject");
        var ConsentDataObj = {};
        if (finalizeOAuthLoginResult) {
            userInfo = finalizeOAuthLoginResult.userInfoResponse.userInfo;
            oauthProviderID = finalizeOAuthLoginResult.accessTokenResponse.oauthProviderId;
            externalProfile = userInfo ? JSONHelper.parse(userInfo) : {};
            userID = externalProfile.id || externalProfile.externalCustomerId;

            if (enableDNSSConentObject) {
                var timestamp = Math.round(new Date().getTime()/1000);
                // jwt data
                var header = {"alg": "RS256", "typ": "JWT"};
                var payload = {
                    "sub": userID,
                    "name": externalProfile.firstName, 
                    "iat": timestamp
                };
                // Generate JWT
                var token  = CRMProfileHelper.generateJWT(header, payload);
                var ConsentDataObj = { 
                    dataSubjectParams: 
                    { 
                        id: userID,
                        isAnonymous: false,
                        token : token 
                    }
                };
            }     
        }

        // checks if any of the following information not available/missing from the final auth call and renders the iframe
        //      1. OAuth Provider ID
        //      2. Customer Profile (UserInfo)
        //      3. User ID (external customer ID)
        if (!oauthProviderID || empty(externalProfile) || !userID) {
            res.redirect(URLUtils.url("Login-OAuthLoginInclude", "oauthProvider", oauthProvider));

            return next();
        }

        // Checks if the customer profile is active or not
        // If the customer profile is inactive, renders login page with error
        if (externalProfile && !externalProfile.active) {
            destination = URLUtils.url("Login-Show", "profileDeactivated", !externalProfile.active).toString();

            // renders failure page after login fails due to inactive profile
            res.render("/login/failure", {
                message: Resource.msg("error.oauth.login.failure", "login", null),
                destination: destination
            });

            return next();
        }

        // retrieves the customer profile from sfcc database
        var authenticatedCustomerProfile = CustomerMgr.getExternallyAuthenticatedCustomerProfile(
            oauthProviderID,
            userID
        );

        // checks if customer profile exists in sfcc and create a one if not found
        if (!authenticatedCustomerProfile) {
            // Create new profile
            Transaction.wrap(function () {
                var newCustomer = CustomerMgr.createExternallyAuthenticatedCustomer(
                    oauthProviderID,
                    userID
                );

                authenticatedCustomerProfile = newCustomer.getProfile();
                var firstName, lastName, email;

                // Google comes with a 'name' property that holds first and last name.
                if (typeof externalProfile.name === "object") {
                    firstName = externalProfile.name.givenName;
                    lastName = externalProfile.name.familyName;
                } else {
                    // The other providers use one of these, GitHub has just a 'name'.
                    firstName = externalProfile["first-name"]
                        || externalProfile.firstName
                        || externalProfile.name;

                    lastName = externalProfile["last-name"]
                        || externalProfile.lastName
                        || externalProfile.name;
                }

                email = externalProfile.emailAddress || externalProfile.email;

                if (!email) {
                    var emails = externalProfile.emails;

                    if (emails && emails.length) {
                        email = externalProfile.emails[0].value;
                    }
                }

                authenticatedCustomerProfile.setFirstName(firstName);
                authenticatedCustomerProfile.setLastName(lastName);
                authenticatedCustomerProfile.setEmail(email);
            });
        }

        var credentials = authenticatedCustomerProfile.getCredentials();

        // checks if customer profile enabled and authenticate the customer externally
        if (credentials.isEnabled()) {
            Transaction.wrap(function () {
                CustomerMgr.loginExternallyAuthenticatedCustomer(oauthProviderID, userID, false);
            });

            req.session.privacyCache.set("CRMProfileDeactivated", false);

            if (preferenceHelper.getBrandValueFromJson("isCRMEnabled")
                && !authenticatedCustomerProfile.custom.isCRMCustomer) {
                var profileHelper = require("*/cartridge/scripts/helpers/profile");
                var CRMProfile = profileHelper.getCRMProfileData(userID, false);


                Transaction.wrap(function () {
                    authenticatedCustomerProfile.custom.isCRMCustomer = !CRMProfile.empty && CRMProfile.active;
                    req.session.privacyCache.set("CRMProfileDeactivated", !CRMProfile.empty && !CRMProfile.active);
                });
            }

            if (preferenceHelper.getBrandValueFromJson("isCRMEnabled")
                && !authenticatedCustomerProfile.custom.isCRMCustomer
                && !req.session.privacyCache.get("CRMProfileDeactivated")
                && !authenticatedCustomerProfile.custom.doNotRemindCRMUpgrade) {
                var registrationForm = server.forms.getForm("registration");
                registrationForm.customer.email.value = authenticatedCustomerProfile.getEmail();
                registrationForm.customer.firstname.value = authenticatedCustomerProfile.getFirstName();
                registrationForm.customer.lastname.value = authenticatedCustomerProfile.getLastName();
                registrationForm.customer.address.postalCode.value = externalProfile.zipCode;

                destination = URLUtils.url("Login-Show", "action", "crm_upgrade", "sign_in", "true").toString();
            }

            req.session.privacyCache.set("isGuestCheckout", false);

            // Sync receive_reward_brands from CRM to Marigold if missing
            var authResponse = marigold.getOAuthMarigoldAPI();
            if (authResponse && authResponse.access_token) {
                var marigoldAccount = marigold.createMarigoldMemberSSO(null, userID, authResponse.access_token);
                if (marigoldAccount && marigoldAccount.data) {
                    var marigoldProfileRes = marigold.getMemberProfile(marigoldAccount.data.access_token);
                    var rewardsBrandsValue = marigoldProfileRes.data.receive_reward_brands;
                    if (empty(rewardsBrandsValue)) {
                        var crmProfileData = CRMProfileHelper.getCustomerProfile(userID, false);
                        var crmProfileDataResponse = crmProfileData.error == null && crmProfileData.response ?
                            JSONHelper.parse(crmProfileData.response) : null;
                        var profileData = crmProfileDataResponse != null && crmProfileDataResponse.message ? crmProfileDataResponse.message : null;
                        if (profileData && profileData.receiveRewardBrands) {
                            var rewardsBrandsArray = profileData.receiveRewardBrands;
                            var rewardsBrandsValueArray = [];
                            for (var i = 0; i < rewardsBrandsArray.length; i++) {
                                rewardsBrandsValueArray.push(rewardsBrandsArray[i]);
                            }
                            rewardsBrandsValue = rewardsBrandsValueArray.join(",");
                            var profileDataObject = {
                                customer: {
                                    brandpreference: rewardsBrandsValue
                                }
                            };

                            var profileUpdateResponse = marigold.updateProfile(profileDataObject, marigoldAccount.data.access_token);
                            if (profileUpdateResponse.error) {
                                Logger.error("Failed to update Marigold profile: {0}", JSON.stringify(profileUpdateResponse));
                            }
                        }
                    }
                }
            }

            // renders success page after login successfully
            res.render("/login/success", {
                message: Resource.msg("login.success", "login", null),
                destination: destination,
                ConsentDataObj: ConsentDataObj
            });

            return next();
        }

    } catch (error) {
        Logger.error(error);
    }

    // renders error page if sfcc customer account not created or authentication failed
    res.render("/error", {
        message: Resource.msg("error.oauth.login.failure", "login", null)
    });

    return next();
});

/**
 * Login-OAuthGuestReentry : This endpoint is called by the GAP Guest Login Provider (ping)
 * @name Base/Login-OAuthGuestReentry
 * @function
 * If the user has been authenticated by the external provider and the provider returns an authentication code,
 * @memberof Login
 * @param {middleware} - server.middleware.https
 * @param {middleware} - consentTracking.consent
 * @param {querystringparameter} - code - given by OAuth provider
 * @param {querystringparameter} - state - given by OAuth provider
 * @param {renders} - isml only if there is a error
 * @param {serverfunction} - post
 */
server.post("OAuthGuestReentry", function (req, res, next) {
    var URLUtils = require("dw/web/URLUtils");
    var Resource = require("dw/web/Resource");
    var Transaction = require("dw/system/Transaction");
    var BasketMgr = require("dw/order/BasketMgr");
    var Logger = require("dw/system/Logger").getLogger("CustomerProfile", "OAuth");

    // script modules
    var Enums = require("*/cartridge/scripts/helpers/enum");

    // Guest OAuth Provider
    var oauthProvider = Enums.OAuthProviders.GAP_GUEST_USER_AUTHENTICATION;

    try {
        // final OAuth call for guest checkout flow, this internally calls the token endpoint and returns the access token.
        var loginResult = AuthHelper.finalizeOAuthLogin(oauthProvider);

        // checks if any of the following information not available/missing from the final auth call and renders the iframe
        //      1. Access Token
        //      2. User ID (external customer ID)
        //      3. Email ID
        if (empty(loginResult) || empty(loginResult.accessTokenResponse) || empty(loginResult.accessTokenResponse.customerEmail)
            || empty(loginResult.accessTokenResponse.customerID) || empty(loginResult.accessTokenResponse.access_token)) {

            res.redirect(URLUtils.url("Login-OAuthLoginInclude", "oauthProvider", oauthProvider));

            return next();
        }

        // Current active basket
        var basket = BasketMgr.getCurrentBasket();
        var customerEmail = loginResult.accessTokenResponse.customerEmail;

        if (basket) {
            // sets the guest customer email to the basket
            Transaction.wrap(function () {
                basket.setCustomerEmail(customerEmail);
            });

            // Flags the current session as guest checkout
            req.session.privacyCache.set("isGuestCheckout", true);

            // renders success page after login successfully
            res.render("/login/success", {
                message: Resource.msg("login.success", "login", null)
            });

            return next();
        }
    } catch (error) {
        Logger.error(error);
    }

    // renders error page if guest login failed or no active basket found for the current session
    res.render("/error", {
        message: Resource.msg("error.oauth.login.failure", "login", null)
    });

    return next();
});

/**
 * Login-OAuthAnonyReentry : This endpoint is called by the GAP Anonymous page Provider (ping)
 * @name Base/Login-OAuthAnonyReentry
 * @function
 * If the user has been authenticated by the external provider and the provider returns an authentication code,
 * @memberof Login
 * @param {middleware} - server.middleware.https
 * @param {middleware} - consentTracking.consent
 * @param {querystringparameter} - code - given by OAuth provider
 * @param {querystringparameter} - state - given by OAuth provider
 * @param {renders} - isml only if there is a error
 * @param {serverfunction} - post
 */
server.post("OAuthAnonyReentry", function (req, res, next) {
    var URLUtils = require("dw/web/URLUtils");

    // This is a dummy end point, to address mandatory param redirect_uri for gap anonymous oAuth call
    // We are not using this end point on storefront at the moment.
    // If needed this can be leveraged in the future based on requirement for Anonymous oAuth
    res.redirect(URLUtils.url("Account-Show"));

    return next();
});

/**
 * Login-Logout : This endpoint is called by the GAP Login Provider to Logout (ping)
 * @name Base/Login-Logout
 * @function
 * If the user try to logout then its access token is revoked and logged out successfully
 * @memberof Login
 * @param {serverfunction} - post
 */
server.replace("Logout", function (req, res, next) {
    var CustomerMgr = require("dw/customer/CustomerMgr");
    var auth = require("*/cartridge/scripts/login/auth");
    var brandHelper = require("*/cartridge/scripts/helpers/brand");
    var JSONHelper = require("*/cartridge/scripts/helpers/json");
    var Logger = require("dw/system/Logger").getLogger("LLSISession", "OAuth");
    var cookieUtil = require("*/cartridge/scripts/helpers/cookieUtils");
    var Site = require("dw/system/Site");

    var cookieDomain = Site.getCurrent().getCustomPreferenceValue("cookieDomain");
    var AuthServerHelper = require("*/cartridge/scripts/helpers/AuthServerHelper");
    
    if (AuthServerHelper.isEnabled()) {
        var revokeResponse = AuthServerHelper.revokeToken();

        if (revokeResponse && revokeResponse.error) {
            Logger.error("Failed to revoke Auth Server token");
        }

        var sessionTokenCookie = cookieUtil.getCookie("session_token");
        if (sessionTokenCookie) {
            cookieUtil.deleteCookie(
                sessionTokenCookie,
                "/",
                sessionTokenCookie.domain ? sessionTokenCookie.domain : cookieDomain
            );
        }

        var camIdCookie = cookieUtil.getCookie("cam_id");
        if (camIdCookie) {
            cookieUtil.deleteCookie(
                camIdCookie,
                "/",
                camIdCookie.domain ? camIdCookie.domain : cookieDomain
            );
        }
    } else {
        // For non Auth Server flow, revoke LLSI session and delete sri cookie on logout    
        var pi_Sri = JSONHelper.parse(session.privacy.auth); 
        if (!empty(pi_Sri)) {
            var piSriValue = pi_Sri.piSriValue;
            var revokeResponse = auth.revokeLLSISession(piSriValue);
            if (revokeResponse.error) {
                // Log the error
                Logger.error("Failed to revoke LLSI session: " + revokeResponse.error);
            }
            var sriCookie = cookieUtil.getCookie("sricookie");
            if (sriCookie) {
                var sriCookiePath = "/";
                var sriCookieDomain = sriCookie.domain ? sriCookie.domain : cookieDomain;
                cookieUtil.deleteCookie(sriCookie, sriCookiePath, sriCookieDomain);
            }
        } else {
            Logger.error("pi_Sri missing");
        }
        //Post request is send to invalidate/expire the access token
        auth.revokeAccessToken();
    }
    var cookie = cookieUtil.getCookie("tmxSessionID");
    if (cookie) {
        var path = cookie.path ? cookie.path : "/";
        var domain = cookie.domain ? cookie.domain : cookieDomain;
        cookieUtil.deleteCookie(cookie, path, domain);
    }
   
    CustomerMgr.logoutCustomer(false);

    res.redirect(brandHelper.getBrandSpecificURL("Home-Show"));

    return next();
});

/**
 * Login-CRMLogin : This endpoint is redirecting the customer to external CRM Login page
 * @name Base/Login-CRMLogin
 * @memberof Login
 * @param {serverfunction} - get
 */
server.get("CRMLogin", function (req, res, next) {
    var brandHelper = require("*/cartridge/scripts/helpers/brand");
    var CRMProfileHelper = require("*/cartridge/scripts/helpers/CRMProfileHelper");

    var externalLinks = CRMProfileHelper.getExternalLinks();
    var urlParams = [];

    switch (req.querystring.returnTo) {
        case "upgradeSuccess":
            urlParams = ["Login-Show", "action", "success", "upgrade_profile", true, "rurl", 1];
            break;

        case "profileInfo":
            urlParams = ["Account-Show", "upgrade", "success"];
            break;

        default:
            urlParams = ["Login-Show"];
            break;
    }

    res.redirect((externalLinks.integrationsUrl || "") + "?redirect=" +
        brandHelper.getBrandSpecificURL.apply(null, urlParams).abs().toString());

    return next();
});

server.get("LlsiAuthState", server.middleware.https, function (req, res, next) {
    var AuthServerHelper = require("*/cartridge/scripts/helpers/AuthServerHelper");

    var stateResponse = AuthServerHelper.getLlsiState();

    res.json({
        success: !stateResponse.error,
        state: stateResponse.state || "SUBMIT_IDENTIFIER",
        interactionId: stateResponse.interaction_id || "",
        userEmail: stateResponse.user_email || "",
        externalCustomerId: stateResponse.external_customer_id || ""
    });

    return next();
});

module.exports = server.exports();
