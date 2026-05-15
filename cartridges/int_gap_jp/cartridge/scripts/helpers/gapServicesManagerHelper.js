"use strict";

const JSONHelper = require("*/cartridge/scripts/helpers/json");

/**
 * Constructs filtered address object
 *
 * @param {Object} address
 * @returns {Object}
 */
function getLogMessageForAddressObj(address) {
    return {
        addressId: address.addressId,
        addressLine2: address.addressLine2,
        city: address.city,
        state: address.state,
        countryCode: address.countryCode,
        zipCode: address.zipCode,
        addressType: address.addressType,
        defaultAddress: address.defaultAddress,
        isGuest: address.isGuest,
        avsCode: address.avsCode,
        creationDate: address.creationDate,
        updateDate: address.updateDate
    };
}

/**
 * Returns stringified address object for get address service
 *
 * @param {Object} address
 * @returns {String}
 */
function getLogMessageForGetAddressService(address) {
    var addressObj = getLogMessageForAddressObj(address);

    return JSONHelper.stringify({ address: addressObj });
}

/**
 * Returns stringified address object for get addresses service
 *
 * @param {Object} addresses
 * @returns {String}
 */
function getLogMessageForGetAddressesService(addresses) {
    var addressList = addresses.map(function (address) {
        return getLogMessageForAddressObj(address);
    });

    return JSONHelper.stringify({
        addresses: addressList
    });
}

/**
 * Returns stringified address object for save address service
 *
 * @param {Object} address
 * @returns {String}
 */
function getLogMessageForSaveAddressService(address) {
    var addressObj = getLogMessageForAddressObj(address);

    return JSONHelper.stringify({ address: addressObj });
}

/**
 * Returns stringified address object for update address service
 *
 * @param {Object} address
 * @returns {String}
 */
function getLogMessageForUpdateAddressService(address) {
    var addressObj = getLogMessageForAddressObj(address);

    return JSONHelper.stringify({ address: addressObj });
}

/**
 * Constructs filtered credit card object
 *
 * @param {Object} creditCard
 * @returns {Object}
 */
function getLogMessageForCreditCardObj(creditCard) {
    return {
        idType: creditCard.idType,
        lastFourDigits: creditCard.lastFourDigits,
        type: creditCard.type,
        billingAddress: {
            addressLine2: creditCard.billingAddress ? creditCard.billingAddress.addressLine2 : "",
            city: creditCard.billingAddress ? creditCard.billingAddress.city : "",
            state: creditCard.billingAddress ? creditCard.billingAddress.state : "",
            countryCode: creditCard.billingAddress ? creditCard.billingAddress.countryCode : "",
            zipCode: creditCard.billingAddress ? creditCard.billingAddress.zipCode : "",
            isGuest: creditCard.billingAddress ? creditCard.billingAddress.isGuest : ""
        }
    };
}

/**
 * Constructs filtered credit card auth object
 *
 * @param {Object} authObj
 * @returns {Object}
 */
function getLogMessageForCreditCardAuthObj(authObj) {
    var creditCardAuthObj = {};

    var auditData = authObj.auditData;

    if (auditData) {
        creditCardAuthObj["auditData"] = {
            clientApp: auditData.clientApp,
            customerId: auditData.customerId,
            trackingId: auditData.trackingId,
            userAgent: auditData.userAgent
        };
    }

    var header = authObj.header;

    if (header) {
        creditCardAuthObj["header"] = {
            brand: header.brand,
            channel: header.channel,
            correlationId: header.correlationId,
            currency: header.currency,
            marketCode: header.marketCode,
            orderNumber: header.orderNumber
        };
    }

    var payment = authObj.payments && authObj.payments.length > 0 ? authObj.payments[0] : null;

    if (payment) {
        creditCardAuthObj["payments"] = [
            {
                amount: payment.amount,
                billingAddress: {
                    addressLine2: payment.billingAddress ? payment.billingAddress.addressLine2 : "",
                    cityName: payment.billingAddress ? payment.billingAddress.cityName : "",
                    stateProvinceCode: payment.billingAddress ? payment.billingAddress.stateProvinceCode : "",
                    stateProvinceName: payment.billingAddress ? payment.billingAddress.stateProvinceName : "",
                    countryCode: payment.billingAddress ? payment.billingAddress.countryCode : "",
                    countyName: payment.billingAddress ? payment.billingAddress.countyName : "",
                    postalCode: payment.billingAddress ? payment.billingAddress.postalCode : "",
                    isGuest: payment.billingAddress ? payment.billingAddress.isGuest : ""
                },
                paymentIdentifier: payment.paymentIdentifier,
                paymentIdentifierFormat: payment.paymentIdentifierFormat,
                paymentMode: payment.paymentMode
            }
        ];
    }

    return creditCardAuthObj;
}

