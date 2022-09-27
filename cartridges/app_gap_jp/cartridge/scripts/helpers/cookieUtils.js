"use strict";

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

// guest wishlist
function getCookieSaveLaterList() {
    var saveForLaterCookie = getCookie("saveLaterList");

    return saveForLaterCookie ? saveForLaterCookie.value : null;
}

module.exports = {
    setSaveLaterList : setSaveLaterList,
    getCookieSaveLaterList : getCookieSaveLaterList,
    getCookie: getCookie,
    setCookie: setCookie
};
