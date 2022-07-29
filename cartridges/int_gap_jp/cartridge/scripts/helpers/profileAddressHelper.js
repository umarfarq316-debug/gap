"use strict";

// API Includes
const Site = require("dw/system/Site").getCurrent();

// Script module includes
const JSONHelper = require("*/cartridge/scripts/helpers/json");
const addressHelper = require("*/cartridge/scripts/helpers/addressHelper");
const profileAddressServices = require("*/cartridge/scripts/services/ProfileAddressServices");
const AddressValidatorConfig = require("*/cartridge/scripts/AddressValidatorConfig");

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
        return { validForm: false };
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
        dayPhone: addressForm.phone.value,
        isGuest: !customer.raw.authenticated
    } : {};
}

module.exports = {
    saveAddress: saveAddress
};
