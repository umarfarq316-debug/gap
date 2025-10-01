"use strict";

/**
 * ThreatMetrix Fraud Detection Integration
 *
 * This script handles the initialization and management of ThreatMetrix profiling
 * for fraud detection. It creates a unique session ID, loads the ThreatMetrix
 * profiling script, and manages session cookies.
 *
 * @modified AI-enhanced: Improved code structure, added comprehensive comments,
 *           extracted functions for better separation of concerns
 * @ai-contributor GitHub Copilot
 * @date 2025-09-22
 */

// Initialize ThreatMetrix configuration from site preferences
window.metrixUrlPref = window.tmxSitePreferences.metrixUrlPref;
window.orgID = window.tmxSitePreferences.orgID;
window.pageID = "loginpage";
window.sessionID = window.tmxSitePreferences.sessionID;
window.cookieExpiryMinutes = window.tmxSitePreferences.cookieExpiryMinutes;
window.domain = window.tmxSitePreferences.tmxDomain;

const tmxCookieKey = "tmxSessionID";

(function () {
    let cookie = checkTMXCookieExists(tmxCookieKey);

    if (cookie) {
        console.log("tmxSessionID cookie already exists. Skipping ThreatMetrix profiling script.");
        return;
    } else {
        console.log("tmxSessionID cookie does not exist. Proceeding with ThreatMetrix profiling script.");
        let formattedSessionID = generateFormattedSessionID();
        loadThreatMetrixScript(formattedSessionID);
        setTMXCookie(formattedSessionID);
    }

    /**
     * Helper to check if a cookie exists by name
     * Uses regex for direct cookie lookup without array iteration
     *
     * @param {string} name - The name of the cookie to check
     * @returns {boolean} - True if the cookie exists, false otherwise
     */
    function checkTMXCookieExists(name) {
        const cookies = document.cookie.split("; ");
        for (let i = 0; i < cookies.length; i++) {
            const [cookieName, cookieValue] = cookies[i].split("=");
            if (cookieName === name && cookieValue) {
                return true;
            }
        }
        return false;
    }

    /**
     * Sets the ThreatMetrix session cookie with proper security attributes
     * Creates a secure, domain-scoped cookie with calculated expiration time
     *
     */
    function setTMXCookie(formattedSessionID) {
        let date = new Date();
        date.setTime(date.getTime() + window.cookieExpiryMinutes * 60 * 1000);
        let expires = "; Expires=" + date.toUTCString();
        document.cookie = `${tmxCookieKey}=${formattedSessionID}${expires}; Path=/; domain=${window.domain}; Secure`;
    }

    /**
     * Generates a unique, formatted ThreatMetrix session ID
     * Removes trailing '=' from provided sessionID, appends timestamp for uniqueness
     * If sessionID is base64 encoded, removes trailing '='; otherwise, this step is unnecessary.
     * Appends timestamp for uniqueness.
     *
     * @returns {string} - The formatted, unique session ID
     */
    function generateFormattedSessionID() {
        let formattedSessionID = "";
        if (window.sessionID) {
            formattedSessionID = window.sessionID.replace(/=*$/, ""); // Remove trailing '='
            // Make tmxSessionId unique per customer session
            formattedSessionID = formattedSessionID + new Date().getTime().toString();
        } else {
            // Generate a random session ID if not available
            formattedSessionID = Math.random().toString(36).substring(2) + new Date().getTime().toString();
        }
        return formattedSessionID;
    }

    /**
     * Creates and loads the ThreatMetrix profiling script dynamically
     * Constructs the script URL with organization ID, page ID, and session ID parameters
     * Injects the script into the document head to begin profiling
     */
    function loadThreatMetrixScript(formattedSessionID) {
        let script = document.createElement("script");
        script.src =
            window.metrixUrlPref +
            "tags.js?org_id=" +
            window.orgID +
            "&pageid=" +
            window.pageID +
            "&session_id=" +
            formattedSessionID;
        script.id = "Headerscript";
        script.setAttribute("data-src", window.metrixUrlPref + "tags.js?");
        script.setAttribute("data-orgid", window.orgID);
        script.setAttribute("data-sessionid", formattedSessionID);
        document.head.appendChild(script);
    }

    /**
 * Callback invoked when ThreatMetrix profiling is complete.
 * This function can be used to handle post-profiling logic, such as logging or triggering additional actions.
 *
 * @param {string} session_id - The session ID used for ThreatMetrix profiling.
 */
    window.tmx_profiling_complete = function (session_id) {
        console.log("tmx_profiling_complete called with session_id : " + session_id);
    };
})();
