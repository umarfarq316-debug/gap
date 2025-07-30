"use strict";

window["metrixUrlPref"] = window.tmxSitePreferences.metrixUrlPref;
window["orgID"] = window.tmxSitePreferences.orgID;
window["pageID"] = "loginpage";
window["sessionID"] = window.tmxSitePreferences.sessionID;
window["cookieExpiryMinutes"] = window.tmxSitePreferences.cookieExpiryMinutes;
window["domain"] = window.tmxSitePreferences.tmxDomain;

(function () {
    const tmxCookieKey = "tmxSessionID";
    const sricookieKey = "sricookie";
    var cookie = getTMXCookie(tmxCookieKey);
    //var sriCookie = getTMXCookie(sricookieKey);

    if (cookie) {
        console.log("tmxSessionID cookie already exists. Skipping ThreatMetrix profiling script.");
        return;
    }

    let formattedSessionID = "";
    if (sessionID) {
        formattedSessionID = sessionID.replace(/=*$/, ""); // Remove trailing '='
        //make tmxSessionId unique per customer session
        formattedSessionID = formattedSessionID + new Date().getTime().toString();
    } else {
        return;
    }

    var script = document.createElement("script");
    script.src = metrixUrlPref + "tags.js?org_id=" + orgID + "&pageid=" + pageID + "&session_id=" + formattedSessionID;
    script.id = "Headerscript";
    script.setAttribute("data-src", metrixUrlPref + "tags.js?");
    script.setAttribute("data-orgid", orgID);
    script.setAttribute("data-sessionid", formattedSessionID);
    document.head.appendChild(script);

    window.tmx_profiling_complete = function (session_id) {
        console.log("tmx_profiling_complete called with session_id : " + session_id);

        var date = new Date();
        date.setTime(date.getTime() + cookieExpiryMinutes * 60 * 1000);
        var expires = "; Expires=" + date.toUTCString();

        document.cookie = "tmxSessionID=" + formattedSessionID + expires + "; Path=/; domain=" + domain + "; Secure";
        console.log("ThreatMetrix session cookie set.");
    };

    function getTMXCookie(name) {
        return document.cookie.indexOf(name) > -1;
    }
})();
