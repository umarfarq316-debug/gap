"use strict";

var StringUtils = require("dw/util/StringUtils");
var Site = require("dw/system/Site");
var regexString = Site.getCurrent().getCustomPreferenceValue("allowListRegex");
var isAlreadyEncodedRegExp = Site.getCurrent().getCustomPreferenceValue("isAlreadyEncoded");

/**
 * Encodes disallowed characters in a string using dw.crypto.Encoding.
 * @param {string} value - The string to encode special characters for.
 * @returns {string} - Encoded string with special characters converted.
 */
function encodeSpecialCharacters(value) {
    var allowListRegex =  new RegExp(regexString);  

    return value.split("").map(function (char) {
        if (allowListRegex.test(char)) {
            return char; // Keep allowed characters as is
        } else {
            // Convert character to byte array before encoding
            var base64EncodedChar = StringUtils.encodeBase64(char);
            return `&#${base64EncodedChar};`; // Format as an HTML entity
        }
    }).join("");
}

/**
 * Helper function to check if a field is already encoded.
 * @param {string} value - The value to check.
 * @returns {boolean} - True if the value contains encoded characters, false otherwise.
 */
function isAlreadyEncoded(value) {
    var isEncodedRegExp = new RegExp(isAlreadyEncodedRegExp);
    return isEncodedRegExp.test(value);
}

/**
 * Sanitize address fields, encoding disallowed characters in address1 and address2
 * @param {Object} address - The address object with fields to sanitize
 * @returns {Object} - The updated address object with sanitized fields
 */
function sanitizeAddressFields(address) {
    if (address.address1 && !isAlreadyEncoded(address.address1)) {
        address.address1 = encodeSpecialCharacters(address.address1);
    }
    if (address.address2 && !isAlreadyEncoded(address.address2)) {
        address.address2 = encodeSpecialCharacters(address.address2);
    }
    return address;
}

function sanitizeBillingAddressFields(address) {
    if (address.address1.value && !isAlreadyEncoded(address.address1.value)) {
        address.address1.value = encodeSpecialCharacters(address.address1.value);
    }
    if (address.address2.value && !isAlreadyEncoded(address.address2.value)) {
        address.address2.value = encodeSpecialCharacters(address.address2.value);
    }
    return address;
}

module.exports = {
    sanitizeAddressFields: sanitizeAddressFields,
    sanitizeBillingAddressFields: sanitizeBillingAddressFields
};
