"use strict";

/**
 * @namespace Address
 */

var server = require("server");
server.extend(module.superModule);

var Resource = require("dw/web/Resource");
var URLUtils = require("dw/web/URLUtils");
var userLoggedIn = require("*/cartridge/scripts/middleware/userLoggedIn");
var consentTracking = require("*/cartridge/scripts/middleware/consentTracking");
var csrfProtection = require("*/cartridge/scripts/middleware/csrf");
var Site = require("dw/system/Site");
var preferences = require("*/cartridge/scripts/helpers/preference");

/**
 * Address-Validate : This endpoint is used to verify the customer input address.
 * @name Address-Validate
 * @function
 * @memberof Address
 * @param {querystringparameter} - formType - a field represents the submitted form
 * @param {renders} - isml
 * @param {serverfunction} - post
 */
server.post("Validate", function (req, res, next) {
    var addressHelper = require("*/cartridge/scripts/helpers/addressHelper");
    var Enums = require("*/cartridge/scripts/helpers/enum");
    var AddressValidatorConfig = require("*/cartridge/scripts/AddressValidatorConfig");
    var formType = req.querystring.formType || AddressValidatorConfig.ADDRESS_FORM_TYPE.ALL;

    var avsResponse = addressHelper.validate(formType);
    avsResponse["invalidAddressMessage"] = (avsResponse.addressVerifiedStatus && avsResponse.addressVerifiedStatus ===  Enums.AVS_STATUS.NotVerified)
        ? "<div class=\"alert alert-danger alert-dismissible " +
        "fade show\" role=\"alert\">" +
        "</button>" + Resource.msg("address.service.invalid.address.error", "address", null) + "</div>"
        : "";
    res.json(avsResponse);

    next();
});

/**
 * Address-GetDefaultAddress : Used to get the default address from GapTech profile
 * @name Address-GetDefaultAddress
 * @function
 * @memberof Address
 * @param {middleware} - userLoggedIn.validateLoggedIn
 * @param {middleware} - consentTracking.consent
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.get("GetDefaultAddress", userLoggedIn.validateLoggedIn, consentTracking.consent, function (req, res, next) {
    var AddressValidatorConfig = require("*/cartridge/scripts/AddressValidatorConfig");
    var profileAddressHelper = require("*/cartridge/scripts/helpers/profileAddressHelper");
    var arrayUtils = require("*/cartridge/scripts/util/array");
    var contentHelper = require("*/cartridge/scripts/helpers/content");

    // Gets the address list by calling GAP service API
    var addressListResult = profileAddressHelper.getAddressList(AddressValidatorConfig.ADDRESS_FORM_TYPE.SHIPPING);
    var serviceErrorMessage = "";
    var defaultAddress;

    if (!empty(addressListResult) && addressListResult.valid) {
        var addressList = addressListResult.addressList;

        defaultAddress = arrayUtils.find(addressList, function (address) {
            return address.default;
        }) || addressList[0];
    }

    if (empty(addressListResult) || !addressListResult.valid || empty(defaultAddress)) {
        serviceErrorMessage = (addressListResult && addressListResult.errorType === AddressValidatorConfig.ADDRESS_SERVICE_ERROR_TYPES.NO_ADDRESS_FOUND)
            ? Resource.msg("address.service.noaddress.error", "address", null)
            : contentHelper.getUnavailableServiceErrorMessage();
    }

    var shippingForm = server.forms.getForm("shipping");

    res.render("account/defaultAddress", {
        address: defaultAddress,
        shippingForm: shippingForm,
        serviceErrorMessage: serviceErrorMessage
    });

    next();
});

/**
 * Address-SetDefault : Used to set an address as default in GapTech profile
 * @name Address-SetDefault
 * @function
 * @memberof Address
 * @param {middleware} - userLoggedIn.validateLoggedIn
 * @param {querystringparameter} - addressId - a string used to identify the address record
 * @param {category} - sensitive
 * @param {serverfunction} - get
 */
