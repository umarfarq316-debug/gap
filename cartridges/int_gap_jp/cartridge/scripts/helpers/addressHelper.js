"use strict";

// API Includes
const Logger = require("dw/system/Logger");

// Script module includes
var server = require("server");
const AddressValidatorConfig = require("*/cartridge/scripts/AddressValidatorConfig");

/**
 * Validates the customer input address
 *
 * @param {String} formType - address form type
 * @returns {Object} - validation response
 */
function validate(formType) {
    var addressValidationHelper = require("*/cartridge/scripts/helpers/addressValidationHelper");

    return addressValidationHelper.validateAddress(formType);
}

/**
 * Gets the mandatory form fields from the config
 *
 * @param {Object} mandatoryFields - mandatory form fields
 * @returns {Array}
 */
function getMandatoryFormFields(mandatoryFields) {
    return Object.keys(mandatoryFields).map(function (key) {
        return mandatoryFields[key];
    });
}

/**
 * Gets the dw session form based on the form type submitted
 *
 * @param {String} formType - address form type
 * @returns
 */
function getSubmittedForm(formType) {

    // Checks for the formType parameter and returns the relevant dw form
    switch (formType) {
        case AddressValidatorConfig.ADDRESS_FORM_TYPE.SHIPPING:
            var shippingForm = server.forms.getForm("shipping");
            return shippingForm.shippingAddress.addressFields;
        case AddressValidatorConfig.ADDRESS_FORM_TYPE.BILLING:
            var billingForm = server.forms.getForm("billing");
            return billingForm.addressFields;
        case AddressValidatorConfig.ADDRESS_FORM_TYPE.CUSTOMER:
            return server.forms.getForm("address");
        default:
            // Returns null if parameter formType not submitted
            return {};
    }
}

/**
 * Returns state code from prefectureName
 * @param { String } prefectureName
 * @returns { Number } state code
 */
function getStateCode(prefectureName) {
    var billing = server.forms.getForm("billing");
    var stateOption = billing.addressFields.states.stateCode.options.find(function (option) {
        return option.label == prefectureName;
    });
    //fallback if faulty data received from legacy or saved Addresses
    if (!empty(stateOption) && "id" in stateOption && !empty(stateOption.id)) {
        stateOption.id = stateOption.id.length == 1 ? "0" + stateOption.id : stateOption.id;
    }
    return (!empty(stateOption) && !empty(stateOption.id)) ? stateOption.id : "";
}

/**
 * Gets the numerical code of the selected prefecture.
 *
 * @param {Object} addressForm
 * @returns {String}
 */
function getPrefectureCode(addressForm) {
    try {
        var prefectureForm = addressForm.states.stateCode;
        var prefectureValue = !empty(prefectureForm) ? prefectureForm.value : null;

        if (!empty(prefectureValue)) {
            var selectedPrefectures = prefectureForm.options.filter(function (option) {
                return option.selected || option.value === prefectureValue;
            });

            return selectedPrefectures.length > 0 ? selectedPrefectures[0].id : prefectureForm.options[0].id;
        }

        return "";
    } catch (error) {
        Logger.error(error);

        return "";
    }
}

/**
 * Helper method to get the prefecture name from the state code
 * @param {*} prefectureCode
 * @return {*}
 */
function getPrefectureName(prefectureCode) {
    var billing = server.forms.getForm("billing");
    var prefectures = billing.addressFields.states;
    var stateOption = prefectures.stateCode.options.find(function (option) {
        return option.id == prefectureCode;
    });

    return stateOption && stateOption.value ? stateOption.value : "";
}

/**
 * Helper method to get edit address form
 * @param {Object} addressForm
 * @param {Object} address
 * @return {Object}
 */
function getEditAddressObject(addressForm, address) {
    var stateCodes = addressForm.states.stateCode.options;
    var stateCode = stateCodes[address.state] ? stateCodes[address.state].value : "";

    return {
        addressId: address.addressId,
        address1: address.addressLine1,
        address2: address.addressLine2,
        city: address.city,
        firstName: address.firstName,
        lastName: address.lastName,
        phone: address.dayPhone,
        postalCode: address.zipCode,
        stateCode: stateCode,
        defaultAddress: address.defaultAddress,
        country: address.countryCode
    };
}

module.exports = {
    validate: validate,
    getMandatoryFormFields: getMandatoryFormFields,
    getSubmittedForm: getSubmittedForm,
    getStateCode: getStateCode,
    getPrefectureCode: getPrefectureCode,
    getPrefectureName: getPrefectureName,
    getEditAddressObject: getEditAddressObject
};
