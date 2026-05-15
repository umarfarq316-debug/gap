"use strict";
/*global request*/

//API Includes
var URLUtils = require("dw/web/URLUtils");
var Resource = require("dw/web/Resource");
var Encoding = require("dw/crypto/Encoding");
var Bytes = require("dw/util/Bytes");
var Logger = require("dw/system/Logger").getLogger("CustomerProfile", "OAuth");

//script module includes
var preferences = require("*/cartridge/scripts/helpers/preference");
var JSONHelper = require("*/cartridge/scripts/helpers/json");
var sessionHelper = require("*/cartridge/scripts/helpers/sessionHelper");
var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
var ApiConstants = require("*/cartridge/scripts/APIConstants");
var Enums = require("*/cartridge/scripts/helpers/enum");
var BrandHelper = require("*/cartridge/scripts/helpers/brand");
var cookieUtils = require("*/cartridge/scripts/helpers/cookieUtils");

var activeBrandID = BrandHelper.getActiveBrandId();
var marketCode = preferences.getValue("countryCode").value;
var brandCodeMap = JSONHelper.parse(preferences.getValue("brandCodeMap"));
var brandCode = brandCodeMap && brandCodeMap[activeBrandID] ? brandCodeMap[activeBrandID] : Enums.Brand.BRAND_CODE_DEFAULT;