server.replace("SetDefault", userLoggedIn.validateLoggedIn, function (req, res, next) {
    var AddressValidatorConfig = require("*/cartridge/scripts/AddressValidatorConfig");
    var profileAddressHelper = require("*/cartridge/scripts/helpers/profileAddressHelper");
    var contentHelper = require("*/cartridge/scripts/helpers/content");

    this.on("route:BeforeComplete", function () { // eslint-disable-line no-shadow
        // Set the address default by calling GAP service API
        var addressId = req.querystring.addressId;
        var getAddressResponse = profileAddressHelper.getAddress(addressId);

        if (!empty(getAddressResponse) && getAddressResponse.valid) {
            var setAddressDefaultResponse = profileAddressHelper.setAddressDefault(AddressValidatorConfig.ADDRESS_FORM_TYPE.SHIPPING, getAddressResponse.address);

            if (!empty(setAddressDefaultResponse) && setAddressDefaultResponse.valid) {
                res.json({
                    success: true,
                    redirectUrl: URLUtils.url("Address-List").toString()
                });
            }
        }
    });

    res.json({
        error: true,
        serviceErrorMessage: contentHelper.getUnavailableServiceErrorMessage()
    });

    next();
});

/**
 * Address-List : Used to show a list of addresses from GapTech profile
 * @name Address-List
 * @function
 * @memberof Address
 * @param {middleware} - userLoggedIn.validateLoggedIn
 * @param {middleware} - consentTracking.consent
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.replace("List", userLoggedIn.validateLoggedIn, consentTracking.consent, function (req, res, next) {
    var AddressValidatorConfig = require("*/cartridge/scripts/AddressValidatorConfig");
    var profileAddressHelper = require("*/cartridge/scripts/helpers/profileAddressHelper");
    var contentHelper = require("*/cartridge/scripts/helpers/content");
    var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
    seoHelper.getSeoPageTitle(req.pageMetaData, "address.list");

    var actionUrls = {
        addActionUrl: URLUtils.url("Address-AddAddress").toString(),
        editActionUrl: URLUtils.url("Address-EditAddress").toString(),
        deleteActionUrl: URLUtils.url("Address-DeleteAddress").toString()
    };

    // Gets the address list by calling GAP service API
    var addressList = [];
    var addressListResult = profileAddressHelper.getAddressList(AddressValidatorConfig.ADDRESS_FORM_TYPE.SHIPPING);
    var serviceErrorMessage = "";

    if (!empty(addressListResult) && addressListResult.valid) {
        var addresses = addressListResult.addressList;

        // Move the default address to the beginning
        addresses.forEach(function (address) {
            address.default ? addressList.unshift(address) : addressList.push(address);
        });
    }

    if (empty(addressListResult) || !addressListResult.valid || empty(addressList)) {
        serviceErrorMessage = (addressListResult && addressListResult.errorType === AddressValidatorConfig.ADDRESS_SERVICE_ERROR_TYPES.NO_ADDRESS_FOUND)
            ? Resource.msg("address.service.noaddress.error", "address", null)
            : contentHelper.getUnavailableServiceErrorMessage();
    }

    var shippingForm = server.forms.getForm("shipping");

    var metrixUrlPref = Site.current.getCustomPreferenceValue("onlineMertixPrefix");
    var orgJson = preferences.getBrandValueFromJson("fullStoryScriptSettings");
    var sessionID = session.sessionID;

    res.render("account/addressBook", {
        addressBook: addressList,
        actionUrls: actionUrls,
        breadcrumbs: [
            {
                htmlValue: Resource.msg("dashboard.header.title", "account", null),
                url: URLUtils.url("Account-Show").toString()
            },
            {
                htmlValue: Resource.msg("label.addressbook", "account", null),
                url: URLUtils.url("Address-List").toString()
            }
        ],
        shippingForm: shippingForm,
        serviceErrorMessage: serviceErrorMessage,
        orgID : orgJson.org_id,
        sessionID : sessionID,
        metrixUrlPref : metrixUrlPref
    });
    next();
});

