"use strict";

// API Includes
const Site = require("dw/system/Site").getCurrent();

// Script module includes
const JSONHelper = require("*/cartridge/scripts/helpers/json");
const addressHelper = require("*/cartridge/scripts/helpers/addressHelper");
const sessionHelper = require("*/cartridge/scripts/helpers/sessionHelper");
const profileAddressServices = require("*/cartridge/scripts/services/ProfileAddressServices");
const AddressValidatorConfig = require("*/cartridge/scripts/AddressValidatorConfig");
const arrayUtils = require("*/cartridge/scripts/util/array");
var filterAddressFields = require("*/cartridge/scripts/helpers/filterAddressFields");

/**
 * This method get an address of a customer from the GAP service.
 *
 * @param {String} addressId - address id
 * @returns {Object} - get address response
 */
function getAddress(addressId) {
    var addressFromSession = getAddressFromSession(addressId);

    if (!addressFromSession.expired && !empty(addressFromSession.address)) {
        return {
            valid: true,
            address: convertSessionAddressObj(addressFromSession.address)
        };
    }

    var address;
    var addressResult = profileAddressServices.getAddress(addressId);

    if (addressResult.error) {
        // Invalid API call
        return {
            valid: false,
            address: address
        };
    }

    // Gets the address
    var addressObj = JSONHelper.parse(addressResult.response);

    if (addressObj) {
        return {
            valid: true,
            address: getAddressObj(addressObj)
        };
    }

    return {
        valid: false,
        address: address
    };
}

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

        // Check if there is any invalid field error in the save address response
        var errorType;
        if (addressListResult.error.message) {
            var errorMessage = JSONHelper.parse(addressListResult.error.message);
            var errorCode = errorMessage.errorCode ? errorMessage.errorCode : "";
            errorType = handleAddressServiceErrors(errorCode);
        }

        return {
            valid: false,
            errorType: errorType,
            addressList: addressList,
        };
    }

    // Gets the addressList
    // API returns an object if there is only one address, otherwise an array
    var addressListObj = JSONHelper.parse(addressListResult.response);
    if (addressListObj.length) {
        addressList = addressListObj;

        var defaultAddress = arrayUtils.find(addressList, function (address) {
            return address.defaultAddress;
        });

        var shippingAddressList = addressList.filter(function (address) {
            return address.addressType === AddressValidatorConfig.ADDRESS_FORM_TYPE.SHIPPING;
        });

        if (empty(defaultAddress) && addressList.length > 0 && shippingAddressList.length > 0) {
            // Set the first shipping address as default if there is no default address
            var setAddressDefaultResponse = setAddressDefault(addressType, shippingAddressList[0]);

            if (setAddressDefaultResponse.valid) {
                addressListObj = setAddressDefaultResponse.addressList;
                session.privacy.addressList = sessionHelper.createSessionCustomCacheObj(addressListObj);
            }
        } else {
            addressListObj = getAddressListObj(addressList);
            session.privacy.addressList = getAddressListForSession(addressList);
        }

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
 * @param {String} formType - address form type
 * @param {String} saveAddressType - save address type
 * @param {Object} customer - current customer
 * @param {String} addressVerifiedStatus - address verification status
 * @returns {Object} - save address response
 */
function saveAddress(formType, saveAddressType, customer, addressVerifiedStatus) {
    formType = formType || AddressValidatorConfig.ADDRESS_FORM_TYPE.ALL;
    var addressForm = addressHelper.getSubmittedForm(formType);

    // Checks if the form is valid
    if (!addressForm.valid) {
        return { valid: false };
    }

    // Address object to send to save address service call
    saveAddressType = saveAddressType || AddressValidatorConfig.ADDRESS_FORM_TYPE.ALL;
    var addressObj = getSaveAddressObj(addressForm, saveAddressType, customer, addressVerifiedStatus);
    filterAddressFields.sanitizeSaveAddressFields(addressObj);

    // Response object from save address service call
    var saveAddressResult = profileAddressServices.saveAddress(addressObj);

    if (saveAddressResult.error) {
        var invalidFields = [];

        // Check if there is any invalid field error in the save address response
        if (saveAddressResult.error.message) {
            var errorMessage = JSONHelper.parse(saveAddressResult.error.message);
            var errorCode = errorMessage.errorCode ? errorMessage.errorCode : "";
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
    var addressListResponse = getAddressList(saveAddressType);

    // Set the address default if there is only one address
    if (addressListResponse.valid && addressListResponse.addressList.length === 1 &&  !addressListResponse.addressList[0].default) {
        var address = convertSessionAddressObj(addressListResponse.addressList[0]);
        setAddressDefault(saveAddressType, address);
    }

    return {
        valid : true,
        originalAddress: addressObj,
        result: saveAddressResult.parseJSON()
    };
}

/**
 * This method updates the address by sending the address fields to the GAP service.
 *
 * @param {String} formType - address form type
 * @param {String} updateAddressType - update address type
 * @param {Object} customer - current customer
 * @param {String} addressVerifiedStatus - address verification status
 * @returns {Object} - save address response
 */
function updateAddress(formType, updateAddressType, customer, addressVerifiedStatus) {
    formType = formType || AddressValidatorConfig.ADDRESS_FORM_TYPE.ALL;
    var addressForm = addressHelper.getSubmittedForm(formType);

    // Checks if the form is valid
    if (!addressForm.valid) {
        return { valid: false };
    }

    // Address object to send to update address service call
    updateAddressType = updateAddressType || AddressValidatorConfig.ADDRESS_FORM_TYPE.ALL;
    var addressObj = getSaveAddressObj(addressForm, updateAddressType, customer, addressVerifiedStatus);
    // Response object from update address service call
    var updateAddressResult = profileAddressServices.updateAddress(addressObj);

    if (updateAddressResult.error) {
        var invalidFields = [];

        // Check if there is any invalid field error in the update address response
        if (updateAddressResult.error.message) {
            var errorMessage = JSONHelper.parse(updateAddressResult.error.message);
            var errorCode = errorMessage.errorCode ? errorMessage.errorCode : "";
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
    getAddressList(updateAddressType);

    return {
        valid : true,
        originalAddress: addressObj,
        result: updateAddressResult.parseJSON()
    };
}

/**
 * This method deletes the address in the GAP service.
 *
 * @param {String} addressId - address id
 * @param {String} addressType - address type
 * @returns {Object} - save address response
 */
function deleteAddress(addressId, addressType) {
    // Checks if the request is valid
    if (empty(addressId)) {
        return { valid: false };
    }

    // Response object from delete address service call
    var deleteAddressResult = profileAddressServices.deleteAddress(addressId);

    if (deleteAddressResult.error) {
        return {
            valid : false,
            addressId : addressId
        };
    }

    // Invalidating session object and getting the address list to save it in the session
    delete session.privacy.addressList;
    getAddressList(addressType);

    return {
        valid : true,
        addressId : addressId,
        result: deleteAddressResult.parseJSON()
    };
}

/**
 * This method sets the address as default in the GAP service.
 *
 * @param {String} addressType - address form type
 * @param {Object} address - address object
 * @returns {Object} - set address default response
 */
function setAddressDefault(addressType, address) {
    addressType = addressType || AddressValidatorConfig.ADDRESS_FORM_TYPE.ALL;

    address.defaultAddress = true;
    var setAddressDefaultResult = profileAddressServices.updateAddress(address);

    if (setAddressDefaultResult.error) {
        return {
            valid : false
        };
    }

    // Invalidating session object and getting the address list to save it in the session
    delete session.privacy.addressList;

    var addressList = [];
    var addressListResult = getAddressList(addressType);
    if (addressListResult.valid) {
        addressList = addressListResult.addressList;
    }

    return {
        valid : true,
        result: setAddressDefaultResult.parseJSON(),
        addressList: addressList
    };

}

/**
 * Returns the error type regarding to the address service response
 *
 * @param {String} errorCode - service response error code
 * @returns {String}
 */
function handleAddressServiceErrors(errorCode) {
    var errorType;

    // Checks save address response error code and set the invalid fields
    switch (errorCode.toString()) {
        case "13":
            errorType = AddressValidatorConfig.ADDRESS_SERVICE_ERROR_TYPES.NO_ADDRESS_FOUND;
            break;
        case "93":
            errorType = AddressValidatorConfig.ADDRESS_SERVICE_ERROR_TYPES.NOT_AUTHORIZED;
            break;
        default:
            errorType = AddressValidatorConfig.ADDRESS_SERVICE_ERROR_TYPES.SERVICE_ERROR;
            break;
    }

    return errorType;
}

/**
 * Returns the invalid fields list regarding to the save address service response
 *
 * @param {String} errorCode - service response error code
 * @returns {Object}
 */
function getSaveAddressInvalidFields(errorCode) {
    var invalidFields = [];

    // Checks save address response error code and set the invalid fields
    switch (errorCode.toString()) {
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
        case "56":
            invalidFields.push(AddressValidatorConfig.SAVE_ADDRESS_MANDATORY_FIELDS.POSTAL);
            break;
        case "57":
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
 * @param {String} addressVerifiedStatus - address verification status
 * @returns {Object}
 */
function getSaveAddressObj(addressForm, addressType, customer, addressVerifiedStatus) {
    var Enums = require("*/cartridge/scripts/helpers/enum");

    if (addressVerifiedStatus) {
        // Address Verification service returns VERIFIED value but Save Address service accepts USER_VERIFIED value
        addressVerifiedStatus = addressVerifiedStatus === Enums.AVS_STATUS.Verified ? Enums.AVS_STATUS.UserVerified : addressVerifiedStatus;
    } else {
        addressVerifiedStatus = Enums.AVS_STATUS.NotVerified;
    }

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
        isGuest: !customer.raw.authenticated,
        defaultAddress: addressForm.defaultAddress.value || false,
        addressVerifiedStatus: addressVerifiedStatus,
        addressId: addressForm.addressId.value || ""
    } : {};
}

/**
 * Returns only necessary fields for address list
 *
 * @param {Object} addressList - address list
 * @returns {Object}
 */
function getAddressListObj(addressList) {
    if (empty(addressList)) {
        return {};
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
            zip: address.zipCode.includes("-") ? address.zipCode : address.zipCode.slice(0, 3) + "-" + address.zipCode.slice(3),
            type: address.addressType,
            default: address.defaultAddress,
            phone: address.dayPhone,
            id: address.addressId
        };
    });

    return addressList;
}

/**
 * Constructs the payload object for address service calls
 *
 * @param {Object} address - address
 * @returns {Object}
 */
function getAddressObj(address) {
    return {
        firstName: address.firstName,
        lastName: address.lastName,
        addressLine1: address.addressLine1,
        addressLine2: address.addressLine2,
        city: address.city,
        state: address.state,
        countryCode: address.countryCode,
        zipCode: address.zipCode,
        addressType: address.addressType,
        defaultAddress: address.defaultAddress,
        dayPhone: address.dayPhone,
        addressId: address.addressId
    };
}

/**
 * Convert session address object into address object for address service calls
 *
 * @param {Object} address - address
 * @returns {Object}
 */
function convertSessionAddressObj(address) {
    return {
        firstName: address.fn,
        lastName: address.ln,
        addressLine1: address.a1,
        addressLine2: address.a2,
        city: address.city,
        state: address.state,
        countryCode: address.country,
        zipCode: address.zip,
        addressType: address.type,
        defaultAddress: address.default,
        dayPhone: address.phone,
        addressId: address.id
    };
}

/**
 * Creates stringified address list object to save in session
 *
 * @param {Object} addressList - address list
 * @returns {String}
 */
function getAddressListForSession(addressList) {
    var addressListArray = getAddressListObj(addressList);

    return sessionHelper.createSessionCustomCacheObj(addressListArray);
}

/**
 * Checks if address lists session object is expired and returns it
 *
 * @returns {Object}
 */
function getAddressListFromSession() {
    if (!empty(session.privacy.addressList)) {
        var sessionAddressList = JSONHelper.parse(session.privacy.addressList);

        if (!empty(sessionAddressList.timestamp) && !empty(sessionAddressList.obj)) {
            if (!sessionHelper.isSessionCustomCacheExpired(sessionAddressList.timestamp)) {
                return {
                    expired: false,
                    addresses: sessionAddressList.obj
                };
            }
        }
    }

    return {
        expired: true
    };
}

/**
 * Checks if address lists session object is expired and returns the address
 *
 * @returns {Object}
 */
function getAddressFromSession(addressId) {
    if (!empty(addressId)) {
        var sessionAddressList = getAddressListFromSession();

        if (!sessionAddressList.expired) {
            return {
                expired: false,
                address: arrayUtils.find(sessionAddressList.addresses, function (address) {
                    return address.id === addressId;
                })
            };
        }
    }

    return {
        expired: true
    };
}

module.exports = {
    getAddress: getAddress,
    getAddressList: getAddressList,
    setAddressDefault: setAddressDefault,
    saveAddress: saveAddress,
    updateAddress: updateAddress,
    deleteAddress: deleteAddress
};
