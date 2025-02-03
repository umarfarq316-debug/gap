"use strict";

// dw APIs
var CustomerMgr = require("dw/customer/CustomerMgr");
var Resource = require("dw/web/Resource");
var Logger = require("dw/system/Logger").getLogger("GapTech", "CRMProfile");
var Bytes = require("dw/util/Bytes");

// Script modules
var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
var ApiConstants = require("*/cartridge/scripts/APIConstants");
var preferences = require("*/cartridge/scripts/helpers/preference");

var StringUtils = require("dw/util/StringUtils");
var Mac = require("dw/crypto/Mac");
var Encoding = require("dw/crypto/Encoding");
var KeyRef = require("dw/crypto/KeyRef");
var Signature = require("dw/crypto/Signature");

var SEPARATOR = "/";
var httpHeaders = {
    "Authorization": "Bearer " + preferences.getValue("gapCrmApiKey"),
    "Content-Type": ApiConstants.CONTENT_TYPE_JSON
};

/**
 * @description Retrieves the customer profile data for the given member ID
 *              by making an HTTP call to the Gap CRM services
 * @param {String} CRM memberID
 * @param {Boolean} sqrc Image flag
 * @returns {Object} Profile data
 */
function getCustomerProfile(memberID, sqrcImg) {
    try {
        var httpPath = SEPARATOR + memberID + "?membershipNumberSqrcImage=" + (sqrcImg || false);
        var response = GapServicesManager.get(ApiConstants.CRM_PROFILE_SERVICE)
            .setPath(httpPath)
            .setHeaders(httpHeaders)
            .send({});

        return response;
    } catch (err) {
        Logger.error(err.message + ":" + err.stack);

        return {
            error: err
        };
    }
}


