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

    var sriCookie = cookieUtils.getCookie("sricookie");
    var sessionTokenCookie = cookieUtils.getCookie("session_token");

    var psri = sriCookie ? sriCookie.value : "";
    var sessionToken = sessionTokenCookie ? sessionTokenCookie.value : "";

    // required
    addHeader(headers, "unknownShopperId", session.sessionID);

    // optional
    if (!empty(externalCustomerId)) {
        addHeader(headers, "externalCustomerId", externalCustomerId);
    }

    if (!empty(psri)) {
        addHeader(headers, "psri", psri);
    }

    if (!empty(sessionToken)) {
        addHeader(headers, "sessionToken", sessionToken);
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

            saveNativeTokenResponse(result.token_response);
        }

        result.error = false;

    } catch (e) {
        Logger.error("Auth Server LLSI Error: {0}", e.message);
    }

    return result;
}

function getAccessToken() {
    var authObj = getAuthServerObject();

    if (empty(authObj) || empty(authObj.accessToken)) {
        return null;
    }

    var currentTime = Math.floor((new Date().getTime()) / 1000);

    if (currentTime >= authObj.expiryTime) {
        authObj = refreshToken(authObj);
    }

    return authObj && authObj.accessToken
        ? authObj.accessToken
        : null;
}

function refreshToken(authObj) {
    if (empty(authObj) || empty(authObj.tokenId)) {
        return {};
    }

    var response = AuthServerService.callNativeRefresh(
        getBaseHeaders(),
        {
            token_id: authObj.tokenId
        },
        getClient()
    );

    if (!response || response.error || empty(response.response)) {
        return authObj;
    }

    var parsedResponse = JSONHelper.parse(response.response);

    if (parsedResponse && parsedResponse.access_token) {
        return saveNativeTokenResponse(parsedResponse);
    }

    return authObj;
}

function revokeToken() {
    var authObj = getAuthServerObject();

    if (empty(authObj) || empty(authObj.tokenId)) {
        return { error: true };
    }

    var response = AuthServerService.callNativeRevoke(
        getBaseHeaders(),
        {
            token_id: authObj.tokenId
        },
        getClient()
    );

    session.privacy.auth_server = "";

    return response;
}

module.exports = {
    isEnabled: isEnabled,
    getClient: getClient,
    buildLlsiHeaders: buildLlsiHeaders,
    getLlsiState: getLlsiState,
    saveNativeTokenResponse: saveNativeTokenResponse,
    getAccessToken: getAccessToken,
    refreshToken: refreshToken,
    revokeToken: revokeToken
};