module.exports = {
    /**
     * Creates iframe url and manipulates it by appending standard query string and remove the client id based on the site config
     * @param {String} oauthProvider
     * @returns {Object}
     */
    initiateOAuthLogin:function (oauthProvider) {
        try {
            var oauthLoginFlowMgr = require("dw/customer/oauth/OAuthLoginFlowMgr");

            var result = oauthLoginFlowMgr.initiateOAuthLogin(oauthProvider);

            if (result && result.location) {
                var newLocation = result.location;

                if (preferences.getValue("removeClientIDFromOauthURL")
                    && oauthProvider == Enums.OAuthProviders.GAP_REG_USER_AUTHENTICATION) {
                    newLocation = newLocation.replace("client_id=" + preferences.getValue("gapApigeeApiKey"), "");
                }

                if (preferences.getValue("removeClientIDFromGuestOauthURL")
                    && oauthProvider == Enums.OAuthProviders.GAP_GUEST_USER_AUTHENTICATION) {
                    newLocation = newLocation.replace("client_id=" + preferences.getValue("gapApigeeGuestApiKey"), "");
                }

                if (preferences.getValue("removeClientIDFromAnonymousOauthURL")
                    && oauthProvider == Enums.OAuthProviders.GAP_ANONYMOUS_USER_AUTHENTICATION) {
                    newLocation = newLocation.replace("client_id=" + preferences.getValue("GapAnonymousAuthentication"), "");
                }

                return {
                    location: newLocation + "&response_mode=form_post"
                };
            }

            return null;
        } catch (error) {
            Logger.error(error);

            return null;
        }
    },
    /**
     *  This method calls the token service with the authentication code and gets the access token and refresh token.
     *  the refresh token will be stored in session and later will be used to access Customer Profile API.
     *
     * @param {String} oauthProvider
     * @returns {Object} access token and userInfo object
    */
    finalizeOAuthLogin: function (oauthProvider) {
        // Get an access token and fail, if none is provided
        var tokenResponse = this.obtainAccessToken(oauthProvider);

        if (tokenResponse.error || empty(tokenResponse.response)) {
            return null;
        }

        try {
            // Parse the response
            var response = tokenResponse.parseJSON();
            response.oauthProviderId = oauthProvider;

            // Persist the access and refresh tokens in the session for use by other
            var authObject = this.setAccessToken(response);
            response.customerID = authObject.externalCustomerID;
            response.customerEmail = authObject.customerEmail;

            var userInfoResponse = {};
            if (empty(authObject.customerEmail) || oauthProvider == Enums.OAuthProviders.GAP_REG_USER_AUTHENTICATION) {
                // User info data
                var userInfo = {};

                if (!empty(session.privacy.memberID)) {
                    var CRMProfileHelper = require("*/cartridge/scripts/helpers/CRMProfileHelper.js");
                    userInfo = CRMProfileHelper.getCustomerProfile(session.privacy.memberID);
                } else {
                    userInfoResponse = this.obtainUserInfo(authObject.externalCustomerID, response.access_token);
                    userInfo = userInfoResponse.userInfo ? JSONHelper.parse(userInfoResponse.userInfo) : {};
                }

                session.privacy.profileInfo = sessionHelper.createSessionCustomCacheObj(userInfo);
                cookieUtils.setSriCookie(authObject.piSriValue);
            }

            return {
                accessTokenResponse : response,
                userInfoResponse : userInfoResponse
            };
        } catch (error) {
            Logger.error(error);

            return null;
        }
    },

    /**
     * Obtains the OAuth access token from the OAuth provider using the authentication code.
     *
     * @param {string} code The authorization code to use.
     * @param {string} redirectUri The redirect URI to use.
     * @return {Object} The access token response from the OAuth provider.
     */
    obtainAccessToken:  function (oauthProvider) {
        try {
            var authenticationCode = request.httpParameterMap.code.stringValue;

            if (empty(authenticationCode)) {
                Logger.error(Resource.msg("error.login.authcode.missing", "account", null));
                return { error: true };
            }

            var redirectAction = oauthProvider == Enums.OAuthProviders.GAP_GUEST_USER_AUTHENTICATION ? "Login-OAuthGuestReentry" : "Login-OAuthReentryPost";

            return this.getOAuthTokenRequest(oauthProvider).send({
                body: {
                    code: request.httpParameterMap.code.stringValue,
                    grant_type: ApiConstants.OAUTH_TOKEN_GRANT_TYPE,
                    redirect_uri: URLUtils.https(redirectAction).toString()
                }
            });
        } catch (error) {
            Logger.error(error);

            return { error: true };
        }
    },
    /**
     * Obtains the Anonymous OAuth access token from the OAuth provider using the authentication code.
     *
     * @param {string} code The authorization code to use.
     * @param {string} redirectUri The redirect URI to use.
     * @return {Object} The access token response from the OAuth provider.
     */
    obtainAnonymousAccessToken:  function (oauthProvider) {
        var accessToken = "";
        var authObj = session.privacy.anonymous_auth ? JSONHelper.parse(session.privacy.anonymous_auth) : {};
        var currentTime = Math.floor((new Date().getTime()) / 1000);
        try {

            //checks if the access token is available and has not expired
            if (!empty(authObj) && currentTime <= authObj.expiryTime) {
                accessToken = authObj.accessToken;
            } else {
                var responseObj =  this.getOAuthTokenRequest(oauthProvider).send({
                    body: {
                        code: this.getOAuthAnonymousCode(),
                        grant_type: ApiConstants.OAUTH_TOKEN_GRANT_TYPE,
                        redirect_uri: request.httpPath ? URLUtils.https("Login-OAuthAnonyReentry").toString() : preferences.getValue("OAuthAnony_redirecturi"),
                    }
                });
                if (responseObj && responseObj.response) {
                    accessToken = JSONHelper.parse(responseObj.response).access_token;
                    this.setAnonymousAccessToken(JSONHelper.parse(responseObj.response));
                }
            }
            return accessToken;
        } catch (error) {
            Logger.error(error);

            return { error: true };
        }
    },

    /**
     * Stores the Anonymous access token to the session.
     *
     * @param {Object} response The access token response from the Credentials API call.
     */
    setAnonymousAccessToken: function (response) {
        var authObj = session.privacy.anonymous_auth ? JSONHelper.parse(session.privacy.anonymous_auth) : {};

        authObj.accessToken = response.access_token;
        authObj.refreshToken = response.refresh_token;
        authObj.expiryTime = Math.floor((new Date().getTime()) / 1000) + response.expires_in;

        // sets the auth object to the session so that it can be used by other scripts.
        session.privacy.anonymous_auth = JSONHelper.stringify(authObj);
    },

    /**
    * Creates the OAuth Anonymous code request object.
     *
     * @returns {String} OAuth Anonymous code
     */
    getOAuthAnonymousCode: function () {
        var accessToken = "";
        var UrlsHelper = require("*/cartridge/scripts/helpers/url.js");
        var queryParams = {
            client_id: preferences.getValue("gapApigeeAnonymousApiKey"),
            redirect_uri: request.httpPath ? URLUtils.https("Login-OAuthAnonyReentry").toString() : preferences.getValue("OAuthAnony_redirecturi"),
            response_type: "code",
            scope: "openid profile",
            response_mode: "form_post"
        };
        var path = UrlsHelper.appendParams(ApiConstants.CUSTOMER_ANONYMOUS_TOKEN_ENDPOINT, queryParams);
        var responseObj = GapServicesManager.get(ApiConstants.OAUTH_TOKEN_SERVICE)
            .setPath(path)
            .setHeaders({
                "unknownShopperId": session.sessionID
            })
            .send({});

        if (responseObj.response) {
            //Extract anonymous access code from the html response
            accessToken = (responseObj.response).match(/value=.*"/)[0].replace(/value=|"/g, "");
        }
        return accessToken;
    },

    /**
     * Obtains the new access token and extending the validity of token by refreshing the existing token.
     *
     * @param {String} authObj.refreshToken The current access token.
     * @returns {Object} JSON object containing the new access token.
     */
    obtainRefreshToken: function (authObj) {
        try {
            // check if current session is guest checkout and determines the OAuth provider
            var isGuestCustomer = session.privacy.isGuestCheckout;

            var oAuthProvider = isGuestCustomer ? Enums.OAuthProviders.GAP_GUEST_USER_AUTHENTICATION : Enums.OAuthProviders.GAP_REG_USER_AUTHENTICATION;
            var redirectAction = isGuestCustomer ? "Login-OAuthGuestReentry" : "Login-OAuthReentryPost";

            return this.getOAuthTokenRequest(oAuthProvider)
                .send({
                    body: {
                        refresh_token: authObj.refreshToken,
                        grant_type: ApiConstants.OAUTH_REFRESH_TOKEN_GRANT_TYPE,
                        redirect_uri: URLUtils.https(redirectAction).toString()
                    }
                })
                .parseJSON();
        } catch (error) {
            Logger.error(error);

            return {};
        }
    },

    /**
     * Obtains the user info from the OAuth provider.
     *
     * @param {string} externalCustomerID external customer ID.
     * @param {string} accessToken The access token to use.
     * @return {Object} The user info response from the OAuth provider.
     */
    obtainUserInfo: function (externalCustomerID, accessToken) {
        try {
            var profileServiceHeaders = JSONHelper.parse(preferences.getValue("profileServiceHeaders"));

            var headers = {
                "Authorization": "Bearer " + accessToken,
                "Content-Type": ApiConstants.CONTENT_TYPE_JSON
            };

            if (profileServiceHeaders && profileServiceHeaders.appName) {
                headers["X-App-Name"] = profileServiceHeaders.appName;
            }

            if (profileServiceHeaders && profileServiceHeaders.apiVersion) {
                headers["X-Profile-Api-Version"] = profileServiceHeaders.apiVersion;
            }

            var service = GapServicesManager.get(ApiConstants.OAUTH_USER_INFO_SERVICE)
                .setPath("/" + externalCustomerID)
                .setHeaders(headers)
                .send({});

            return {
                userInfo : service.error == null ? service.response : null
            };
        } catch (error) {
            Logger.error(error);

            return {
                userInfo : null
            };
        }
    },

    /**
     * Gets the stored OAuth access token from the session privacy cache,
     * Calls the credential endpoint to refresh the token if it has expired.
     *
     * @returns {Object} The OAuth access token response from the Credentials API call.
     */
    getOAuthAccessToken: function () {
        var authObj = session.privacy.auth ? JSONHelper.parse(session.privacy.auth) : {};

        if (empty(authObj) || empty(authObj.accessToken)) {
            return null;
        }

        // Current time in seconds
        var currentTime = Math.floor((new Date().getTime()) / 1000);

        //checks if the access token has expired
        if (currentTime >= authObj.expiryTime) {
            var newTokenResponse = this.obtainRefreshToken(authObj);

            if (newTokenResponse.access_token) {
                authObj = this.setAccessToken(newTokenResponse);
            }
        }

        return authObj.accessToken;
    },

    /**
    * Creates the OAuth token request object for the Credentials API call.
     *
     * @returns {Object} The OAuth token request object.
     */
    getOAuthTokenRequest: function (oauthProvider) {
        //preferences
        var oAuthApiKeys = {
            "GapRegUserAuthentication": "gapApigeeApiKey",
            "GapGuestAuthentication": "gapApigeeGuestApiKey",
            "GapAnonymousAuthentication": "gapApigeeAnonymousApiKey"
        };
        var oAuthApiSecrets = {
            "GapRegUserAuthentication": "gapApigeeApiSecret",
            "GapGuestAuthentication": "gapApigeeGuestApiSecret",
            "GapAnonymousAuthentication": "gapApigeeAnonymousApiSecret"
        };
        var apiKey = preferences.getValue(oAuthApiKeys[oauthProvider]);
        var apiSecret = preferences.getValue(oAuthApiSecrets[oauthProvider]);
        var clientCredential = new Bytes(apiKey + ":" + apiSecret);
        // set the headers
        var headers = {
            "Authorization": "Basic " + Encoding.toBase64(clientCredential),
            "Content-Type": ApiConstants.CONTENT_TYPE_URLENCODED,
            "X-commerce-app": ApiConstants.OAUTH_TOKEN_APP_NAME
        };
        // Include True-Client-IP header if available
        var trueClientIp = request.httpHeaders.get(ApiConstants.TRUE_CLINT_IP) || request.getHttpRemoteAddress();
        if (trueClientIp) { 
            headers["X-Forwarded-For"] = trueClientIp;
        }
        return GapServicesManager.post(ApiConstants.OAUTH_TOKEN_SERVICE)
            .setPath(ApiConstants.OAUTH_TOKEN_SERVICE_ENDPOINT)
            .setHeaders(headers);
    },

    /**
     * Stores the access token to the session.
     *
     * @param {Object} response The access token response from the Credentials API call.
     */
    setAccessToken: function (response) {
        var authObj = session.privacy.auth ? JSONHelper.parse(session.privacy.auth) : {};

        authObj.accessToken = response.access_token;
        authObj.refreshToken = response.refresh_token;
        authObj.expiryTime = Math.floor((new Date().getTime()) / 1000) + response.expires_in;

        if (response.id_token) {
            // sets external customer ID.
            var tokenObj = this.parseTokenID(response);
            authObj.externalCustomerID = tokenObj.customerID;

            // Store externalCustomerID separately so it survives auth JSON truncation
            session.privacy.externalCustomerID = tokenObj.customerID;

            if (!empty(tokenObj.customerEmail)) {
                authObj.customerEmail = tokenObj.customerEmail;
            }
            if (tokenObj.pisri) {
                authObj.piSriValue = tokenObj.pisri;
            }
            if (!empty(tokenObj.userType2)) {
                authObj.userType2 = tokenObj.userType2;
            }
        }

        // sets the auth object to the session so that it can be used by other scripts.
        session.privacy.auth = JSONHelper.stringify(authObj);

        return authObj;
    },

    /**
     * Decodes the OAuth token response and retrieves the external customer ID and email (incase of guest user)
     *
     * @param {Object} response
     * @returns {Object} external customer ID
     */
    parseTokenID: function (response) {
        try {
            // Token ID is a base64 encoded string.
            var tokenID = Encoding.fromBase64(response.id_token).toString();
            var jsonChunks = tokenID.split("}");
            var customerID = "";
            var customerEmail = "";
            var pisri = "";
            var userType2 = "";

            // The decoded string is split into chunks, each chunk is a JSON object.
            for (var chunk of jsonChunks) {
                var obj = JSONHelper.parse(chunk + "}");

                // Gets the external customer ID from the "sub/ssub" property.
                if (obj && obj.sub) {
                    // if customer is anonymous or guest
                    if (obj.auth_mode == "Anonymous") {
                        customerEmail = obj.sub;
                        customerID = obj.ssub;
                        break;
                    }

                    customerID = obj.sub;

                    if (obj["pi.sri"]) {
                        pisri = obj["pi.sri"];
                    }

                    if (obj["usertype2"]) {
                        userType2 = obj["usertype2"];
                    }
                        
                    break;
                }
            }

            return {
                customerEmail: customerEmail,
                customerID: customerID,
                pisri: pisri,
                userType2: userType2
            };
        } catch (error) {
            Logger.error(error);

            return "";
        }
    },

    /**
     * Gets the external customer id from the session privacy cache,
     *
     * @returns {String} The external customer id.
     */
    getExternalCustomerID: function () {
        var authObj = session.privacy.auth ? JSONHelper.parse(session.privacy.auth) : {};

        // For the users external ID is stored in session
        if (empty(authObj) || empty(authObj.externalCustomerID)) {
            Logger.error("externalCustomerID not found.");

            return "";
        }

        return authObj.externalCustomerID;
    },

    /**
     * Create customer account in GapTech system
     *
     * @returns {Object} The api response
     */
    createCustomerAccount: function (registrationFormObj) {
        var accountData = this.createAccountRequestObject(registrationFormObj);

        return this.createProfile(accountData);
    },

    /**
     * Create guest account
     *
     * @returns {Object} The api response
     */
    createGuestAccount: function (basket, applePayGuestInfo) {
        var guestInfo = {};
        if (applePayGuestInfo) {
            guestInfo = applePayGuestInfo;
        } else {
            var billingAddress = basket.getBillingAddress();
            guestInfo = {
                emailAddress: basket.getCustomerEmail(),
                firstName: billingAddress ? billingAddress.firstName : basket.defaultShipment.shippingAddress.firstName,
                lastName: billingAddress ? billingAddress.lastName : basket.defaultShipment.shippingAddress.lastName,
                nickname: "",
                registrationBrand: brandCode,
                marketCode: marketCode,
                accountType: Enums.Customer.ACCOUNT_TYPE_GUEST
            };
        }

        return this.createProfile(guestInfo);
    },

    /**
     *
     * @param {*} profileData
     * @returns
     */
    createProfile: function (profileData) {
        var profileServiceHeaders = JSONHelper.parse(preferences.getValue("profileServiceHeaders"));

        var headers = {
            "Content-Type": ApiConstants.CONTENT_TYPE_JSON,
            "Accept": ApiConstants.CONTENT_TYPE_JSON,
            "ApiKey": preferences.getValue("gapApigeeApiKey")
        };

        if (profileServiceHeaders && profileServiceHeaders.appName) {
            headers["X-App-Name"] = profileServiceHeaders.appName;
        }

        if (profileServiceHeaders && profileServiceHeaders.apiVersion) {
            headers["X-Profile-Api-Version"] = profileServiceHeaders.apiVersion;
        }

        var response = GapServicesManager.post(ApiConstants.OAUTH_USER_INFO_SERVICE)
            .setHeaders(headers)
            .send({ body: profileData });

        return response;
    },

    /**
     * Create Request data for account creation api call
     * @param {object} registrationFormObj
     * @returns {object}
     */
    createAccountRequestObject: function (registrationFormObj) {
        return {
            "emailAddress": registrationFormObj.email,
            "password": registrationFormObj.password,
            "title": "",
            "firstName": registrationFormObj.firstName,
            "lastName": registrationFormObj.lastName,
            "gender": registrationFormObj.gender,
            "nickName": "",
            "zipCode": registrationFormObj.postalCode,
            "phoneNumber": registrationFormObj.phoneNumber,
            "phoneType": "",
            "registrationBrand": brandCode,
            "marketCode": marketCode,
            "accountType": Enums.Customer.ACCOUNT_TYPE_WEB,
            "locale": request.locale,
            "active": true,
            "customerProfile": [
                Enums.Customer.PROFILE_TYPE_ECOM
            ],
            "acquiredBy": [],
            "specialCare": false,
            "firstNameKatakana": registrationFormObj.firstNameKatakana,
            "lastNameKatakana": registrationFormObj.lastNameKatakana,
            "dateOfBirth": registrationFormObj.birthDate
        };
    },
    /**
     * Get error field id from error code
     * @param {string} code
     * @returns {string}
     */
    getErrorFieldByCode: function (code) {
        var errorCodes = {
            "0": "email",
            "1": "gender",
            "2": "brand",
            "6": "password",
            "7": "email",
            "49": "firstname",
            "50": "lastname",
            "67": "phone",
            "68": "phone",
            "69": "phone"
        };

        return errorCodes[code];
    },

    //Invalidates the Access Token
    revokeAccessToken: function () {
        var apiKey = preferences.getValue("gapApigeeApiKey");
        var apiSecret = preferences.getValue("gapApigeeApiSecret");
        var clientCredential = new Bytes(apiKey + ":" + apiSecret);
        var accessToken = this.getOAuthAccessToken();

        return GapServicesManager.post(ApiConstants.OAUTH_TOKEN_SERVICE)
            .setPath(ApiConstants.REVOKE_TOKEN_SERVICE_ENDPOINT)
            .setHeaders({
                "Authorization": "Basic " + Encoding.toBase64(clientCredential),
                "Content-Type": ApiConstants.CONTENT_TYPE_URLENCODED,
                "X-commerce-app": ApiConstants.OAUTH_TOKEN_APP_NAME
            })
            .send({
                body: { "token": accessToken }
            });
    },

    revokeLLSISession: function (piSriValue) {
        var accessToken = this.getOAuthAccessToken();        
        try {
            return GapServicesManager.post(ApiConstants.LLSI_SESSION_SERVICE)
                .setPath(ApiConstants.LLSI_SESSION_ENDPOINT)
                .setHeaders({
                    "Authorization": "Bearer " + accessToken,
                    "Content-Type": ApiConstants.CONTENT_TYPE_JSON
                })
                .send({
                    body: {"sri": piSriValue}
                });
        } catch (error) {
            return { 
                success: false, 
                error: error.message
            };
        } 
    }
};
