"use strict";

// API Includes
const Site = require("dw/system/Site").getCurrent();

// Script module includes
const JSONHelper = require("*/cartridge/scripts/helpers/json");
const addressHelper = require("*/cartridge/scripts/helpers/addressHelper");
const profileAddressServices = require("*/cartridge/scripts/services/ProfileAddressServices");
const AddressValidatorConfig = require("*/cartridge/scripts/AddressValidatorConfig");

/**
 * This method get the address list of a customer from the GAP service.
 *
 * @param {String} addressType - address type
 * @returns {Object} - get address list response
 */
function getAddressList(addressType) {
    var addressListFromSession = getAddressListFromSession();

    if (!addressListFromSession.expired && !empty(addressListFromSession.addresses)) {
        return {
            valid: true,
            addressList: addressListFromSession.addresses
        };
    }

    var countryCode = Site.getCustomPreferenceValue("countryCode").value;
    addressType = addressType || AddressValidatorConfig.ADDRESS_FORM_TYPE.ALL;
    var addressList = [];

    var addressListResult = profileAddressServices.getAddressList(addressType, countryCode);
    if (addressListResult.error) {
        // Invalid API call
        // Clean the session object
        delete session.privacy.addressList;

        return {
            valid: false,
            addressList: addressList
        };
    }

    // Gets the addressList
    // API returns an object if there is only one address, otherwise an array
    var addressListObj = JSONHelper.parse(addressListResult.response);
    if (addressListObj.addresses) {
        addressList = addressListObj.addresses.length ? addressListObj.addresses : [addressListObj.addresses];

        addressListObj = getAddressListObj(addressList);
        session.privacy.addressList = getAddressListForSession(addressList);

        return {
            valid: true,
            addressList: addressListObj
        };
    }

    // Clean the session object
    delete session.privacy.addressList;

    return {
        valid: false,
        addressList: addressList
    };
}

/**
 * This method saves the address by sending the address fields to the GAP service.
 *
 * @param {Object} req - sfra request object
 * @param {String} addressType - address form type
 * @param {Object} customer - current customer
 * @returns {Object} - save address response
 */
function saveAddress(req, addressType, customer) {
    var formType = addressType || req.querystring.formType || AddressValidatorConfig.ADDRESS_FORM_TYPE.ALL;
    var addressForm = addressHelper.getSubmittedForm(formType);

    // Checks if the form is valid
    if (!addressForm.valid) {
        return { valid: false };
    }

    // Address object to send to save address service call
    var addressObj = getSaveAddressObj(addressForm, formType, customer);
    // Response object from save address service call
    var saveAddressResult = profileAddressServices.saveAddress(addressObj);

    if (saveAddressResult.error) {
        var invalidFields = [];

        // Check if there is any invalid field error in the save address response
        if (saveAddressResult.error.message) {
            var errorCode = JSONHelper.parse(saveAddressResult.error.message).errorCode;
            invalidFields = getSaveAddressInvalidFields(errorCode);
        }

        return {
            valid : false,
            invalidFields : invalidFields,
            originalAddress : addressObj
        };
    }

    // Invalidating session object and getting the address list to save it in the session
    delete session.privacy.addressList;
    getAddressList(formType);

    return {
        valid : true,
        originalAddress: addressObj,
        result: saveAddressResult.parseJSON()
    };
}

/**
 * Returns the invalid fields list regarding to the save address service response
 *
 * @param {String} errorCode - service response error code
 * @returns {Object}
 */