/**
 * Address-AddAddress : A link to a page to create a new address
 * @name Address-AddAddress
 * @function
 * @memberof Address
 * @param {middleware} - csrfProtection.generateToken
 * @param {middleware} - consentTracking.consent
 * @param {middleware} - userLoggedIn.validateLoggedIn
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.replace("AddAddress", csrfProtection.generateToken, consentTracking.consent, userLoggedIn.validateLoggedIn, function (req, res, next) {
    var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
    seoHelper.getSeoPageTitle(req.pageMetaData, "address.addAddress");

    var addressForm = server.forms.getForm("address");
    addressForm.clear();

    var metrixUrlPref = Site.current.getCustomPreferenceValue("onlineMertixPrefix");
    var orgJson = preferences.getBrandValueFromJson("fullStoryScriptSettings");
    var sessionID = session.sessionID;

    res.render("account/editAddAddress", {
        addressForm: addressForm,
        saveAddressUrl: URLUtils.url("Address-SaveAddress").toString(),
        breadcrumbs: [
            {
                htmlValue: Resource.msg("dashboard.header.title", "account", null),
                url: URLUtils.url("Account-Show").toString()
            },
            {
                htmlValue: Resource.msg("label.addressbook.addnewaddress", "account", null),
                url: URLUtils.url("Address-AddAddress").toString()
            }
        ],
        orgID : orgJson.org_id,
        sessionID : sessionID,
        metrixUrlPref : metrixUrlPref
    });

    next();
});

/**
 * Address-EditAddress : A link to edit and existing address
 * @name Address-EditAddress
 * @function
 * @memberof Address
 * @param {middleware} - csrfProtection.generateToken
 * @param {middleware} - userLoggedIn.validateLoggedIn
 * @param {middleware} - consentTracking.consent
 * @param {querystringparameter} - addressId - a string used to identify the address record
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.replace("EditAddress", csrfProtection.generateToken, userLoggedIn.validateLoggedIn, consentTracking.consent, function (req, res, next) {
    var addressId = req.querystring.addressId;
    var addressHelper = require("*/cartridge/scripts/helpers/addressHelper");
    var profileAddressHelper = require("*/cartridge/scripts/helpers/profileAddressHelper");
    var contentHelper = require("*/cartridge/scripts/helpers/content");
    var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
    seoHelper.getSeoPageTitle(req.pageMetaData, "address.editAddress");

    var serviceErrorMessage;
    var defaultAddress = false;
    var addressForm = server.forms.getForm("address");
    addressForm.clear();

    var getAddressResponse = profileAddressHelper.getAddress(addressId);

    if (empty(getAddressResponse) || !getAddressResponse.valid) {
        serviceErrorMessage = contentHelper.getUnavailableServiceErrorMessage();
    } else {
        var address = addressHelper.getEditAddressObject(addressForm, getAddressResponse.address);
        addressForm.copyFrom(address);
        defaultAddress = address.defaultAddress;
    }

    res.render("account/editAddAddress", {
        addressForm: addressForm,
        saveAddressUrl: URLUtils.url("Address-SaveAddress", "addressId", addressId),
        addressId: addressId,
        defaultAddress: defaultAddress,
        breadcrumbs: [
            {
                htmlValue: Resource.msg("dashboard.header.title", "account", null),
                url: URLUtils.url("Account-Show").toString()
            },
            {
                htmlValue: Resource.msg("label.addressbook.editaddress", "account", null),
                url: URLUtils.url("Address-EditAddress").toString()
            }
        ],
        serviceErrorMessage: serviceErrorMessage
    });

    next();
});

