"use strict";

/* global request */

//API Includes
var Logger = require("dw/system/Logger").getLogger("GapCCPaymentDataHelper");
var StringUtils = require("dw/util/StringUtils");
var Calendar = require("dw/util/Calendar");
var MappingMgr=require("dw/util/MappingMgr");
var addressValidationHelper = require("*/cartridge/scripts/helpers/addressValidationHelper");
var AddressValidatorConfig = require("*/cartridge/scripts/AddressValidatorConfig");
var applePayHelper = require("*/cartridge/scripts/helpers/applePayHelper");


/**
 * Returns the config attributes for payment API calls
 * @returns {Object} Payment API attributes object
 */
function getPaymentApiAttributes(order) {
    var Enums = require("*/cartridge/scripts/helpers/enum");
    var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
    var paymentApiAttributes = preferenceHelper.getValue("paymentApiAttributes");

    if (!paymentApiAttributes) {
        Logger.error("Payment attribute config is missing from site preference- paymentApiAttributes");
    }

    try {
        paymentApiAttributes = paymentApiAttributes ? require("*/cartridge/scripts/helpers/json").parse(paymentApiAttributes) : {};
        paymentApiAttributes.brand = order && "brandCode" in order.custom ? order.custom.brandCode : Enums.Brand.BRAND_CODE_DEFAULT;
    } catch (error) {
        Logger.error(error);
        paymentApiAttributes = {};
    }

    return paymentApiAttributes;
}

//Private functions

/**
 * Gets the device type of the current user.
 * @return {String} the device type (desktop, mobile or tablet)
 */
