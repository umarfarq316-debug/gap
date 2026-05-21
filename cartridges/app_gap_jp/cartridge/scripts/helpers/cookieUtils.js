"use strict";

var EXTERNAL_CUSTOMER_ID_COOKIE_NAME = "cam_id";
var SESSION_TOKEN_COOKIE_NAME = "session_token";
/*global request, response*/

//
function createCookie(data)	{
    var Cookie = require("dw/web/Cookie");
    var cookie;
    if (empty(data) || ("name" in data && !empty(data.name)) || ("value" in data && !empty(data.value))) {

        // creates new cookie
        cookie = new Cookie(data.name, data.value);

        // set path value
        var path = "path" in data && !empty(data.path) ? data.path : "/";
        cookie.setPath(path);

        // set expiry value
        if ("maxAge" in data && !empty(data.maxAge)) {
            cookie.setMaxAge(data.maxAge * 60 * 60 * 24);
        }

        // set domain value
        if ("domain" in data && !empty(data.domain)) {
            cookie.setDomain(data.domain);
        }

        // set  http-only state
        if ("httpOnly" in data && !empty(data.httpOnly)) {
            cookie.setHttpOnly(data.httpOnly);
        }
    }

    return cookie;

}

// set http cookie with the given data
// Ex: setCookie({name: "cookieName", value: "cookieValue", maxAge: 1, path: "/", domain: "localhost"})
function setCookie(data) {
    var cookie = createCookie(data);
    if (cookie) {
        response.addHttpCookie(cookie);
    }
}

function deleteCookie(cookie, path, domain) {
    cookie.setMaxAge(0);
    cookie.setPath(path);
    cookie.setDomain(domain);
    response.addHttpCookie(cookie);
}

/**
 * Sets the the cookie to the response with provided cookie values
 * @param {string} cookieName - The cookie name
 * @param {string} cookieValue - The value of the cookie
 * @param {number} cookieMaxAge - The maxAge of the cookie in seconds
 */
function storeHistoryCookie(cookieName, cookieValue, cookieMaxAge) {
    var Cookie = require("dw/web/Cookie");
    if (!cookieName) {
        return;
    }
    var siteCookie = new Cookie(cookieName, encodeURI(cookieValue));
    if (cookieMaxAge) {
        siteCookie.setMaxAge(cookieMaxAge);
    }

    // set path value
    siteCookie.setPath('/');

    response.addHttpCookie(siteCookie);
}


// get the cookie for the given key
// returns null if no cookie found
function getCookie(name) {
    var cookies = request.getHttpCookies();

    if (!empty(cookies) && cookies.getCookieCount() > 0) {
        var entryKey = Object.keys(cookies).find(function (key) {
            return cookies[key].name === name;
        });

        return entryKey ? cookies[entryKey] : null;
    }

    return null;
}

// to save the the list in the cookie
function setSaveLaterList(saveLaterList) {
    return setCookie({name: "saveLaterList", value: saveLaterList, httpOnly: true});
}

function setSriCookie(piSri)  {
    var Site = require("dw/system/Site");
    var domain = Site.getCurrent().getCustomPreferenceValue("cookieDomain");
    var expiryDays = Site.getCurrent().getCustomPreferenceValue("sriCookieExpiry");
    return setCookie({name: "sricookie", value: piSri, httpOnly: false, path :"/", domain: domain, maxAge:expiryDays});
}

function setExternalCustomerIdCookie(externalCustomerId) {
    var Site = require("dw/system/Site");

    if (empty(externalCustomerId)) {
        return;
    }

    var domain = Site.getCurrent().getCustomPreferenceValue("cookieDomain");
    var expiryDays = Site.getCurrent().getCustomPreferenceValue("camIdCookieExpiry");
    return setCookie({
        name: EXTERNAL_CUSTOMER_ID_COOKIE_NAME,
        value: externalCustomerId,
        httpOnly: false,
        path: "/",
        domain: domain,
        maxAge: expiryDays
    });
}

function getExternalCustomerIdCookie() {
    var cookie = getCookie(EXTERNAL_CUSTOMER_ID_COOKIE_NAME);

    return cookie ? cookie.value : "";
}

function setSessionTokenCookie(sessionToken) {
    var Site = require("dw/system/Site");

    if (empty(sessionToken)) {
        return;
    }

    var domain = Site.getCurrent().getCustomPreferenceValue("cookieDomain");

    var expiryDays = Site.getCurrent()
        .getCustomPreferenceValue("sessionTokenCookieExpiry");

    return setCookie({
        name: SESSION_TOKEN_COOKIE_NAME,
        value: sessionToken,
        httpOnly: false,
        path: "/",
        domain: domain,
        maxAge: expiryDays
    });
}

function getSessionTokenCookie() {
    var cookie = getCookie(SESSION_TOKEN_COOKIE_NAME);

    return cookie ? cookie.value : "";
}

// guest wishlist
function getCookieSaveLaterList() {
    var saveForLaterCookie = getCookie("saveLaterList");

    return saveForLaterCookie ? saveForLaterCookie.value : null;
}

module.exports = {
    setSaveLaterList : setSaveLaterList,
    getCookieSaveLaterList : getCookieSaveLaterList,
    getCookie: getCookie,
    setCookie: setCookie,
    storeHistoryCookie : storeHistoryCookie,
    deleteCookie: deleteCookie,
    setSriCookie: setSriCookie,
    setExternalCustomerIdCookie: setExternalCustomerIdCookie,
    getExternalCustomerIdCookie: getExternalCustomerIdCookie,
    setSessionTokenCookie: setSessionTokenCookie,
    getSessionTokenCookie: getSessionTokenCookie
};
