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
function getLogMessageForGetAddressService(address) {
    var addressObj = getLogMessageForAddressObj(address);

    return JSONHelper.stringify({ address: addressObj });
}

/**
 * Returns stringified address object for get addresses service
 *
 * @param {Object} addresses
 * @returns {String}
 */
function getLogMessageForGetAddressesService(addresses) {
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

/**
 * Returns stringified address object for update address service
 *
 * @param {Object} address
 * @returns {String}
 */
function getLogMessageForUpdateAddressService(address) {
    var addressObj = getLogMessageForAddressObj(address);

    return JSONHelper.stringify({ address: addressObj });
}

/**
 * Constructs filtered credit card object
 *
 * @param {Object} creditCard
 * @returns {Object}
 */
function getLogMessageForCreditCardObj(creditCard) {
    return {
        idType: creditCard.idType,
        lastFourDigits: creditCard.lastFourDigits,
        type: creditCard.type,
        billingAddress: {
            addressLine2: creditCard.billingAddress ? creditCard.billingAddress.addressLine2 : "",
            city: creditCard.billingAddress ? creditCard.billingAddress.city : "",
            state: creditCard.billingAddress ? creditCard.billingAddress.state : "",
            countryCode: creditCard.billingAddress ? creditCard.billingAddress.countryCode : "",
            zipCode: creditCard.billingAddress ? creditCard.billingAddress.zipCode : "",
            isGuest: creditCard.billingAddress ? creditCard.billingAddress.isGuest : ""
        }
    };
}

/**
 * Returns stringified credit card object for save credit card service
 *
 * @param {Object} creditCard
 * @returns {String}
 */
function getLogMessageForSaveCreditCardService(creditCard) {
    var creditCardObj = getLogMessageForCreditCardObj(creditCard);

    return JSONHelper.stringify({ creditCard: creditCardObj });
}

/**
 * Constructs filtered user profile object
 *
 * @param {Object} profile
 * @returns {Object}
 */
function getLogMessageForUserProfileObj(profile) {
    return {
        externalCustomerId: profile.externalCustomerId,
        customerAccountId: profile.customerAccountId,
        zipCode: profile.zipCode,
        registrationBrand: profile.registrationBrand,
        marketCode: profile.marketCode,
        accountType: profile.accountType,
        isActive: profile.isActive,
        createdBy: profile.createdBy,
        creationDate: profile.creationDate,
        updatedDate: profile.updatedDate,
        updatedBy: profile.updatedBy,
        isSpecialCare: profile.isSpecialCare
    };
}

/**
 * Returns stringified user profile object for save user profile service
 *
 * @param {Object} profile
 * @returns {String}
 */
function getLogMessageForSaveUserProfileService(profile) {
    var profileObj = getLogMessageForUserProfileObj(profile);

    return JSONHelper.stringify({ profile: profileObj });
}

module.exports = {
    getLogMessageForGetAddressService: getLogMessageForGetAddressService,
    getLogMessageForGetAddressesService: getLogMessageForGetAddressesService,
    getLogMessageForSaveAddressService: getLogMessageForSaveAddressService,
    getLogMessageForUpdateAddressService: getLogMessageForUpdateAddressService,
    getLogMessageForSaveCreditCardService: getLogMessageForSaveCreditCardService,
    getLogMessageForSaveUserProfileService: getLogMessageForSaveUserProfileService
};
