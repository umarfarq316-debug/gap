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

module.exports = function account(currentCustomer, addressModel, orderModel)  {
    base.call(this, currentCustomer, addressModel, orderModel);

    if (currentCustomer.raw.authenticated) {
        this.profile = getUserProfile();
    }
};