/**
 * Address-SaveAddress : Save a new or existing address
 * @name Address-SaveAddress
 * @function
 * @memberof Address
 * @param {middleware} - csrfProtection.validateAjaxRequest
 * @param {querystringparameter} - addressId - a string used to identify the address record
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.replace("SaveAddress", csrfProtection.validateAjaxRequest, function (req, res, next) {
    var formErrors = require("*/cartridge/scripts/formErrors");
    var AddressValidatorConfig = require("*/cartridge/scripts/AddressValidatorConfig");
    var addressHelper = require("*/cartridge/scripts/helpers/addressHelper");
    var profileAddressHelper = require("*/cartridge/scripts/helpers/profileAddressHelper");
    var contentHelper = require("*/cartridge/scripts/helpers/content");

    var formType = req.querystring.formType || AddressValidatorConfig.ADDRESS_FORM_TYPE.CUSTOMER;
    var saveAddressType = req.querystring.saveAddressType || AddressValidatorConfig.ADDRESS_FORM_TYPE.SHIPPING;

    var addressForm = server.forms.getForm("address");
    var addressFormObj = addressForm.toObject();
    addressFormObj.addressForm = addressForm;

    if (addressForm.valid) {
        res.setViewData(addressFormObj);

        this.on("route:BeforeComplete", function () { // eslint-disable-line no-shadow
            var Enums = require("*/cartridge/scripts/helpers/enum");
            var formInfo = res.getViewData();

            // Validate the address first
            var avsResponse = addressHelper.validate(formType);

            if (empty(avsResponse) || !avsResponse.valid) {
                avsResponse = avsResponse || {};

                avsResponse["serviceErrorMessage"] = contentHelper.getUnavailableServiceErrorMessage();
                avsResponse["invalidAddressMessage"] = (avsResponse.addressVerifiedStatus && avsResponse.addressVerifiedStatus ===  Enums.AVS_STATUS.NotVerified)
                    ? "<div class=\"alert alert-danger alert-dismissible " +
                    "fade show\" role=\"alert\">" +
                    "</button>" + Resource.msg("address.service.invalid.address.error", "address", null) + "</div>"
                    : "";

                res.json(avsResponse);
            } else {
                formInfo.verified = true;

                var addressId = req.querystring.addressId;
                var addressResponse;

                if (addressId) {
                    // Update the address by calling GAP service API
                    addressResponse = profileAddressHelper.updateAddress(formType, saveAddressType, req.currentCustomer, avsResponse.addressVerifiedStatus);
                } else {
                    // Save the address by calling GAP service API
                    addressResponse = profileAddressHelper.saveAddress(formType, saveAddressType, req.currentCustomer, avsResponse.addressVerifiedStatus);
                }

                if (empty(addressResponse) || !addressResponse.valid) {
                    addressResponse = addressResponse || {};
                    addressResponse["serviceErrorMessage"] = contentHelper.getUnavailableServiceErrorMessage();
                    res.json(addressResponse);
                } else {
                    res.json({
                        success: true,
                        redirectUrl: URLUtils.url("Address-List").toString()
                    });
                }
            }
        });
    } else {
        res.json({
            success: false,
            fields: formErrors.getFormErrors(addressForm)
        });
    }

    return next();
});

/**
 * Address-DeleteAddress : Delete an existing address
 * @name Address-DeleteAddress
 * @function
 * @memberof Address
 * @param {middleware} - userLoggedIn.validateLoggedInAjax
 * @param {querystringparameter} - addressId - a string used to identify the address record
 * @param {querystringparameter} - isDefault - true if this is the default address. false otherwise
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - get
 */
server.replace("DeleteAddress", userLoggedIn.validateLoggedInAjax, function (req, res, next) {
    var AddressValidatorConfig = require("*/cartridge/scripts/AddressValidatorConfig");
    var profileAddressHelper = require("*/cartridge/scripts/helpers/profileAddressHelper");
    var contentHelper = require("*/cartridge/scripts/helpers/content");

    var data = res.getViewData();

    if (data && !data.loggedin) {
        res.json();

        return next();
    }

    this.on("route:BeforeComplete", function () { // eslint-disable-line no-shadow
        var addressId = req.querystring.addressId;

        if (!empty(addressId)) {
            var deleteAddressResponse = profileAddressHelper.deleteAddress(addressId, AddressValidatorConfig.ADDRESS_FORM_TYPE.SHIPPING);

            if (empty(deleteAddressResponse) || !deleteAddressResponse.valid) {
                deleteAddressResponse = deleteAddressResponse || {};
                deleteAddressResponse["serviceErrorMessage"] = contentHelper.getUnavailableServiceErrorMessage();
                res.json(deleteAddressResponse);
            } else {
                res.json({
                    success: true,
                    redirectUrl: URLUtils.url("Address-List").toString()
                });
            }
        }
    });

    res.json({
        error: true,
        serviceErrorMessage: contentHelper.getUnavailableServiceErrorMessage()
    });

    return next();
});

module.exports = server.exports();