/**
 * Returns stringified credit card object for save credit card service
 *
 * @param {Object} creditCard
 * @returns {String}
 */
function getLogMessageForSaveCreditCardService(creditCard) {
    var creditCardObj = getLogMessageForCreditCardObj(creditCard);

    return JSONHelper.stringify({ creditCard: creditCardObj });
}

/**
 * Returns stringified credit card auth object for credit card auth service
 *
 * @param {Object} creditCardAuthServiceObj
 * @returns {String}
 */
function getLogMessageForCreditCardAuthService(creditCardAuthServiceObj) {
    var creditCardAuthObj = getLogMessageForCreditCardAuthObj(creditCardAuthServiceObj);

    return JSONHelper.stringify({ creditCardAuth: creditCardAuthObj });
}

/**
 * Constructs filtered user profile object
 *
 * @param {Object} profile
 * @returns {Object}
 */
function getLogMessageForUserProfileObj(profile) {
    return {
        externalCustomerId: profile.externalCustomerId,
        customerAccountId: profile.customerAccountId,
        zipCode: profile.zipCode,
        firstName: profile.firstName,
        lastName: profile.lastName,
        firstNameKatakana: profile.firstNameKatakana,
        lastNameKatakana: profile.lastNameKatakana,
        phoneNumber: profile.customerProfile ? profile.customerProfile.phoneNumber : profile.phoneNumber,
        gender: profile.gender,
        birthdate: profile.birthDate ? profile.birthDate : profile.dateOfBirth,
        registrationBrand: profile.registrationBrand,
        locale: profile.locale,
        marketCode: profile.marketCode,
        customerProfile: profile.customerProfile,
        accountType: profile.accountType,
        active: profile.active,
        createdBy: profile.createdBy,
        creationDate: profile.creationDate,
        updatedDate: profile.updatedDate,
        updatedBy: profile.updatedBy,
        specialCare: profile.specialCare
    };
}

/**
 * Returns stringified user profile object for save user profile service
 *
 * @param {Object} profile
 * @returns {String}
 */
function getLogMessageForSaveUserProfileService(profile) {
    var profileObj = getLogMessageForUserProfileObj(profile);

    return JSONHelper.stringify({ profile: profileObj });
}

/**
 * Constructs filtered card information
 * @param {Object} cardInfo
 */
function getLogMessageForPaymentInfoObj(cardInfo) {
    return {
        cardType: cardInfo.type,
        cardNumber: cardInfo.plaintext.replace(/.(?=([0-9]{4}))/g, "*"),
        index: cardInfo.index
    };
}

/**
 * Returns stringified card information object
 * @param {Object} info
 */
function getLogMessageForCreditCardInfoService(info) {
    var cardDetails = getLogMessageForPaymentInfoObj(info[0]);
    return JSONHelper.stringify({ cardInfo: cardDetails });
}

/**
 * Constructs filtered CRM profile object
 * @param {Object} profile
 * @returns {Object}
 */
