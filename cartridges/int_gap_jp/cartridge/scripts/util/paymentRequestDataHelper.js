"use strict";
/* global request */

//Scripts Includes
var PaymentApiConst = require("*/cartridge/scripts/PaymentAPIConstants");
var preferenceHelper = require("*/cartridge/scripts/helpers/preference");

//API Includes
var Logger = require("dw/system/Logger").getLogger("GapCCPaymentDataHelper");
var Resource = require("dw/web/Resource");

/**
 * Returns the config attributes for payment API calls
 * @returns {Object} Payment API attributes object
 */
function getPaymentApiAttributes() {
    var paymentApiAttributes = preferenceHelper.getValue("paymentApiAttributes");

    if (!paymentApiAttributes) {
        Logger.error(Resource.msg("payment.attribute.config.missing", "checkout", ""));
    }

    try {
        paymentApiAttributes = paymentApiAttributes ? JSON.parse(paymentApiAttributes) : {};
    } catch (error) {
        Logger.error(error);
        paymentApiAttributes = {};
    }

    return paymentApiAttributes;
}

/**
 * Gets the device type of the current user.
 * @return {String} the device type (desktop, mobile or tablet)
 */
function getDeviceType() {
    var deviceType = "desktop", httpUserAgent = request.httpUserAgent;

    if (!httpUserAgent) {
        return "";
    }

    //change to use detection based on "Mobi" per https://developer.mozilla.org/en-US/docs/Web/HTTP/Browser_detection_using_the_user_agent
    if (httpUserAgent.indexOf("Mobi") > -1) {
        deviceType = "mobile";
    } else if (httpUserAgent.indexOf("iPad") > -1) {
        deviceType = "tablet";
    }

    return deviceType;
}

/**
 * Builds the audit data for auth/fraud API.
 * @param {Object} auditData
 * @param {dw.order.Order} order
 * @returns
 */
function getAuditData(auditData, order, paymentApiAttributes) {
    auditData.customerId = getExternalCustomerID(order.customer);
    auditData.clientApp = paymentApiAttributes.clientApp;
    auditData.trackingId = session.sessionID;
    auditData.userAgent = getDeviceType();

    return auditData;
}

/**
 * Returns the Auth response obtained from checkout login API
 * @returns {Object}
 */
function getExternalCustomerAuth() {
    var auth = null;

    if (session.privacy.auth) { // for the guest user and loggedin users external ID is stored in session
        auth = JSON.parse(session.privacy.auth);
    }

    return auth;
}

/**
 * Returns the externalCustomerID mapped to the customer
 * @param {dw.customer.Customer} customer
 * @returns {String} externalCustomerID
 */
function getExternalCustomerID(customer) {

    var externalCustomerID = "";
    var customerAuth = getExternalCustomerAuth();

    if (customerAuth) { // for the guest user and loggedin users external ID is stored in session
        externalCustomerID = customerAuth.externalCustomerID;
    } else if (customer.isExternallyAuthenticated() && customer.getExternalProfiles().length > 0) { // this will be rarely used. but added code anyway because will have external customer for loggedin user.
        externalCustomerID = customer.getExternalProfiles()[0].getExternalID();
    } else {
        Logger.error(Resource.msg("error.externalCustomerID.not.found", "checkout", ""));
    }

    return externalCustomerID;
}

/**
 * Returns credit card payment instrument obtained from the order object
 * @param {dw.order.Order} order
 * @returns {dw.order.OrderPaymentInstrument}
 */
function getCCPaymentInstrument(order) {
    var PaymentInstrument = require("dw/order/PaymentInstrument");
    var paymentInstruments = order.getPaymentInstruments(PaymentInstrument.METHOD_CREDIT_CARD);
    var ccPaymentInstrument =  paymentInstruments && paymentInstruments.length > 0 ? paymentInstruments[0] : null;

    if (!ccPaymentInstrument) {
        Logger.error(Resource.msg("error.payment.instrument.cc.not.found", "checkout", ""));
    }

    return ccPaymentInstrument;
}

/**
 * Builds header object for payment API request body
 * @param {Object} header
 * @param {dw.order.Order} order
 * @returns
 */
function getHeaders(header, order, paymentApiAttributes) {
    header.marketCode = paymentApiAttributes.marketCode;
    header.brand = paymentApiAttributes.brand;
    header.channel = PaymentApiConst.CHANNEL;
    header.currency = PaymentApiConst.CURRENCY;
    header.correlationId = order.getOrderNo();
    header.orderNumber = order.getOrderNo();

    return header;
}

/**
 * Builds address object for payment API request body
 * @param {dw.order.OrderAddress} apiAddress
 * @param {String} email
 * @returns
 */
function copyAddressToObject(apiAddress, email) {
    var address = {};
    address.addressLine1 = apiAddress.address1;
    address.addressLine2 = apiAddress.address2;
    address.addressLine3 = "";
    address.addressLine4 = "";
    address.cityName = apiAddress.city;
    address.countryCode = apiAddress.countryCode.value;
    address.countyName = getCountryName(apiAddress.countryCode.value);
    address.postalCode = apiAddress.postalCode;
    address.stateProvinceCode = getStateCode(apiAddress.stateCode);
    address.stateProvinceName = apiAddress.stateCode;

    if (email) {//these fields are used in fraud validation services
        address.emailAddress = email;
        address.firstName = apiAddress.firstName;
        address.lastName = apiAddress.lastName;
        address.phoneNumber = apiAddress.phone;
        address.verificationStatus = "NOT_VERIFIED"; //TODO mention status based on the address varification. maybe a custom attribute in shipping/billing address
    }

    return address;
}

/**
 * Returns state code
 * @param {String} prefectureName
 * @returns {String} state code
 */
function getStateCode(prefectureName) {
    var server = require("server");
    var billing = server.forms.getForm("billing");
    var stateOption = billing.addressFields.states.stateCode.options.find(function (option) {
        return option.label == prefectureName;
    });

    return stateOption && stateOption.id ? stateOption.id : "";
}

/**
 * Returns country name
 * @param {String} countryCode
 * @returns String} country name
 */
function getCountryName(countryCode) {
    var server = require("server");
    var billing = server.forms.getForm("billing");
    var countryOption = billing.addressFields.country.options.find(function (option) {
        return option.value === countryCode;
    });

    return countryOption && countryOption.label ? countryOption.label : "";
}


module.exports = {
    getPaymentApiAttributes: getPaymentApiAttributes,
    getDeviceType: getDeviceType,
    getAuditData: getAuditData,
    getExternalCustomerAuth: getExternalCustomerAuth,
    getExternalCustomerID: getExternalCustomerID,
    getCCPaymentInstrument: getCCPaymentInstrument,
    getHeaders: getHeaders,
    copyAddressToObject: copyAddressToObject,
    getStateCode: getStateCode,
    getCountryName: getCountryName
};