function getDeviceType() {
    var deviceType = "desktop", httpUserAgent = request.httpUserAgent;
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var user_agent_name = preferences.getValue("user_agent_name");
    var user_agent_value = preferences.getValue("user_agent_value");
    var addSyntheticHeader = preferences.getValue("addSyntheticheader");
    if (!httpUserAgent) {
        return "";
    }

    //change to use detection based on "Mobi" per https://developer.mozilla.org/en-US/docs/Web/HTTP/Browser_detection_using_the_user_agent
    if (httpUserAgent.indexOf("Mobi") > -1) {
        deviceType = "mobile";
    } else if (httpUserAgent.indexOf("iPad") > -1) {
        deviceType = "tablet";
    } else if (httpUserAgent.indexOf(user_agent_name) > -1 && addSyntheticHeader) {
        deviceType = user_agent_value;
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
    auditData.client_app = paymentApiAttributes.clientApp;
    auditData.transaction_originated_client = getDeviceType();
    auditData.synthetic = order && order.custom && order.custom.isSyntheticOrder ? order.custom.isSyntheticOrder : false;
    auditData.tracking_id = session.sessionID;

    return auditData;
}

/**
 * Returns formated date for customer creation date
 * @param {dw.order.Order} order
 * @returns {String} customer creation date
 */
function getExternalCustomerCreationDate(customer) {
    var creationDate = null;

    if (customer.isExternallyAuthenticated()) {
        creationDate = customer.getProfile().getCreationDate();
    } else {//for guest user, creation date is current date
        creationDate = new Date();
    }

    return StringUtils.formatCalendar(new Calendar(creationDate), "yyyy-MM-dd HH:mm:ss");
}


/**
 * Returns the Auth response obtained from checkout login API
 * @returns {Object}
 */
function getExternalCustomerAuth() {
    var auth = null;

    if (session.privacy.auth) { // for the guest user and loggedin users external ID is stored in session
        auth = require("*/cartridge/scripts/helpers/json").parse(session.privacy.auth);
    }

    return auth;
}

/**
 * Returns the externalCustomerID mapped to the customer
 * @param {dw.customer.Customer} customer
 * @param {dw.order.Order} order
 * @returns {String} externalCustomerID
 */
function getExternalCustomerID(customer, order) {

    var externalCustomerID = "";

    try {
        var customerAuth = getExternalCustomerAuth();

        if (customerAuth) { // for the guest user and loggedin users external ID is stored in session
            externalCustomerID = customerAuth.externalCustomerID;
        } else if (customer && customer.isExternallyAuthenticated() && customer.getExternalProfiles().length > 0) { // this will be rarely used. but added code anyway because will have external customer for loggedin user.
            externalCustomerID = customer.getExternalProfiles()[0].getExternalID();
        } else if (order && order.custom.externalCustomerID) {
            externalCustomerID = order.custom.externalCustomerID;
        } else {
            Logger.error("externalCustomerID not found during payment processing API calls");
        }
    } catch (e) {
        Logger.error("Error retrieving externalCustomerID from customer Auth");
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
    var ccPaymentInstrument = paymentInstruments && paymentInstruments.length > 0 ? paymentInstruments[0] : null;

    if (!ccPaymentInstrument) {
        Logger.error("Credit card payment instrument not found during payment processing API calls");
    }

    return ccPaymentInstrument;
}

/**
 * @description Get the Gap credit card type
 * @param {dw.order.PaymentInstrument} PaymentInstrument - The payment instrument
 * @param {string} requestedCardType - The requested card type
 * @returns {string} The Gap credit card type
 */
function getGapCreditCardType(PaymentInstrument, requestedCardType) {
    var paymentMethod = require("dw/order/PaymentMgr").getPaymentMethod(PaymentInstrument.METHOD_CREDIT_CARD);
    var allPaymentCards = paymentMethod ? paymentMethod.getActivePaymentCards().toArray() : [];

    var requestedCard = allPaymentCards.filter(function (paymentCard) {
        return requestedCardType == paymentCard.cardType;
    });

    return requestedCard.length > 0 ? requestedCard[0].custom.gapTechID : requestedCardType.toUpperCase();
}

/**
 * Builds header object for payment API request body
 * @param {Object} header
 * @param {dw.order.Order} order
 * @returns
 */
function getHeaders(header, order, paymentApiAttributes) {
    var isGAPBrand = require("*/cartridge/scripts/helpers/brand").isGAPBrand();
    var PaymentApiConst = require("*/cartridge/scripts/PaymentAPIConstants");
    header.market_code = paymentApiAttributes.marketCode;
    header.brand = isGAPBrand ? "GAP" : "BR";
    header.channel = PaymentApiConst.CHANNEL;
    header.currency = PaymentApiConst.CURRENCY;
    header.correlation_id = order.getOrderNo();
    header.order_number = order.getOrderNo();
    header.transaction_type = "AuthAndFraud";
    return header;
}
/**
 * Builds address object for payment API request bodynode -v
 * @param {dw.order.OrderAddress} apiAddress
 * @param {String} email
 * @param {String} emailKey A key to use for email address info
 * @returns
 */
function copyAddressToObject(apiAddress, email, emailKey, prefectureApplePayValue, phone, applePayOrder) {
    var Enums = require("*/cartridge/scripts/helpers/enum");
    var address = {};
    address.addressLine1 = apiAddress.address1;
    address.addressLine2 = apiAddress.address2 || "";
    address.addressLine3 = "";
    address.addressLine4 = "";
    address.cityName = apiAddress.city;
    address.countryCode = apiAddress.countryCode.value;
    address.countyName = getCountryName(apiAddress.countryCode.value);
    var applePayHelper = require("*/cartridge/scripts/helpers/applePayHelper");
    var formattedStateCode = applePayHelper.formatStateCode(apiAddress.postalCode); 
    address.postalCode = formattedStateCode;   

    if (applePayOrder === "yes") {
        var prefName = getPrefectureName(formattedStateCode.substring(0,2));
        address.stateProvinceName  = prefName;
        address.stateProvinceCode  = getStateCode(prefName);       
    } else {
        address.stateProvinceCode = getStateCode(apiAddress.stateCode);
        address.stateProvinceName = apiAddress.stateCode;    
    } 

    if (email) {//these fields are used in fraud validation and order placement services
        // Store email dynamically in defined key or use emailAddress as default
        if (emailKey) {
            address[emailKey] = email;
        } else {
            address.emailAddress = email;
        }

        address.firstName = apiAddress.firstName;
        address.lastName = apiAddress.lastName;
        if (applePayOrder === "yes") {
            address.phoneNumber = apiAddress.phone ? apiAddress.phone : phone;
        } else {
            address.phoneNumber = phone ? phone : apiAddress.phone;
        } 
        
        address.verificationStatus = apiAddress.custom.verificationStatus ? Enums.AVS_STATUS.Verified : Enums.AVS_STATUS.NotVerified;
        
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
    //fallback if faulty data received from legacy or saved Addresses
    if (!empty(stateOption) && "id" in stateOption && !empty(stateOption.id)) {
        stateOption.id = stateOption.id.length == 1 ? "0" + stateOption.id : stateOption.id;
    }
    return (!empty(stateOption) && !empty(stateOption.id)) ? stateOption.id : "";
}

function copyAddressToObjectNewAPI(apiAddress, email, address, shippingAddress, basket) {
    var Enums = require("*/cartridge/scripts/helpers/enum");
    var address = {};
    address.address_line1 = apiAddress.address1;
    address.address_line2 = apiAddress.address2 || "";
    address.address_line3 = "";
    address.address_line4 = "";
    address.city_name = apiAddress.city;
    address.country_code = apiAddress.countryCode.value;
    address.country_name = getCountryName(apiAddress.countryCode.value);
    var applePayHelper = require("*/cartridge/scripts/helpers/applePayHelper");
    var formattedStateCode = applePayHelper.formatStateCode(apiAddress.postalCode);  
    address.postal_code = formattedStateCode;     
    
    var isApplePayOrder = basket && basket.custom.applePayOrder === "yes" ? true : false;
    if (isApplePayOrder) {
        var prefName = getPrefectureName(formattedStateCode.substring(0,2));
        address.state_province_name = prefName;
        address.state_province_code = getStateCode(prefName);  
    } else {
        address.state_province_code = getStateCode(apiAddress.stateCode);
        address.state_province_name = apiAddress.stateCode;
    }  
   
    address.verificationStatus = apiAddress.custom.verificationStatus ? Enums.AVS_STATUS.Verified : Enums.AVS_STATUS.NotVerified;
    return address;
}

function copyAddressToObjectNew(order, apiAddress, email, emailKey) {
    var Enums = require("*/cartridge/scripts/helpers/enum");
    var addresses = [];
    var address = {
        type : "SHIP",
        first_name: apiAddress.firstName,
        last_name: apiAddress.lastName,
        company_name: apiAddress.companyName || "Self",
        address_line_1: apiAddress.address1,
        address_line_2: apiAddress.address2 || "",
        address_line_3: "",
        city: apiAddress.city,
        county_name: getCountryName(apiAddress.countryCode.value),
        postal_code: apiAddress.postalCode,
        country_code: apiAddress.countryCode.value,
        country_name: Enums.Brand.MARKET_CODE_DEFAULT,
        verification_status: apiAddress.custom.verificationStatus ? "VERIFIED" : Enums.AVS_STATUS.Validated,
        residential_address_flag: true,
    };

    if (order.custom.applePayOrder === "yes") {
        var formattedStateCode = applePayHelper.formatStateCode(apiAddress.postalCode);  
        address.postal_code = formattedStateCode;         
        var prefName = getPrefectureName(formattedStateCode.substring(0,2));
        address.state_province_name = prefName;
        address.state_province_code = getStateCode(prefName);  
    } else {
        address.state_province_code = getStateCode(apiAddress.stateCode);
        address.state_province_name = apiAddress.stateCode;
    } 

    if (email) {
        address[emailKey || "email"] = email;
    }
    address.phone_number = apiAddress.phone;
    addresses.push(address);
    return addresses; 
}

function copyAddressToObjectOMSAPI(order, apiAddress, email, emailKey) {
    var Enums = require("*/cartridge/scripts/helpers/enum");
    var address = {
        type : "BILLING",
        first_name: apiAddress.firstName,
        last_name: apiAddress.lastName,
        company_name: apiAddress.companyName || "Self",
        address_line_1: apiAddress.address1,
        address_line_2: apiAddress.address2 || "",
        address_line_3: "",
        city: apiAddress.city,
        county_name: "",
        postal_code: apiAddress.postalCode,
        country_code: apiAddress.countryCode.value,
        country_name: Enums.Brand.MARKET_CODE_DEFAULT,
        verification_status: apiAddress.custom.verificationStatus ? "VALIDATED" : Enums.AVS_STATUS.Validated,
        residential_address_flag: true,
    };

    if (order.custom.applePayOrder === "yes") {
        var formattedStateCode = applePayHelper.formatStateCode(apiAddress.postalCode);  
        address.postal_code = formattedStateCode;         
        var prefName = getPrefectureName(formattedStateCode.substring(0,2));
        address.state_province_name = prefName;
        address.state_province_code = getStateCode(prefName);  
    } else {
        address.state_province_code = getStateCode(apiAddress.stateCode);
        address.state_province_name = apiAddress.stateCode;
    } 

    if (email) {
        address[emailKey || "email"] = email;
    }
    address.phone_number = apiAddress.phone;
    return address;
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

function getProductBrand(product) {
    var paymentApiAttributes = getPaymentApiAttributes();
    var productBrand = product.isVariant() ? product.variationModel.master.brand : product.brand;

    if (productBrand && paymentApiAttributes && paymentApiAttributes["productBrand" + productBrand.toUpperCase()]) {
        productBrand = paymentApiAttributes["productBrand" + productBrand.toUpperCase()];
    }

    return productBrand || "";
}

/**
 * Returns Prefecture name corresponding to postcode Prefix
 * @param {String} postalPrefix
 * @returns String} Prefecture name
 */
function getPrefectureName(postalPrefix) {    
    const POSTAL_MAPPING_ID = "postalMapping"; 
    var mappingKey = new dw.util.MappingKey(postalPrefix);   
    var prefectureName = MappingMgr.getFirst(POSTAL_MAPPING_ID, mappingKey);

    return prefectureName;

}

/**
 * Validate address on the Apple Pay Order
 * @param {String} applePayAddress
 * @returns String} Prefecture name
 */
function validateApplePayAddress(applePayAddress) { 

    var Enums = require("*/cartridge/scripts/helpers/enum");
    // response object from AVS service call
    var validationResult = addressValidationHelper.getValidationResult(applePayAddress);
    
    var resultObj = validationResult.error == null ? validationResult.parseJSON() : validationResult;
    var matchAccuracy = !empty(resultObj) ? resultObj.matchAccuracy : "";
    
    // checks for the address match accuracy, and returns the appropriate response
    switch (matchAccuracy) {
        case AddressValidatorConfig.AVS_MATCH_ACCURACY.ADDRESS_LINE_SUGGESTIONS_FOUND:
        case AddressValidatorConfig.AVS_MATCH_ACCURACY.LAST_LINE_SUGGESTIONS_FOUND:
        case AddressValidatorConfig.AVS_MATCH_ACCURACY.NO_MATCH_FOUND:
            return addressValidationHelper.getAddressChangeResponse(applePayAddress, resultObj);
        case AddressValidatorConfig.AVS_MATCH_ACCURACY.APPROXIMATE_MATCH_FOUND:
        case AddressValidatorConfig.AVS_MATCH_ACCURACY.MATCH_FOUND:
            // exact match
            return {
                valid: true,
                originalAddress: applePayAddress,
                addressVerifiedStatus:
                    !empty(resultObj) && !empty(resultObj.normalizedAddress)
                        ? resultObj.normalizedAddress.verificationStatus
                        : Enums.AVS_STATUS.NotVerified,
            };
        default:
            return {
                valid: false,
                originalAddress: applePayAddress,
                addressVerifiedStatus:
                    !empty(resultObj) && !empty(resultObj.normalizedAddress)
                        ? resultObj.normalizedAddress.verificationStatus
                        : Enums.AVS_STATUS.NotVerified,
            };
    }

}

/**
* Returns externalCustomerID using reliable fallback strategy
* Priority: Session → Basket → Customer Profile → External Profiles
*/
function resolveExternalCustomerID(customer) {
 
    var externalCustomerID = "";
 
    try {
        if (!empty(session.privacy.externalCustomerID)) {
            externalCustomerID = session.privacy.externalCustomerID;
        } else if (empty(externalCustomerID) && customer && customer.authenticated) {
            externalCustomerID = customer.profile &&
                customer.profile.credentials &&
                customer.profile.credentials.externalID
                ? customer.profile.credentials.externalID
                : "";
        }
    } catch (e) {
        Logger.error("resolveExternalCustomerID : Error resolving externalCustomerID:");
    }

    if (empty(externalCustomerID)) {
        Logger.error("resolveExternalCustomerID: externalCustomerID not found");
    }
 
    return externalCustomerID;
}

module.exports = {
    getPaymentApiAttributes: getPaymentApiAttributes,
    getDeviceType: getDeviceType,
    getGapCreditCardType: getGapCreditCardType,
    getAuditData: getAuditData,
    getExternalCustomerAuth: getExternalCustomerAuth,
    getExternalCustomerID: getExternalCustomerID,
    getCCPaymentInstrument: getCCPaymentInstrument,
    getHeaders: getHeaders,
    copyAddressToObject: copyAddressToObject,
    getStateCode: getStateCode,
    getCountryName: getCountryName,
    getExternalCustomerCreationDate: getExternalCustomerCreationDate,
    getProductBrand: getProductBrand,
    copyAddressToObjectNewAPI: copyAddressToObjectNewAPI,
    getPrefectureName: getPrefectureName,
    validateApplePayAddress: validateApplePayAddress,
    copyAddressToObjectNew: copyAddressToObjectNew,
    copyAddressToObjectOMSAPI: copyAddressToObjectOMSAPI,
    resolveExternalCustomerID: resolveExternalCustomerID
};