function getLogMessageForCRMProfileObj(profile) {
    var availableStoreTypesList = [];
    var availableStoreTypes = profile.availableStoreTypes;
    if (availableStoreTypes) {
        availableStoreTypesList = availableStoreTypes.map(function (storeType) {
            return {
                brand: storeType.brand,
                name: storeType.name
            };
        });
    }

    return {
        availableBrands: profile.availableBrands,
        availableCount: profile.availableCount ? profile.availableCount : "",
        availableEndAt: profile.availableEndAt,
        availableStartAt: profile.availableStartAt,
        availableStoreTypes: availableStoreTypesList,
        bannerImageUrl: profile.bannerImageUrl,
        content: profile.content,
        ecCouponCode: profile.ecCouponCode ? profile.ecCouponCode : "",
        id: profile.id,
        name: profile.name,
    };
}

/**
 * Generate a log message for a CRM profile service.
 * @param {Object} msg - The CRM profile service.
 */
function getLogMessageForCRMProfileService(msg) {
    var formattedMsg = msg;

    if (msg instanceof Array) {
        formattedMsg = msg.map(function (profile) {
            return getLogMessageForCRMProfileObj(profile);
        });
    }

    return JSONHelper.stringify({ message: formattedMsg });
}

/**
 * Filters the log messages to prevent to log sensitive data
 *
 * @param {String} msg
 * @param {String} serviceName
 * @returns {String}
 */
function filterLogMessageByService(msg, serviceName) {
    var APIConstants = require("*/cartridge/scripts/APIConstants");

    try {
        var msgObj = require("*/cartridge/scripts/helpers/json").parse(msg);
    } catch (e) {} // eslint-disable-line no-empty

    if (msgObj) {
        switch (serviceName) {
            case APIConstants.ADDRESS_GET_SERVICE:
                // Filters response object for get address service
                if (msgObj.firstName) {
                    return getLogMessageForGetAddressService(msgObj);
                }

                break;
            case APIConstants.ADDRESSES_GET_SERVICE:
                // Filters response object for get addresses service
                if (msgObj.length > 0 && msgObj[0].firstName) {
                    return getLogMessageForGetAddressesService(msgObj);
                }

                break;
            case APIConstants.ADDRESS_POST_SERVICE:
                // Filters request and response object for save address service
                if (!empty(msgObj.firstName)) {
                    return getLogMessageForSaveAddressService(msgObj);
                }

                break;
            case APIConstants.ADDRESS_UPDATE_SERVICE:
                // Filters request and response object for update address service
                if (!empty(msgObj.firstName)) {
                    return getLogMessageForUpdateAddressService(msgObj);
                }

                break;
            case APIConstants.CC_SAVE_SERVICE:
                // Filters request and response object for save credit card service
                if (!empty(msgObj.lastFourDigits)) {
                    return getLogMessageForSaveCreditCardService(msgObj);
                }

                break;
            case APIConstants.CC_AUTH_SERVICE:
                // Filters request and response object for credit card auth service
                if (!empty(msgObj.payments)) {
                    return getLogMessageForCreditCardAuthService(msgObj);
                }

                break;
            case APIConstants.CC_TOKEN_SERVICE:
                // Filters request and response object for credit card auth service
                if (msgObj.length > 0 && msgObj[0].type && msgObj[0].plaintext) {
                    return getLogMessageForCreditCardInfoService(msgObj);
                }

                break;
            case APIConstants.CUSTOMER_POST_SERVICE:
                // Filters request and response object for save user profile service
                if (!empty(msgObj.firstName)) {
                    return getLogMessageForSaveUserProfileService(msgObj);
                }

                break;
            case APIConstants.OAUTH_USER_INFO_SERVICE:
                // Filters request and response object for regestering user profile service
                if (!empty(msgObj.emailAddress)) {
                    return getLogMessageForSaveUserProfileService(msgObj);
                }
                break;
            case APIConstants.CRM_PROFILE_SERVICE:
                // Filters request and response object for CRM profile service
                if ((msgObj.message && msgObj.message.length > 0)) {
                    return getLogMessageForCRMProfileService(msgObj.message);
                }
                break;
        }
    }

    return msg;
}

module.exports = {
    filterLogMessageByService: filterLogMessageByService
};
