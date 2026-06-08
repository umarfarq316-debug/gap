"use strict";

/* global session */

var Logger = require("dw/system/Logger").getLogger("AuthServerHelper");

var JSONHelper = require("*/cartridge/scripts/helpers/json");
var preferences = require("*/cartridge/scripts/helpers/preference");
var BrandHelper = require("*/cartridge/scripts/helpers/brand");
var Enums = require("*/cartridge/scripts/helpers/enum");
var APIConstants = require("*/cartridge/scripts/APIConstants");
var cookieUtils = require("*/cartridge/scripts/helpers/cookieUtils");

var AuthServerService = require("*/cartridge/scripts/services/AuthServerService");

function getConfig() {
    var rawConfig = preferences.getValue("authServerConfiguration");

    if (empty(rawConfig)) {
        return {};
    }

    try {
        return JSONHelper.parse(rawConfig) || {};
    } catch (e) {
        Logger.error("Invalid authServerConfiguration JSON: {0}", e.message);
    }

    return {};
}

function isEnabled() {
    var config = getConfig();

    return config && config.enabled === true;
}

function getClient() {
    var config = getConfig();

    return config.client || "japan";
}

function getBrandCode() {
    var activeBrandID = BrandHelper.getActiveBrandId();
    var brandCodeMap = JSONHelper.parse(preferences.getValue("brandCodeMap"));

    return brandCodeMap && brandCodeMap[activeBrandID]
        ? brandCodeMap[activeBrandID]
        : Enums.Brand.BRAND_CODE_DEFAULT;
}

function getMarketCode() {
    var countryCode = preferences.getValue("countryCode");

    return countryCode && countryCode.value
        ? countryCode.value
        : "JP";
}

function getBaseHeaders() {
    return {
        "Content-Type": APIConstants.CONTENT_TYPE_JSON,
        "X-Brand-Code": getBrandCode(),
        "X-Market-Code": getMarketCode()
    };
}

function addHeader(headers, name, value) {
    if (!empty(value)) {
        headers[name] = value;
    }
}

function buildLlsiHeaders() {
    var headers = getBaseHeaders();

    var externalCustomerId = cookieUtils.getExternalCustomerIdCookie
        ? cookieUtils.getExternalCustomerIdCookie()
        : "";

    var sessionToken = cookieUtils.getSessionTokenCookie();

    var tmxCookie = cookieUtils.getCookie("tmxSessionID");
    var tmxSessionID = tmxCookie ? tmxCookie.value : "";
    // required
    addHeader(headers, "unknownShopperId", session.sessionID);
    if (!empty(tmxSessionID)) {
        addHeader(headers, "tmxSessionId", tmxSessionID);
    }
    // optional
    if (!empty(externalCustomerId)) {
        addHeader(headers, "externalCustomerId", externalCustomerId);
    }
    if (!empty(sessionToken)) {
        addHeader(headers, "sessionToken", sessionToken);
    }

    return headers;
}

function buildGuestHeaders() {
    var headers = getBaseHeaders();

    var externalCustomerId = cookieUtils.getExternalCustomerIdCookie
        ? cookieUtils.getExternalCustomerIdCookie()
        : "";

    addHeader(headers, "unknownShopperId", session.sessionID);
    // optional
    if (!empty(externalCustomerId)) {
        addHeader(headers, "externalCustomerId", externalCustomerId);
    }

    return headers;
}

function getAuthServerObject() {
    return session.privacy.auth_server
        ? JSONHelper.parse(session.privacy.auth_server)
        : {};
}

function setAuthServerObject(authObj) {
    session.privacy.auth_server = JSONHelper.stringify(authObj || {});
}

function saveNativeTokenResponse(tokenResponse) {
    if (empty(tokenResponse)) {
        return {};
    }

    var authObj = getAuthServerObject();

    authObj.accessToken = tokenResponse.access_token;
    authObj.jwt = tokenResponse.jwt;
    authObj.tokenId = tokenResponse.token_id;
    authObj.externalCustomerID = tokenResponse.external_customer_id;
    authObj.sessionToken = tokenResponse.session_token;
    authObj.tokenType = tokenResponse.token_type;

    authObj.expiryTime =
        Math.floor((new Date().getTime()) / 1000)
        + (tokenResponse.expires_in || 0);

    setAuthServerObject(authObj);

    if (!empty(tokenResponse.external_customer_id)
        && cookieUtils.setExternalCustomerIdCookie) {

        cookieUtils.setExternalCustomerIdCookie(
            tokenResponse.external_customer_id
        );
    }

    return authObj;
}

function getLlsiState() {
    var result = {
        error: true,
        state: "SUBMIT_IDENTIFIER"
    };

    if (!isEnabled()) {
        return result;
    }

    try {
        var response = AuthServerService.callNativeLlsiStates(
            buildLlsiHeaders(),
            getClient()
        );

        if (!response || response.error || empty(response.response)) {
            return result;
        }

        result = JSONHelper.parse(response.response) || result;

        if (result.state === "COMPLETE"
            && result.token_response) {

            // saveNativeTokenResponse(result.token_response); need to 
        }

        result.error = false;

    } catch (e) {
        Logger.error("Auth Server LLSI Error: {0}", e.message);
    }

    return result;
}

