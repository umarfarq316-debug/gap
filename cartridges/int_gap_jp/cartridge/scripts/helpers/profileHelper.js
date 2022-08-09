"use strict";

// Script module includes
const JSONHelper = require("*/cartridge/scripts/helpers/json");
const sessionHelper = require("*/cartridge/scripts/helpers/sessionHelper");
const profileServices = require("*/cartridge/scripts/services/ProfileServices");

/**
 * This method gets the user profile info from the GAP service.
 *
 * @returns {Object} - get user profile info response
 */
function getUserProfile() {
    var profileInfoFromSession = getProfileInfoFromSession();

    if (!profileInfoFromSession.expired && !empty(profileInfoFromSession.profileInfo)) {
        return {
            valid: true,
            profileInfo: getProfileInfoObj(profileInfoFromSession.profileInfo)
        };
    }

    var profileResult = profileServices.getUserProfile();
    if (empty(profileResult.userInfo)) {
        // Invalid API call
        // Clean the session object
        delete session.privacy.profileInfo;

        return {
            valid: false
        };
    }

    // Gets the profile info
    var profileResultObj = JSONHelper.parse(profileResult.userInfo);
    if (profileResultObj) {
        session.privacy.profileInfo = getProfileInfoForSession(profileResultObj);

        return {
            valid: true,
            profileInfo: getProfileInfoObj(profileResultObj)
        };
    }

    // Clean the session object
    delete session.privacy.profileInfo;

    return {
        valid: false
    };
}

/**
 * Returns only necessary fields for profile info
 *
 * @param {Object} profile - profile info
 * @returns {Object}
 */
function getProfileInfoObj(profile) {
    return profile ? {
        firstName: profile.firstName,
        lastName: profile.lastName,
        email: profile.emailAddress,
        zipCode: profile.zipCode
    } : {};
}


/**
 * Creates stringified profile info object to save in session
 *
 * @param {Object} profile - profile info
 * @returns {String}
 */
function getProfileInfoForSession(profile) {
    return sessionHelper.createSessionCustomCacheObj(profile);
}

/**
 * Checks if profile session object is expired and returns it
 *
 * @returns {Object}
 */
function getProfileInfoFromSession() {
    if (!empty(session.privacy.profileInfo)) {
        var sessionProfileInfo = JSONHelper.parse(session.privacy.profileInfo);

        if (!empty(sessionProfileInfo.timestamp) && !empty(sessionProfileInfo.obj)) {
            if (!sessionHelper.isSessionCustomCacheExpired(sessionProfileInfo.timestamp)) {
                return {
                    expired: false,
                    profileInfo: sessionProfileInfo.obj
                };
            }
        }
    }

    return {
        expired: true
    };
}

module.exports = {
    getUserProfile: getUserProfile
};
