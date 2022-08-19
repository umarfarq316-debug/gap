"use strict";

var base = module.superModule;

/**
 * Returns an object that contains profile information
 *
 * @returns {Object}
 */
function getUserProfile() {
    var profileHelper = require("*/cartridge/scripts/helpers/profileHelper");

    var profileResult = profileHelper.getUserProfile();

    if (profileResult.valid) {
        return profileResult.profileInfo;
    }

    return null;
}

module.exports = function account(currentCustomer)  {
    base.call(this, currentCustomer);

    if (currentCustomer.raw.authenticated) {
        this.profile = getUserProfile();
    }
};
