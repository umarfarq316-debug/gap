"use strict";

// API Includes
const Logger = require("dw/system/Logger");
const Resource = require("dw/web/Resource");

// Script module includes
const APIConstants = require("*/cartridge/scripts/APIConstants");
const GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");


/**
 * This method builds the HTTP call to get saved address service and returns the address
 *
 * @param {String} addressId - address id
 * @returns {Object}
 */
function getAddress(addressId) {
    var AuthHelper = require("*/cartridge/scripts/login/auth");
    var serviceHelper = require("*/cartridge/scripts/helpers/serviceHelper");

    try {
        var SEPARATOR = "/";
        var headers = serviceHelper.getProfileServiceHeaders(APIConstants.ADDRESS_GET_SERVICE);
        var externalCustomerID = AuthHelper.getExternalCustomerID();

        if (empty(headers) || empty(externalCustomerID)) {
            return { error: true };
        }

        var path = SEPARATOR + externalCustomerID + APIConstants.ADDRESS_SERVICE_ENDPOINT + SEPARATOR + addressId;

        // HTTP call to Address service
        return GapServicesManager.get(APIConstants.ADDRESS_GET_SERVICE)
            .setPath(path)
            .setHeaders(headers)
            .send({});
    } catch (err) {
        Logger.error(err);

        return {
            error: true,
            message: err.toString()
        };
    }
}

/**
 * This method builds the HTTP call to get saved addresses service and returns the address list
 *
 * @param {String} addressType - address type
 * @param {string} countryCode - the associated Site countryCode
 * @returns {Object}
 */
function getAddressList(addressType, countryCode) {
    var AuthHelper = require("*/cartridge/scripts/login/auth");
    var serviceHelper = require("*/cartridge/scripts/helpers/serviceHelper");

    try {
        var SEPARATOR = "/";
        var headers = serviceHelper.getProfileServiceHeaders(APIConstants.ADDRESSES_GET_SERVICE);
        var externalCustomerID = AuthHelper.getExternalCustomerID();

        if (empty(headers) || empty(externalCustomerID)) {
            return { error: true };
        }

        var path = SEPARATOR + externalCustomerID + APIConstants.ADDRESS_SERVICE_ENDPOINT + "?addressType=" + addressType + "&countryCode=" + countryCode;

        // HTTP call to Address service
        return GapServicesManager.get(APIConstants.ADDRESSES_GET_SERVICE)
            .setPath(path)
            .setHeaders(headers)
            .send({});
    } catch (err) {
        Logger.error(err);

        return {
            error: true,
            message: err.toString()
        };
    }
}

/**
 * This method builds the HTTP call to save address service and post the address
 *
 * @param {Object} addressObj - address object to be sent to save address service
 * @returns {Object}
 */
function saveAddress(addressObj) {
    var AuthHelper = require("*/cartridge/scripts/login/auth");
    var serviceHelper = require("*/cartridge/scripts/helpers/serviceHelper");

    // Checks the address object and prevents the HTTP call if address fields are empty
    if (empty(addressObj)) {
        Logger.error(Resource.msg("error.address.not.found", "avs", null));

        return { error: true };
    }

    try {
        var SEPARATOR = "/";
        var headers = serviceHelper.getProfileServiceHeaders(APIConstants.ADDRESS_POST_SERVICE);
        var externalCustomerID = AuthHelper.getExternalCustomerID();

        if (empty(headers) || empty(externalCustomerID)) {
            return { error: true };
        }

        var path = SEPARATOR + externalCustomerID + APIConstants.ADDRESS_SERVICE_ENDPOINT + "?marketCode=" + addressObj.countryCode;

        // HTTP call to Address service
        return GapServicesManager.post(APIConstants.ADDRESS_POST_SERVICE)
            .setPath(path)
            .setHeaders(headers)
            .send({ body: addressObj });
    } catch (err) {
        Logger.error(err);

        return {
            error: true,
            message: err.toString()
        };
    }
}

/**
 * This method builds the HTTP call to update address service and post the address
 *
 * @param {Object} addressObj - address object to be sent to update address service
 * @returns {Object}
 */
function updateAddress(addressObj) {
    var AuthHelper = require("*/cartridge/scripts/login/auth");
    var serviceHelper = require("*/cartridge/scripts/helpers/serviceHelper");

    // Checks the address object and prevents the HTTP call if address fields are empty
    if (empty(addressObj)) {
        Logger.error(Resource.msg("error.address.not.found", "avs", null));

        return { error: true };
    }

    try {
        var SEPARATOR = "/";
        var headers = serviceHelper.getProfileServiceHeaders(APIConstants.ADDRESS_UPDATE_SERVICE);
        var externalCustomerID = AuthHelper.getExternalCustomerID();

        if (empty(headers) || empty(externalCustomerID)) {
            return { error: true };
        }

        var path = SEPARATOR + externalCustomerID + APIConstants.ADDRESS_SERVICE_ENDPOINT + SEPARATOR + addressObj.addressId + "?marketCode=" + addressObj.countryCode;
        headers["Accept"] = APIConstants.CONTENT_TYPE_JSON;
        headers["X-HTTP-Method-Override"] = APIConstants.HTTPMethodPATCH;
        headers["externalCustomerId"] = externalCustomerID;

        // HTTP call to Address service
        return GapServicesManager.put(APIConstants.ADDRESS_UPDATE_SERVICE)
            .setPath(path)
            .setHeaders(headers)
            .send({ body: addressObj });
    } catch (err) {
        Logger.error(err);

        return {
            error: true,
            message: err.toString()
        };
    }
}

/**
 * This method builds the HTTP call to delete address service
 *
 * @param {String} addressId - address id
 * @returns {Object}
 */
function deleteAddress(addressId) {
    var AuthHelper = require("*/cartridge/scripts/login/auth");
    var serviceHelper = require("*/cartridge/scripts/helpers/serviceHelper");

    // Checks the address object and prevents the HTTP call if address fields are empty
    if (empty(addressId)) {
        Logger.error(Resource.msg("error.address.not.found", "avs", null));

        return { error: true };
    }

    try {
        var SEPARATOR = "/";
        var headers = serviceHelper.getServiceHeaders(APIConstants.ADDRESS_DELETE_SERVICE);
        var externalCustomerID = AuthHelper.getExternalCustomerID();

        var serviceProfileHeaders = serviceHelper.getProfileServiceHeaders(APIConstants.CC_SAVE_SERVICE);
        headers["X-Profile-Api-Version"] = serviceProfileHeaders["X-Profile-Api-Version"];
        headers["X-App-Name"] = serviceProfileHeaders["X-App-Name"];

        if (empty(headers) || empty(externalCustomerID)) {
            return { error: true };
        }

        var path = SEPARATOR + externalCustomerID + APIConstants.ADDRESS_SERVICE_ENDPOINT + SEPARATOR + addressId;

        // HTTP call to Address service
        return GapServicesManager.delete(APIConstants.ADDRESS_DELETE_SERVICE)
            .setPath(path)
            .setHeaders(headers)
            .send({});
    } catch (err) {
        Logger.error(err);

        return {
            error: true,
            message: err.toString()
        };
    }
}

module.exports = {
    getAddress: getAddress,
    getAddressList: getAddressList,
    saveAddress: saveAddress,
    updateAddress: updateAddress,
    deleteAddress: deleteAddress
};
