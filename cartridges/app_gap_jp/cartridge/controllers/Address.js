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

    var avsResponse = addressHelper.validate(req);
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

    if (addressListResult.valid) {
        var addressList = addressListResult.addressList;

        defaultAddress = arrayUtils.find(addressList, function (address) {
            return address.default;
        }) || addressList[0];
    }

    if (!addressListResult.valid || empty(defaultAddress)) {
        serviceErrorMessage = addressListResult.errorType === AddressValidatorConfig.ADDRESS_SERVICE_ERROR_TYPES.NO_ADDRESS_FOUND
            ? Resource.msg("address.service.noaddress.error", "address", null)
            : contentHelper.getUnavailableServiceErrorMessage();
    }

    res.render("account/defaultAddress", {
        address: defaultAddress,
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

        if (getAddressResponse.valid) {
            var setAddressDefaultResponse = profileAddressHelper.setAddressDefault(AddressValidatorConfig.ADDRESS_FORM_TYPE.SHIPPING, getAddressResponse.address);

            if (setAddressDefaultResponse.valid) {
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

    var actionUrls = {
        addActionUrl: URLUtils.url("Address-AddAddress").toString(),
        editActionUrl: URLUtils.url("Address-EditAddress").toString(),
        deleteActionUrl: URLUtils.url("Address-DeleteAddress").toString()
    };

    // Gets the address list by calling GAP service API
    var addressList = [];
    var addressListResult = profileAddressHelper.getAddressList(AddressValidatorConfig.ADDRESS_FORM_TYPE.SHIPPING);
    var serviceErrorMessage = "";

    if (addressListResult.valid) {
        var addresses = addressListResult.addressList;

        // Move the default address to the beginning
        addresses.forEach(function (address) {
            address.default ? addressList.unshift(address) : addressList.push(address);
        });
    }

    if (!addressListResult.valid || empty(addressList)) {
        serviceErrorMessage = addressListResult.errorType === AddressValidatorConfig.ADDRESS_SERVICE_ERROR_TYPES.NO_ADDRESS_FOUND
            ? Resource.msg("address.service.noaddress.error", "address", null)
            : contentHelper.getUnavailableServiceErrorMessage();
    }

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
        serviceErrorMessage: serviceErrorMessage
    });
    next();
});

module.exports = server.exports();