function getSaveAddressInvalidFields(errorCode) {
    var invalidFields = [];

    // Checks if save address response and set the invalid fields
    switch (errorCode) {
        case "11":
            invalidFields.push(AddressValidatorConfig.SAVE_ADDRESS_MANDATORY_FIELDS.ADDRESS1);
            break;
        case "12":
            invalidFields.push(AddressValidatorConfig.SAVE_ADDRESS_MANDATORY_FIELDS.CITY);
            break;
        case "49":
            invalidFields.push(AddressValidatorConfig.SAVE_ADDRESS_MANDATORY_FIELDS.FIRST_NAME);
            break;
        case "50":
            invalidFields.push(AddressValidatorConfig.SAVE_ADDRESS_MANDATORY_FIELDS.LAST_NAME);
            break;
        case "82":
            invalidFields.push(AddressValidatorConfig.SAVE_ADDRESS_MANDATORY_FIELDS.POSTAL);
            break;
        case "83":
            invalidFields.push(AddressValidatorConfig.SAVE_ADDRESS_MANDATORY_FIELDS.PHONE);
            break;
    }

    return invalidFields;
}

/**
 * Constructs the payload object to send to save address service call
 *
 * @param {Object} addressForm
 * @param {String} addressType - address form type
 * @param {Object} customer - current customer
 * @returns {Object}
 */
function getSaveAddressObj(addressForm, addressType, customer) {
    return !empty(addressForm) ? {
        firstName: addressForm.firstName.value || "",
        lastName: addressForm.lastName.value || "",
        addressLine1: addressForm.address1.value || "",
        addressLine2: addressForm.address2.value || "",
        city: addressForm.city.value || "",
        zipCode: addressForm.postalCode.value || "",
        state: addressHelper.getPrefectureCode(addressForm),
        countryCode: addressForm.country.value.toUpperCase()
            || Site.getCustomPreferenceValue("countryCode").value,
        addressType: addressType,
        dayPhone: addressForm.phone.value || "",
        isGuest: !customer.raw.authenticated
    } : {};
}

/**
 * Returns only necessary fields for address list
 *
 * @param {Object} addressList - address list
 * @returns {String}
 */
function getAddressListObj(addressList) {
    if (empty(addressList)) {
        return "";
    }

    addressList = addressList.map(function (address) {
        return {
            fn: address.firstName,
            ln: address.lastName,
            a1: address.addressLine1,
            a2: address.addressLine2,
            city: address.city,
            state: address.state,
            country: address.countryCode,
            zip: address.zipCode,
            type: address.addressType,
            default: address.isDefaultAddress,
            phone: address.dayPhone,
            id: address.id
        };
    });

    return addressList;
}

/**
 * Creates stringified address list object to save in session
 *
 * @param {Object} addressList - address list
 * @returns {String}
 */
function getAddressListForSession(addressList) {
    var addressListArray = getAddressListObj(addressList);

    if (empty(addressListArray)) {
        return "";
    }

    // Stringify the address list with current time info
    var addressListObj = JSONHelper.stringify(
        {
            timestamp: Date.now(),
            addresses: addressListArray
        }
    );

    // If character count in object is bigger than 2000, we don't save it in session
    return addressListObj.length <= 2000 ? addressListObj : "";
}

/**
 * Checks if address lists session object is expired and returns it if it's not
 *
 * @returns {Object}
 */
function getAddressListFromSession() {
    if (!empty(session.privacy.addressList)) {
        var sessionAddressList = JSONHelper.parse(session.privacy.addressList);

        if (!empty(sessionAddressList.timestamp) && !empty(sessionAddressList.addresses)) {
            // Check if the necessary data is there and get timeout limit from the preference
            var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
            var sessionCustomCacheTimeout = preferenceHelper.getValue("sessionCustomCacheTimeout");

            if (sessionCustomCacheTimeout) {
                // Check if session is not expired (sessionCustomCacheTimeout * min)
                var timeoutLimitInMsec = 60000 * parseInt(sessionCustomCacheTimeout, 10);

                if (sessionAddressList.timestamp >= (Date.now() - timeoutLimitInMsec)) {
                    return {
                        expired: false,
                        addresses: sessionAddressList.addresses
                    };
                }
            }

        }
    }

    return {
        expired: true
    };
}

module.exports = {
    saveAddress: saveAddress,
    getAddressList: getAddressList
};
