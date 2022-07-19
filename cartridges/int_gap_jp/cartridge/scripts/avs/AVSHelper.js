"use strict";

// API Includes
var Logger = require("dw/system/Logger").getLogger("Checkout", "AddressValidator");
var Site = require("dw/system/Site").getCurrent();
var Resource = require("dw/web/Resource");

// script module includes
var preferences = require("*/cartridge/scripts/helpers/preference");
var APIConstants = require("*/cartridge/scripts/APIConstants");
var GapServicesManger = require("*/cartridge/scripts/services/GapServicesManager");
var { AVS_MATCH_ACCURACY, ADDRESS_FORM_TYPE, AVS_MANDATORY_FIELDS } = require("./ValidatorConfig");


module.exports = {
    /**
     * This method validates the address by sending the address fields to the AVS service.
     *
     * @param {Object} req - sfra request object
     * @returns {Object} - validation response
     */
    validateAddress: function (req) {
        var addressForm = this.getSubmittedForm(req);

        //checks if form is valid and returns error if not
        if (!this.validateForm(addressForm)) {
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
                    invalidFields: this.getMandatoryFormFields(),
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
        invalidFields = invalidFields.length > 0 ? invalidFields : this.getMandatoryFormFields();
        return {
            valid : false,
            invalidFields : invalidFields,
            originalAddress : addressObj
        };
    },

    /**
     * Validates the form by checking the mandatory form fields are not empty
     *
     * @param {Object} form - dw form
     * @returns {Boolean}
     */
    validateForm: function (form) {
        if (!empty(AVS_MANDATORY_FIELDS) && !empty(form)) {
            var mandatoryFormFields = this.getMandatoryFormFields();

            // checks if all the mandatory fields have values and are valid
            return mandatoryFormFields.every(function (formField) {
                var formID = formField.name;
                var fields = formID.split(".");

                // checks for the formField which is a nested form or included by the another form
                if (fields.length > 1) {
                    var newForm = form;

                    for (var key of fields) {
                        newForm = newForm[key];
                        if (newForm == null) {
                            break;
                        }
                    }
                    return newForm != null && newForm.valid;
                }

                return form[formID].valid;
            });
        }

        return false;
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
            return GapServicesManger.post(APIConstants.AVS_SERVICE)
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
     * Gets the mandatory form fields from the config
     *
     * @returns {Array}
     */
    getMandatoryFormFields: function () {
        return Object.keys(AVS_MANDATORY_FIELDS).map(function (key) {
            return AVS_MANDATORY_FIELDS[key];
        });
    },

    /**
     * Gets the dw session form based on the form type submitted
     *
     * @param {Object} req - sfra request object
     * @returns
     */
    getSubmittedForm: function (req) {
        var server = require("server");
        var formType = req.querystring.formType;

        //checks for the formType parameter and returns the relevant dw form
        switch (formType) {
            case ADDRESS_FORM_TYPE.SHIPPING:
                var shippingForm = server.forms.getForm("shipping");
                return shippingForm.shippingAddress.addressFields;
            case ADDRESS_FORM_TYPE.BILLING:
                var billingForm = server.forms.getForm("billing");
                return billingForm.addressFields;
            case ADDRESS_FORM_TYPE.CUSTOMER:
                return server.forms.getForm("address");
            default:
                // returns null if parameter formType not submitted
                return {};
        }
    },

    /**
     * Gets the numerical code of the selected prefecture.
     *
     * @param {Object} addressForm
     * @returns {String}
     */
    getPrefectureCode: function (addressForm) {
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
            stateProvinceCode: this.getPrefectureCode(addressForm),
            countryCode : addressForm.country.value.toUpperCase()
                || Site.getCustomPreferenceValue("countryCode").value
        } : {};
    }
};
