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
    if (empty(profileResult) || empty(profileResult.userInfo)) {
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
        profileResultObj = getProfileInfoObj(profileResultObj);
        session.privacy.profileInfo = getProfileInfoForSession(profileResultObj);

        return {
            valid: true,
            profileInfo: profileResultObj
        };
    }

    // Clean the session object
    delete session.privacy.profileInfo;

    return {
        valid: false
    };
}

/**
 * This method updates the user profile in the GAP service.
 *
 * @param {Object} profile - customer profile
 * @returns {Object} - update profile response
 */
function updateUserProfile(profile) {
    // Profile object to send to update profile service call
    var profileObj = getProfileInfoObj(profile);
    // Response object from update profile service call
    var updateProfileResult = profileServices.updateUserProfile(profileObj);

    if (updateProfileResult.error) {
        var invalidFields = [];

        // Check if there is any invalid field error in the update profile response
        if (updateProfileResult.error.message) {
            var errorCode = JSONHelper.parse(updateProfileResult.error.message).errorCode;
            invalidFields = getUpdateProfileInvalidFields(errorCode);
        }

        return {
            valid : false,
            invalidFields : invalidFields,
            profileInfo : profileObj
        };
    }

    // Getting the profile object to save it in the session
    var updateProfileObj = JSONHelper.parse(updateProfileResult.response);

    if (updateProfileObj) {
        updateProfileObj = getProfileInfoObj(updateProfileObj);
        session.privacy.profileInfo = getProfileInfoForSession(updateProfileObj);

        return {
            valid: true,
            profileInfo : updateProfileObj
        };
    }

    // Clean the session object
    delete session.privacy.profileInfo;

    return {
        valid : false,
        profileInfo : profileObj
    };
}

/**
 * Returns the invalid fields list regarding to the update profile service response
 *
 * @param {String} errorCode - service response error code
 * @returns {Object}
 */
function getUpdateProfileInvalidFields(errorCode) {
    var ProfileValidatorConfig = require("*/cartridge/scripts/ProfileValidatorConfig");

    var invalidFields = [];

    // Checks update profile response error code and set the invalid fields
    switch (errorCode) {
        case "49":
            invalidFields.push(ProfileValidatorConfig.UPDATE_PROFILE_MANDATORY_FIELDS.FIRST_NAME);
            break;
        case "50":
            invalidFields.push(ProfileValidatorConfig.UPDATE_PROFILE_MANDATORY_FIELDS.LAST_NAME);
            break;
    }

    return invalidFields;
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
        emailAddress: profile.emailAddress,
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
    getUserProfile: getUserProfile,
    updateUserProfile: updateUserProfile
};