function getAuthDualToken() {
    var authObj = session.privacy.auth ? JSONHelper.parse(session.privacy.auth) : {};

    if (empty(authObj) || empty(authObj.token_id) || empty(session.privacy.accessToken)) {
        return null;
    }

    var currentTime = Math.floor((new Date().getTime()) / 1000);

    if (currentTime >= authObj.expires_in) {
        authObj = refreshToken(authObj);
    }

    return {
        accessToken: session.privacy.accessToken || "",
        jwt: session.privacy.jwt || ""
    };
}

function setAuthServerAccessToken(response, customerEmail) {
    var authObj = session.privacy.auth ? JSONHelper.parse(session.privacy.auth) : {};

    authObj.token_id = response.token_id;
    authObj.expires_in = Math.floor((new Date().getTime()) / 1000) + response.expires_in;


    // As per Confluence: access_token and jwt are separate session keys
    session.privacy.accessToken = response.access_token || "";
    session.privacy.jwt = response.jwt || "";

    if (!empty(response.external_customer_id)) {
        cookieUtils.setExternalCustomerIdCookie(response.external_customer_id); // cam_id
    }

    if (!empty(response.session_token) && cookieUtils.setSessionTokenCookie) {
        cookieUtils.setSessionTokenCookie(response.session_token); // sessionToken cookie
    }
    
    if (!empty(customerEmail)) {
        authObj.customerEmail = customerEmail;
    }

    session.privacy.auth = JSONHelper.stringify(authObj);

    return authObj;
}
function setGuestAccessToken(response) {
    var authObj = session.privacy.auth ? JSONHelper.parse(session.privacy.auth) : {};

    authObj.token_id = response.token_id;
    authObj.expires_in = Math.floor((new Date().getTime()) / 1000) + response.expires_in;


    // As per Confluence: access_token and jwt are separate session keys
    session.privacy.accessToken = response.access_token || "";
    session.privacy.jwt = response.jwt || "";

    if (!empty(response.external_customer_id)) {
        cookieUtils.setExternalCustomerIdCookie(response.external_customer_id); // cam_id
    }

    session.privacy.auth = JSONHelper.stringify(authObj);

    return authObj;
}

function refreshToken(authObj) {
    if (empty(authObj) || empty(authObj.token_id)) {
        return authObj || {};
    }

    try {
        var response = AuthServerService.callNativeRefresh(
            buildLlsiHeaders(),
            {
                token_id: authObj.token_id
            },
            getClient()
        );

        if (!response || response.error || empty(response.response)) {
            return authObj;
        }

        var parsedResponse = JSONHelper.parse(response.response);

        if (parsedResponse && parsedResponse.access_token) {
            setAuthServerAccessToken(parsedResponse, authObj.customerEmail);
            return session.privacy.auth? JSONHelper.parse(session.privacy.auth) : {};
        }
    } catch (e) {
        Logger.error("Auth Server refresh failed: {0}", e.message);
    }

    return authObj;
}

function revokeToken() {
    var authObj = session.privacy.auth ? JSONHelper.parse(session.privacy.auth) : {};

    if (empty(authObj) || empty(authObj.token_id)) {
        return { error: true };
    }

    try {
        var response = AuthServerService.callNativeRevoke(
            getBaseHeaders(),
            {
                token_id: authObj.token_id
            },
            getClient()
        );

        session.privacy.auth = "";
        session.privacy.accessToken = "";
        session.privacy.jwt = "";

        return response;
    } catch (e) {
        Logger.error("Auth Server revoke failed: {0}", e.message);

        return {
            error: true,
            message: e.message
        };
    }
}

function authenticateCustomer(username, password) {
    var AuthHelper = require("*/cartridge/scripts/login/auth");
    if (empty(username) || empty(password)) {
        return {
            error: true,
            errorMessage: "Username or password missing"
        };
    }

    var response = AuthServerService.callNativeAuthenticate(
        getBaseHeaders(),
        {
            username: username,
            password: password
        },
        getClient()
    );

    if (!response || response.error || empty(response.response)) {
        return {
            error: true,
            responseCode: response ? response.responseCode : null,
            rawResponse: response ? response.response : null
        };
    }

    var parsedResponse;
    try {
        parsedResponse = JSONHelper.parse(response.response);
    } catch (e) {
        Logger.error(
            "Auth Server Authenticate raw response parse failed. Status={0}, Response={1}",
            response.responseCode,
            response.response
        );

        return {
            error: true,
            responseCode: response.responseCode,
            rawResponse: response.response
        };
    }
    
    // if (parsedResponse && parsedResponse.access_token) {
    //     var authObject = setAuthServerAccessToken(parsedResponse, username);
    //     var authObjectt = authObject;
    //     // saveNativeTokenResponse(parsedResponse);
    // }

    return {
        error: false,
        response: parsedResponse
    };
}

