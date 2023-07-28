"use strict";

/**
 * gets the custom attribute of the profile
 * @param {object} profile - profile class object
 * @param {string} attr - custom attribute to be fetched
 */

function getCustomAttribute(profile, attr) {

    if (!empty(profile) && !empty(profile.custom) && profile.custom.hasOwnProperty(attr)) { //eslint-disable-line
        return profile.custom[attr];
    }

    return null;
}

function getCRMProfileData(memberId, sqrcIMG) {
    var CRMProfile = require("*/cartridge/scripts/helpers/CRMProfile");

    return new CRMProfile(memberId, sqrcIMG);
}

module.exports = {
    getCustomAttribute:  getCustomAttribute,
    getCRMProfileData : getCRMProfileData
};
