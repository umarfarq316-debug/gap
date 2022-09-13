"use strict";

// to save the the list in the cookie
function setSaveLaterList(saveLaterList) {
    var Cookie = require("dw/web/Cookie");
    var cookie = new Cookie("saveLaterList", saveLaterList);
    cookie.setPath("/");
    cookie.setHttpOnly(true);
    response.addHttpCookie(cookie);// eslint-disable-line
}

function getCookieSaveLaterList() {
    var cookieSaveLaterString = null ;
    var cookies = request.getHttpCookies(); // eslint-disable-line
    var item = null ;

    for (var i=0; i<cookies.getCookieCount(); i++) {
        item = cookies[i];

        if (item.name === "saveLaterList") {
            cookieSaveLaterString = item.value;
            break;
        }
    }

    return cookieSaveLaterString;
}

module.exports = {
    setSaveLaterList : setSaveLaterList,
    getCookieSaveLaterList : getCookieSaveLaterList
};