function authenticateGuest(username) {
    var response = AuthServerService.callNativeGuestAuthenticate(
        buildGuestHeaders(),
        {
            username: username
        },
        getClient()
    );

    if (!response || response.error || empty(response.response)) {
        return { error: true };
    }

    var parsed = JSONHelper.parse(response.response);

    return { error: false, response: parsed };
}

function createAuthenticatedSFCCSession(tokenResponse, email) {
    var CustomerMgr = require("dw/customer/CustomerMgr");
    var Transaction = require("dw/system/Transaction");
    var Enums = require("*/cartridge/scripts/helpers/enum");

    var userID = tokenResponse.external_customer_id;
    var oauthProviderID = Enums.OAuthProviders.GAP_REG_USER_AUTHENTICATION;

    if (empty(userID)) {
        return { error: true };
    }

    var authenticatedCustomerProfile = CustomerMgr.getExternallyAuthenticatedCustomerProfile(
        oauthProviderID,
        userID
    );

    Transaction.wrap(function () {
        if (!authenticatedCustomerProfile) {
            var newCustomer = CustomerMgr.createExternallyAuthenticatedCustomer(
                oauthProviderID,
                userID
            );

            authenticatedCustomerProfile = newCustomer.getProfile();

            if (!empty(email)) {
                authenticatedCustomerProfile.setEmail(email);
            }
        } else if (empty(authenticatedCustomerProfile.email) && !empty(email)) {
            authenticatedCustomerProfile.setEmail(email);
        }
    });
    var credentials = authenticatedCustomerProfile.getCredentials();

    // checks if customer profile enabled and authenticate the customer externally
    if (credentials.isEnabled()) {
        Transaction.wrap(function () {
            CustomerMgr.loginExternallyAuthenticatedCustomer(oauthProviderID, userID, false);
        });
    }
    return {
        error: false,
        customerEmail: authenticatedCustomerProfile.email,
        profile: authenticatedCustomerProfile
    };
}

function createGuestSFCCSession(email) {
    var BasketMgr = require("dw/order/BasketMgr");
    var Transaction = require("dw/system/Transaction");

    var basket = BasketMgr.getCurrentBasket();

    if (!basket || empty(email)) {
        return { error: true };
    }

    Transaction.wrap(function () {
        basket.setCustomerEmail(email);
    });

    session.privacy.isGuestCheckout = true;

    return { error: false };
}

/**
 * Creates anonymous Auth Server session using native_create API.
 *
 * What it does:
 * 1. Calls Auth Server native_create API.
 * 2. Stores access_token and jwt.
 * 3. Stores token_id/expiry in session.privacy.auth.
 * 4. Stores cam_id/session_token cookies if returned.
 *
 * @returns {Object} Anonymous create result
 */
function createAnonymousSession() {
    try {
        var authObj = session.privacy.auth ? JSONHelper.parse(session.privacy.auth) : {};
        var externalCustomerId = cookieUtils.getExternalCustomerIdCookie
            ? cookieUtils.getExternalCustomerIdCookie()
            : "";

        var requestBody = {
            token_id: authObj.token_id || "",
            external_customer_id: externalCustomerId || "",
            unknown_shopper_id: session.sessionID
        };

        var response = AuthServerService.callNativeCreate(
            buildLlsiHeaders(),
            requestBody,
            getClient()
        );

        if (!response || response.error || empty(response.response)) {
            return {
                error: true,
                responseCode: response ? response.responseCode : null,
                rawResponse: response ? response.response : null
            };
        }

        var parsedResponse = JSONHelper.parse(response.response);

        if (parsedResponse && parsedResponse.access_token) {
            setAuthServerAccessToken(parsedResponse);
        }

        return {
            error: false,
            response: parsedResponse
        };
    } catch (e) {
        Logger.error("Auth Server anonymous create failed: {0}", e.message);

        return {
            error: true,
            errorMessage: e.message
        };
    }
}

module.exports = {
    isEnabled: isEnabled,
    getClient: getClient,
    buildLlsiHeaders: buildLlsiHeaders,
    getLlsiState: getLlsiState,
    saveNativeTokenResponse: saveNativeTokenResponse,
    getAuthDualToken: getAuthDualToken,
    refreshToken: refreshToken,
    revokeToken: revokeToken,
    authenticateCustomer: authenticateCustomer,
    authenticateGuest: authenticateGuest,
    createAuthenticatedSFCCSession: createAuthenticatedSFCCSession,
    createGuestSFCCSession: createGuestSFCCSession,
    setAuthServerAccessToken: setAuthServerAccessToken,
    setGuestAccessToken: setGuestAccessToken,
    createAnonymousSession: createAnonymousSession
};
