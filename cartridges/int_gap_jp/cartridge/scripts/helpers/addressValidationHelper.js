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
var AddressValidatorConfig = require("*/cartridge/scripts/AddressValidatorConfig");
var JSONHelper = require("*/cartridge/scripts/helpers/json");

module.exports = {
    /**
     * This method validates the address by sending the address fields to the AVS service.
     *
     * @param {String} formType - address form typ
     * @returns {Object} - validation response
     */
    validateAddress: function (formType) {
        var Enums = require("*/cartridge/scripts/helpers/enum");
        var BasketMgr = require('dw/order/BasketMgr');
        var validationResult;
        var basket = BasketMgr.getCurrentBasket();
        var bopisFlags = require('*/cartridge/scripts/helpers/bopisInventoryHelper').getBopisFlags(basket);
        if (bopisFlags.purePickup) {
            var shipment = basket.getDefaultShipment && basket.getDefaultShipment();
            if (formType === AddressValidatorConfig.ADDRESS_FORM_TYPE.BILLING) {
                var addressForm = addressHelper.getSubmittedForm(formType);

                // Checks if the form is valid
                if (!addressForm.valid) {
                    return { validForm: false };
                }

                // address object to send to AVS service call
                var addressObj = this.getAddressObj(addressForm);
                require("dw/system/Transaction").wrap(function () {
                    var addr = shipment.shippingAddress || shipment.createShippingAddress();
                    addr.setFirstName(addressForm.firstName.htmlValue || "");
                    addr.setLastName(addressForm.lastName.htmlValue || "");
                    addr.setAddress1(addressObj.addressLine1);
                    addr.setAddress2(addressObj.addressLine2);
                    addr.setCity(addressObj.cityName);
                    addr.setPostalCode(addressObj.postalCode);
                    addr.setStateCode(addressObj.stateCode);
                    addr.setCountryCode(addressObj.countryCode);
                    addr.setPhone(addressForm.phone.htmlValue || "");
                });
                if (!addressObj.stateCode) {
                    return { valid : false, invalidAddressMessage : Resource.msg("address.service.invalid.address.error", "address", null) };
                }
                // response object from AVS service call
                validationResult = this.getValidationResult(addressObj);
            } else {
                // var tempshipment = basket.getDefaultShipment && basket.getDefaultShipment();
                addressObj = {
                    addressLine1 : shipment.shippingAddress.address1 || "",
                    addressLine2 : shipment.shippingAddress.address2 || "",
                    cityName : shipment.shippingAddress.city || "",
                    postalCode : shipment.shippingAddress.postalCode || "",
                    stateCode : shipment.shippingAddress.stateCode || "",
                    countryCode : shipment.shippingAddress.countryCode.value || ""
                };
                //shipping form case for bopis
                // if (false) {
                // skip shipping AVS, or validate using store address
                validationResult = this.getValidationResult(addressObj);
            }
        } else {
            // run normal shipping AVS
            var addressForm = addressHelper.getSubmittedForm(formType);

            // Checks if the form is valid
            if (!addressForm.valid) {
                return { validForm: false };
            }

            // address object to send to AVS service call
            var addressObj = this.getAddressObj(addressForm);

            if (!addressObj.stateCode) {
                return { valid : false, invalidAddressMessage : Resource.msg("address.service.invalid.address.error", "address", null) };
            }
            // response object from AVS service call
            validationResult = this.getValidationResult(addressObj);
        }

        var resultObj = validationResult.error == null ? validationResult.parseJSON() : validationResult;
        var matchAccuracy = !empty(resultObj) ? resultObj.matchAccuracy : "";

        // checks for the address match accuracy, and returns the appropriate response
        switch (matchAccuracy) {
            case AddressValidatorConfig.AVS_MATCH_ACCURACY.ADDRESS_LINE_SUGGESTIONS_FOUND:
            case AddressValidatorConfig.AVS_MATCH_ACCURACY.LAST_LINE_SUGGESTIONS_FOUND:
            case AddressValidatorConfig.AVS_MATCH_ACCURACY.NO_MATCH_FOUND:
                return this.getAddressChangeResponse(addressObj, resultObj);
            case AddressValidatorConfig.AVS_MATCH_ACCURACY.APPROXIMATE_MATCH_FOUND:
            case AddressValidatorConfig.AVS_MATCH_ACCURACY.MATCH_FOUND:
                // exact match
                return {
                    valid : true,
                    originalAddress: addressObj,
                    addressVerifiedStatus: !empty(resultObj) && !empty(resultObj.normalizedAddress) ? resultObj.normalizedAddress.verificationStatus : Enums.AVS_STATUS.NotVerified
                };
            default:
                return {
                    valid : false,
                    originalAddress: addressObj,
                    addressVerifiedStatus: !empty(resultObj) && !empty(resultObj.normalizedAddress) ? resultObj.normalizedAddress.verificationStatus : Enums.AVS_STATUS.NotVerified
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
        var Enums = require("*/cartridge/scripts/helpers/enum");
        var invalidFields = [];

        // checks if avs response has addressChange status and returns the suggested field to be corrected/changed
        if (!empty(resultObj) && !empty(resultObj.addressChangeStatus)) {
            var addrChangeStatus = resultObj.addressChangeStatus;

            if (addrChangeStatus.addressLineChanged) {
                invalidFields.push(AddressValidatorConfig.AVS_MANDATORY_FIELDS.ADDRESS1);
            }

            if (addrChangeStatus.cityNameChanged) {
                invalidFields.push(AddressValidatorConfig.AVS_MANDATORY_FIELDS.CITY);
            }

            if (addrChangeStatus.postalCodeChanged) {
                invalidFields.push(AddressValidatorConfig.AVS_MANDATORY_FIELDS.POSTAL);
            }

            if (addrChangeStatus.stateCodeChanged) {
                invalidFields.push(AddressValidatorConfig.AVS_MANDATORY_FIELDS.STATE);
            }
        }

        // if no field change status found, then assume all the mandatory fields need to be fixed
        var invalidavsresponse = invalidFields.length > 0 ? invalidFields : "";
        invalidFields = invalidFields.length > 0 ? invalidFields : addressHelper.getMandatoryFormFields(AddressValidatorConfig.AVS_MANDATORY_FIELDS);

        return {
            valid : false,
            invalidavsresponse: invalidavsresponse,
            invalidFields : invalidFields,
            originalAddress : addressObj,
            addressVerifiedStatus: !empty(resultObj) && !empty(resultObj.normalizedAddress) ? resultObj.normalizedAddress.verificationStatus : Enums.AVS_STATUS.NotVerified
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
            var profileServiceHeaders = JSONHelper.parse(preferences.getValue("profileServiceHeaders"));

            var headers = {
                "Content-Type": APIConstants.CONTENT_TYPE_JSON,
                "ApiKey": apiKey
            };

            if (profileServiceHeaders && profileServiceHeaders.appName) {
                headers["X-App-Name"] = profileServiceHeaders.appName;
            }

            if (profileServiceHeaders && profileServiceHeaders.apiVersion) {
                headers["X-Profile-Api-Version"] = profileServiceHeaders.apiVersion;
            }

            // HTTP call to AVS service
            return GapServicesManager.post(APIConstants.AVS_SERVICE)
                .setPath(APIConstants.AVS_SERVICE_ENDPOINT)
                .setHeaders(headers)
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
            countryCode : addressForm.country.value.toUpperCase()
                || Site.getCustomPreferenceValue("countryCode").value,
            stateCode : addressForm.states.stateCode.value || ""
        } : {};
    }
};
