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
            var errorMessage = JSONHelper.parse(updateProfileResult.error.message);
            var errorCode = errorMessage.errorCode ? errorMessage.errorCode : "";
            invalidFields = getUpdateProfileInvalidFields(errorCode);
        }

        return {
            valid : false,
            invalidFields : invalidFields,
            profileInfo : profileObj
        };
    } else if (updateProfileResult.responseCode != 200) {
        return {
            valid : false,
            invalidFields : [],
            profileInfo : profileObj
        };
    }

    var sessionProfile = session.privacy.profileInfo;
    var profileResultObj = JSONHelper.parse(sessionProfile).obj;
    // Clean the session object
    delete session.privacy.profileInfo;
    // Getting the profile object to save it in the session
    var userProfile = getUserProfile();

    if (!userProfile.valid) {
        // save the profile in session if getUserProfile is invalid
        if (profileResultObj) {
            session.privacy.profileInfo = getProfileInfoForSession(profileResultObj);
        }
        return {
            valid : false,
            invalidFields : [],
            profileInfo : profileResultObj
        };
    }

    return {
        valid : true,
        profileInfo : userProfile.profileInfo
    };
}

/**
 * This method updates the user email address in the GAP service.
 *
 * @param {Object} emailAddress - customer email address
 * @returns {Object} - update email address response
 */
function updateEmailAddress(emailAddress) {
    // Response object from update email address service call
    var updateEmailResult = profileServices.updateEmailAddress(emailAddress);

    if (updateEmailResult.error) {
        var invalidFields = [];

        // Check if there is any invalid field error in the update email response
        if (updateEmailResult.error.message) {
            var errorCode = JSONHelper.parse(updateEmailResult.error.message).errorCode;
            invalidFields = getUpdateEmailAddressErrors(errorCode);
        }

        return {
            valid : false,
            invalidFields: invalidFields,
            emailAddress: emailAddress
        };
    }

    // Clean the session object
    delete session.privacy.profileInfo;
    // Getting the profile object to save it in the session
    var userProfile = getUserProfile();

    return {
        valid : true,
        profileInfo : userProfile.profileInfo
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
    switch (errorCode.toString()) {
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
 * Returns the invalid field regarding to the update email address response
 *
 * @param {String} errorCode - service response error code
 * @returns {Object}
 */
function getUpdateEmailAddressErrors(errorCode) {
    var ProfileValidatorConfig = require("*/cartridge/scripts/ProfileValidatorConfig");

    var invalidFields = [];

    // Checks update email address response error code and set the field as invalid
    switch (errorCode.toString()) {
        case "5":
            invalidFields.push(ProfileValidatorConfig.UPDATE_PROFILE_MANDATORY_FIELDS.EMAIL_INVALID);
            break;
        case "112":
            invalidFields.push(ProfileValidatorConfig.UPDATE_PROFILE_MANDATORY_FIELDS.EMAIL_EXISTS);
            break;
        default:
            invalidFields.push(ProfileValidatorConfig.UPDATE_PROFILE_MANDATORY_FIELDS.EMAIL_INVALID);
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
        zipCode: profile.zipCode,
        firstNameKatakana: profile.firstNameKatakana,
        lastNameKatakana: profile.lastNameKatakana,
        gender: profile.gender,
        dateOfBirth: profile.dateOfBirth ? profile.dateOfBirth : profile.birthDate,
        phoneNumber: profile.customerProfile ? profile.customerProfile.phoneNumber : profile.phoneNumber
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
    updateUserProfile: updateUserProfile,
    updateEmailAddress: updateEmailAddress
};
