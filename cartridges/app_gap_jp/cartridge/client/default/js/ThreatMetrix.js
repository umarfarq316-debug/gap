"use strict";

window["metrixUrlPref"] = window.tmxSitePreferences.metrixUrlPref;
window["orgID"] = window.tmxSitePreferences.orgID;
window["pageID"] = "loginpage";
window["sessionID"] = window.tmxSitePreferences.sessionID;
window["cookieExpiryMinutes"] = window.tmxSitePreferences.cookieExpiryMinutes;
window["domain"] = window.tmxSitePreferences.tmxDomain;

(function () {
    
    const tmxCookieKey = "tmxSessionID";
    var cookie = getTMXCookie(tmxCookieKey);

    
    if (cookie) {
        console.log("tmxSessionID cookie already exists. Skipping ThreatMetrix profiling script.");
        return;
    }

    let formattedSessionID = "";
    if (sessionID) {
        formattedSessionID = sessionID.replace(/=*$/, ""); // Remove trailing '='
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

    function getTMXCookie(key) {
        var cookies = document.cookie.split(";");
        for (var i = 0; i < cookies.length; i++) {
            var tokens = cookies[i].split("=");
            var cookieKey = tokens[0].trim();
            if (cookieKey === key) {
                return tokens[1];
            }
        }
        return "";
    }

})();