function base64urlEncode(input) {
    return Encoding.toBase64(new Bytes(input, "UTF-8"))
        .replace(/\+/g, "-")  // Replace '+' with '-'
        .replace(/\//g, "_")  // Replace '/' with '_'
        .replace(/=+$/, "");  // Remove trailing '='
}

function generateJWT(header, payload) {

    var headerBase64 = base64urlEncode(JSON.stringify(header));
    var payloadBase64 = base64urlEncode(JSON.stringify(payload));
    var unsignedToken = headerBase64 + "." + payloadBase64;

    // Convert to Bytes (required for signing)
    var unsignedTokenBytes = new Bytes(unsignedToken, "UTF-8");

    // Get the private key stored in SFCC preferences
    var secret = preferences.getValue("dnssConsentKeyAlias");
    var secretKey = new KeyRef(secret);

    // Sign the token using RS256
    var signature = new Signature();
    var signedBytes = signature.signBytes(unsignedTokenBytes, secretKey, "SHA256withRSA");

    // Encode signature using Base64 URL encoding
    var signatureBase64 = Encoding.toBase64(signedBytes)
        .replace(/\+/g, "-") // Replace '+' with '-'
        .replace(/\//g, "_") // Replace '/' with '_'
        .replace(/=+$/, ""); // Remove '=' padding

    // Return the final JWT token
    var jwtToken = unsignedToken + "." + signatureBase64;
    return jwtToken;
}

// builds the payload for the CRM customer profile data
function createCRMProfileData(form, edit) {

    var formObject = form.toObject();
    try {
        var familyLivingTogethers = [];
        var receiveRewardBrands = [];
        var emailSubscription = formObject.customer.emailsubscription || "";

        (formObject.customer.livewith || "").split(",").forEach(function (lw) {
            if (!empty(lw.trim())) {
                familyLivingTogethers.push(lw.trim());
            }
        });

        formObject.customer.brandpreference.split(",").forEach(function (brand) {
            if (!empty(brand.trim())) {
                receiveRewardBrands.push(brand.trim());
            }
        });

        var payload = {
            "firstName": formObject.customer.firstname,
            "lastName": formObject.customer.lastname,
            "firstNameKatakana": formObject.customer.firstnameKana,
            "lastNameKatakana": formObject.customer.lastnameKana,
            "phoneNumber": formObject.customer.address.phone,
            "gender": formObject.customer.gender,
            "birthdate": edit ? null : formObject.customer.birthday,
            "familyLivingTogethers": familyLivingTogethers,
            "zipCode": formObject.customer.address.postalCode,
            "prefecture": formObject.customer.address.states.stateCode || "",
            "address1": formObject.customer.address.city || "",
            "address2": formObject.customer.address.address1 || "",
            "address3": formObject.customer.address.address2 || "",
            "isDmSubscribe": formObject.customer.dmsubscription,
            "receiveRewardBrands": receiveRewardBrands,
            "isSubscribeGapMailNews": emailSubscription.indexOf("gapnews") != -1,
            "isSubscribeBrMailNews": emailSubscription.indexOf("brnews") != -1,
            "isSubscribeBrfsMailNews": emailSubscription.indexOf("brfnews") != -1
        };

        if (edit == false) {
            payload.emailAddress = formObject.customer.email;
        }

        if (customer && !empty(customer.profile)) {
            if (formObject.customer.email !== customer.profile.email) {
                payload.emailAddress = formObject.customer.email;
            }
        }

        return payload;
    } catch (err) {
        Logger.error(err.message + ":" + err.stack);

        return {};
    }
}

function updateProfileInfo(memberID, payload) {
    try {
        var AuthHelper = require("*/cartridge/scripts/login/auth");
        var httpPath = SEPARATOR + (memberID || AuthHelper.getExternalCustomerID());

        var response = GapServicesManager.patch(ApiConstants.CRM_PROFILE_SERVICE)
            .setPath(httpPath)
            .setHeaders(httpHeaders)
            .send({
                body: payload
            });

        return response;
    } catch (err) {
        Logger.error(err.message + ":" + err.stack);

        return {
            error: true,
            errorMessage: err.message
        };
    }
}

/**
 * @description Create or edit the CRM customer profile
 *
 * @param {SfraFormBase} form
 * @param {String} CRM memberID
 * @returns {Object} Profile data
 */
function createProfile(form, memberID) {
    try {
        var payload = createCRMProfileData(form, false);

        return updateProfileInfo(memberID, payload);
    } catch (err) {
        Logger.error(err.message + ":" + err.stack);

        return {};
    }
}

/**
 * @description Edit the CRM customer profile
 *
 * @param {String} CRM memberID
 * @returns {Object} Profile data
 */
function editProfile(memberID, form) {
    try {
        var payload = createCRMProfileData(form, true);

        return updateProfileInfo(memberID, payload);
    } catch (err) {
        Logger.error(err.message + ":" + err.stack);

        return {};
    }
}

/**
 * @description Gets the list of coupon data associated with the CRM member
 * @param {String} CRM memberID
 * @returns {Object} Coupon data
 */
function getCouponsList(memberID) {
    try {
        var httpPath = SEPARATOR + memberID + SEPARATOR + "coupons";
        var response = GapServicesManager.get(ApiConstants.CRM_PROFILE_SERVICE)
            .setPath(httpPath)
            .setHeaders(httpHeaders)
            .send({});

        return response;
    } catch (err) {
        Logger.error(err.message + ":" + err.stack);

        return {
            error: err
        };
    }
}

/**
 * @description Returns the coupon data for the given coupon ID
 *
 * @param {String} CRM memberID
 * @param {String} couponID
 * @returns {Object} Profile data
 */
function getCouponDetails(memberID, couponID) {
    try {
        var httpPath = SEPARATOR + memberID + SEPARATOR + "coupons" + SEPARATOR + couponID;
        var response = GapServicesManager.get(ApiConstants.CRM_PROFILE_SERVICE)
            .setPath(httpPath)
            .setHeaders(httpHeaders)
            .send({});

        return response.error ? { error: response.error } : response.parseJSON();
    } catch (err) {
        Logger.error(err.message + ":" + err.stack);

        return { error : err };
    }
}

/**
 * @description Redeem the coupon code
 *
 * @param {String} CRM memberID
 * @param {String} couponID
 * @returns {Object} Coupon data
 */
function redeemCoupon(memberID, couponID) {
    try {
        var httpPath = SEPARATOR + memberID + SEPARATOR + "coupons" + SEPARATOR + couponID;
        var response = GapServicesManager.post(ApiConstants.CRM_PROFILE_SERVICE)
            .setPath(httpPath)
            .setHeaders(httpHeaders)
            .send({});

        return response;
    } catch (err) {
        Logger.error(err.message + ":" + err.stack);

        return {
            error: err
        };
    }
}

/**
 * Validates the form
 *
 * @param {SfraForm} form
 * @returns
 */
function isValidForm(form, upgradeOnly) {
    var isCRMEnabled = preferences.getBrandValueFromJson("isCRMEnabled");

    form.valid = true;
    var currentCustomer = session.customer;

    if (!upgradeOnly && !currentCustomer.authenticated) {
        // password validation
        var passwordForm = !empty(form.login) ? form.login : form.customer;
        var isPasswordMatch = passwordForm.password.value == passwordForm.passwordconfirm.value;
        var isPasswordConstraintsMatch = CustomerMgr.isAcceptablePassword(passwordForm.password.value);
        if (!isPasswordMatch || !isPasswordConstraintsMatch) {
            passwordForm.password.valid = false;
            passwordForm.passwordconfirm.valid = false;
            passwordForm.passwordconfirm.error = isPasswordConstraintsMatch ?
                Resource.msg("error.message.password.constraints.not.matched", "forms", null) :
                Resource.msg("error.message.mismatch.password", "forms", null);

            form.valid = false;
        }
    }

    // email validation
    var isEmailValid = form.customer.email.valid;
    if (!isEmailValid) {
        form.customer.email.valid = false;
        form.customer.email.error = Resource.msg("error.message.mismatch.email", "forms", null);
        form.valid = false;
    }

    if (isCRMEnabled && (!currentCustomer.authenticated || upgradeOnly
        || (currentCustomer.authenticated && currentCustomer.profile.custom.isCRMCustomer))) {
        var mandatoryFields = ["birthday", "gender", "brandpreference"];

        for (var i = 0; i < mandatoryFields.length; i++) {
            var field = mandatoryFields[i];
            if (empty(form.customer[field].value) || !form.customer[field].valid) {
                form.customer[field].valid = false;
                form.customer[field].error = empty(form.customer[field].value) ?
                    Resource.msg("error.message.required", "forms", null) : Resource.msg("error.field." + field + ".invalid", "forms", null);
                form.valid = false;
            }
        }

        // address validation
        var mandatoryAddressFields = ["postalCode", "states.stateCode"];

        // DM subscription field validation
        if (form.customer.dmsubscription.checked) {
            mandatoryAddressFields.push("city", "address1");
        }

        for (var j = 0; j < mandatoryAddressFields.length; j++) {
            var fieldName = (mandatoryAddressFields[j].indexOf(".") != -1) ? mandatoryAddressFields[j].split(".") : mandatoryAddressFields[j];
            var addressField = fieldName instanceof Array ? form.customer.address[fieldName[0]][fieldName[1]] : form.customer.address[fieldName];
            if (empty(addressField.value) || !addressField.valid) {
                addressField.valid = false;
                addressField.error = empty(addressField.value) ?
                    Resource.msg("address." + mandatoryAddressFields[j] + ".missing", "forms", null) : Resource.msg("error.field." + mandatoryAddressFields[j] + ".invalid", "forms", null);
                form.valid = false;
            }
        }

        var formObject = form.toObject();

        if (!!formObject.customer.livewith && formObject.customer.livewith.length > 0) {
            var selectedFields = (formObject.customer.livewith.split(",") || []).filter(function (livewith) {
                return !empty(livewith);
            });

            var isValidField = selectedFields.indexOf("alone") != -1 ? selectedFields.length == 1 : true;
            form.customer.livewith.valid = isValidField;
            form.valid = isValidField;
        }
    }

    return form.valid;
}

function getEmailSubscriptionValues(brand) {
    var server = require("server");
    var registrationForm = server.forms.getForm("registration");
    var emailSubscriptionValues = [];

    (registrationForm.customer.emailsubscription
        && registrationForm.customer.emailsubscription.options
        || []).forEach(function (option) {

        var label = Resource.msg(option.label, "forms", null);
        if (label.toUpperCase().indexOf(brand) !== -1) {
            emailSubscriptionValues.push(option.value);
        }
    });

    return JSON.stringify(emailSubscriptionValues);
}

// External crm links
function getExternalLinks() {
    var JSONHelper = require("*/cartridge/scripts/helpers/json");
    var brandHelper = require("*/cartridge/scripts/helpers/brand");

    try {
        var activeBrandID = brandHelper.getActiveBrandId();
        var config = preferences.getValue("CRMExternalLinkUrls");
        var allLinkConfig = JSONHelper.parse(config);

        var linkUrls = {};

        if (allLinkConfig) {
            var brands = Object.keys(allLinkConfig);

            for (var brand of brands) {
                var brandConfig = allLinkConfig[brand];
                var baseURL = brandConfig.base;

                if (brand == activeBrandID) {
                    var integrationsURL = brandConfig.integrations;
                    var membershipLink = brandConfig.membershipLink;
                    var membershipURLText = brandConfig.text;

                    linkUrls["base"] = baseURL;
                    linkUrls["integrationsUrl"] = integrationsURL.indexOf("http") != -1
                        ? integrationsURL : baseURL + integrationsURL;

                    linkUrls["membershipLink"] = membershipLink.indexOf("http") != -1
                        ? membershipLink : baseURL + membershipLink;

                    linkUrls["membershipURLText"] = membershipURLText;
                }

                linkUrls["membershipTerms" + brand.toUpperCase()] = brandConfig.terms.indexOf("http") != -1
                    ? brandConfig.terms : baseURL + brandConfig.terms;
            }
        }


        return linkUrls;
    } catch (error) {
        Logger.error(error);

        return {};
    }
}

// exports
module.exports = {
    getCustomerProfile: getCustomerProfile,
    createProfile: createProfile,
    editProfile: editProfile,
    getCouponsList: getCouponsList,
    getCouponDetails: getCouponDetails,
    redeemCoupon: redeemCoupon,
    isValidForm: isValidForm,
    updateProfileInfo: updateProfileInfo,
    getEmailSubscriptionValues: getEmailSubscriptionValues,
    getExternalLinks: getExternalLinks,
    generateJWT : generateJWT
};
