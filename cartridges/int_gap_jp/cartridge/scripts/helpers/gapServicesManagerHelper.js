"use strict";

const JSONHelper = require("*/cartridge/scripts/helpers/json");

/**
 * Constructs filtered address object
 *
 * @param {Object} address
 * @returns {Object}
 */
function getLogMessageForAddressObj(address) {
    return {
        addressId: address.addressId,
        addressLine2: address.addressLine2,
        city: address.city,
        state: address.state,
        countryCode: address.countryCode,
        zipCode: address.zipCode,
        addressType: address.addressType,
        isDefaultAddress: address.isDefaultAddress,
        isGuest: address.isGuest,
        avsCode: address.avsCode,
        creationDate: address.creationDate,
        updateDate: address.updateDate
    };
}

/**
 * Returns stringified address object for get address service
 *
 * @param {Object} address
 * @returns {String}
 */
function getLogMessageForGetAddressService(addresses) {
    var addressList = addresses.map(function (address) {
        return getLogMessageForAddressObj(address);
    });

    return JSONHelper.stringify({
        addresses: addressList
    });
}

/**
 * Returns stringified address object for save address service
 *
 * @param {Object} address
 * @returns {String}
 */
function getLogMessageForSaveAddressService(address) {
    var addressObj = getLogMessageForAddressObj(address);

    return JSONHelper.stringify({ address: addressObj });
}

module.exports = {
    getLogMessageForGetAddressService: getLogMessageForGetAddressService,
    getLogMessageForSaveAddressService: getLogMessageForSaveAddressService
};
