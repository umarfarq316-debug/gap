"use strict";

// Script module includes
const JSONHelper = require("*/cartridge/scripts/helpers/json");

/**
 * Checks if the session custom cache object is expired and returns it
 *
 * @param {number} sessionTimestamp - session object timestamp info
 * @returns {Boolean}
 */
function isSessionCustomCacheExpired(sessionTimestamp) {
    if (!empty(sessionTimestamp)) {
        // Check if the necessary data is there and get timeout limit from the preference
        var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
        var sessionCustomCacheTimeout = preferenceHelper.getValue("sessionCustomCacheTimeout");

        if (sessionCustomCacheTimeout) {
            // Check if session is not expired (sessionCustomCacheTimeout * min)
            var timeoutLimitInMsec = 60000 * parseInt(sessionCustomCacheTimeout, 10);

            if (sessionTimestamp >= (Date.now() - timeoutLimitInMsec)) {
                return false;
            }
        }

    }

    return true;
}

/**
 * Stringify an object that holds session object and timestamp info
 *
 * @param {Object} sessionObj - session object
 * @returns {String}
 */
function createSessionCustomCacheObj(sessionObj) {
    if (empty(sessionObj)) {
        return "";
    }

    // Stringify the object with current time info
    var sessionCustomCacheObj = JSONHelper.stringify(
        {
            timestamp: Date.now(),
            obj: sessionObj
        }
    );

    // If character count in object is bigger than 2000, we don't save it in session
    return sessionCustomCacheObj.length <= 2000 ? sessionCustomCacheObj : "";
}

module.exports = {
    isSessionCustomCacheExpired: isSessionCustomCacheExpired,
    createSessionCustomCacheObj: createSessionCustomCacheObj
};
