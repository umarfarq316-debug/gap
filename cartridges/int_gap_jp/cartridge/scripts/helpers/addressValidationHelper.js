"use strict";

// API Includes
var Logger = require("dw/system/Logger");
var Site = require("dw/system/Site").getCurrent();
var Resource = require("dw/web/Resource");

// script module includes
var preferences = require("*/cartridge/scripts/helpers/preference");
var APIConstants = require("*/cartridge/scripts/APIConstants");
var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
var addressHelper = require("*/cartridge/scripts/helpers/addressHelper");
var { ADDRESS_FORM_TYPE, AVS_MATCH_ACCURACY, AVS_MANDATORY_FIELDS } = require("../AddressValidatorConfig");


module.exports = {
    /**
     * This method validates the address by sending the address fields to the AVS service.
     *
     * @param {Object} req - sfra request object
     * @param {String} addressType - address form type
     * @returns {Object} - validation response
     */
    validateAddress: function (req, addressType) {
        var formType = addressType || req.querystring.formType || ADDRESS_FORM_TYPE.ALL;
        var addressForm = addressHelper.getSubmittedForm(formType);

        // Checks if the form is valid
        if (!addressForm.valid) {
            return { validForm: false };
        }

        // address object to send to AVS service call
        var addressObj = this.getAddressObj(addressForm);

        // response object from AVS service call
        var validationResult = this.getValidationResult(addressObj);

        var resultObj = validationResult.error == null ? validationResult.parseJSON() : validationResult;
        var matchAccuracy = !empty(resultObj) ? resultObj.matchAccuracy : "";

        // checks for the address match accuracy, and returns the appropriate response
        switch (matchAccuracy) {
            case AVS_MATCH_ACCURACY.APPROXIMATE_MATCH_FOUND:
            case AVS_MATCH_ACCURACY.ADDRESS_LINE_SUGGESTIONS_FOUND:
            case AVS_MATCH_ACCURACY.LAST_LINE_SUGGESTIONS_FOUND:
            case AVS_MATCH_ACCURACY.NO_MATCH_FOUND:
                return this.getAddressChangeResponse(addressObj, resultObj);
            case AVS_MATCH_ACCURACY.MATCH_FOUND:
                // exact match
                return {
                    valid : true,
                    originalAddress: addressObj
                };
            default:
                // set all the mandatory fields are invalid
                // if match accuracy not found, or in-case of service failure
                return {
                    valid : false,
                    invalidFields: addressHelper.getMandatoryFormFields(AVS_MANDATORY_FIELDS),
                    originalAddress: addressObj
                };
        }
    },

    /**
     * Checks the address change status from AVS response and returns the fields to be fixed or invalid fields
     * if no address change status found, then returns all the mandatory fields.
     *
     * @param {Object} addressObj - address object
     * @param {Object} resultObj - AVS response object
     * @returns {Object}
     */
    getAddressChangeResponse: function (addressObj, resultObj) {
        var invalidFields = [];

        // checks if avs response has addressChange status and returns the suggested field to be corrected/changed
        if (!empty(resultObj) && !empty(resultObj.addressChangeStatus)) {
            var addrChangeStatus = resultObj.addressChangeStatus;

            if (addrChangeStatus.addressLineChanged) {
                invalidFields.push(AVS_MANDATORY_FIELDS.ADDRESS1);
            }

            if (addrChangeStatus.cityNameChanged) {
                invalidFields.push(AVS_MANDATORY_FIELDS.CITY);
            }

            if (addrChangeStatus.postalCodeChanged) {
                invalidFields.push(AVS_MANDATORY_FIELDS.POSTAL);
            }

            if (addrChangeStatus.stateCodeChanged) {
                invalidFields.push(AVS_MANDATORY_FIELDS.STATE);
            }
        }

        // if no field change status found, then assume all the mandatory fields need to be fixed
        invalidFields = invalidFields.length > 0 ? invalidFields : addressHelper.getMandatoryFormFields(AVS_MANDATORY_FIELDS);
        return {
            valid : false,
            invalidFields : invalidFields,
            originalAddress : addressObj
        };
    },

    /**
     * This method builds the HTTP call to AVS service and post the address to verify
     *
     * @param {Object} addressObj - address object to be sent to AVS service
     * @returns {Object}
     */
    getValidationResult : function (addressObj) {
        // checks the address object and prevents the HTTP call if address fields are empty
        if (empty(addressObj)) {
            Logger.error(Resource.msg("error.address.not.found", "avs", null));
            return { error: true };
        }

        try {
            // preferences
            var apiKey = preferences.getValue("gapApigeeApiKey");

            // HTTP call to AVS service
            return GapServicesManager.post(APIConstants.AVS_SERVICE)
                .setPath(APIConstants.AVS_SERVICE_ENDPOINT)
                .setHeaders({
                    "Content-Type": APIConstants.CONTENT_TYPE_JSON,
                    "ApiKey": apiKey
                })
                .send({ body: { address: addressObj } });
        } catch (err) {
            Logger.error(err);

            return {
                error: true,
                message: err.toString()
            };
        }
    },

    /**
     * Constructs the payload object to send to AVS service call
     *
     * @param {Object} addressForm
     * @returns {Object}
     */
    getAddressObj: function (addressForm) {
        return !empty(addressForm) ? {
            addressLine1 : addressForm.address1.value || "",
            addressLine2 : addressForm.address2.value || "",
            cityName : addressForm.city.value || "",
            postalCode : addressForm.postalCode.value || "",
            stateProvinceCode: addressHelper.getPrefectureCode(addressForm),
            countryCode : addressForm.country.value.toUpperCase()
                || Site.getCustomPreferenceValue("countryCode").value
        } : {};
    }
};
