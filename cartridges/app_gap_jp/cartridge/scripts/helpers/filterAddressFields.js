"use strict";

var Site = require("dw/system/Site");
var regexString = Site.getCurrent().getCustomPreferenceValue("blockedRegex"); // Regex for blocking characters

/**
 * Removes disallowed characters from a string based on the blocklist regex.
 * @param {string} value - The string to sanitize.
 * @returns {string} - Sanitized string with disallowed characters removed.
 */
function removeBlockedCharacters(value) {
    if (!value) {
        return value; // Return as is if value is null or undefined
    }

    var blockListRegex = new RegExp(regexString, "g"); // Convert the custom preference to a regex
    return value.replace(blockListRegex, ""); // Remove all occurrences of blocked characters
}

/**
 * Sanitize address fields by removing blocked characters in address1 and address2.
 * @param {Object} address - The address object with fields to sanitize.
 */
function sanitizeAddressFields(address) {
    if (address.address1) {
        address.address1 = removeBlockedCharacters(address.address1); // Remove blocked characters
    }
    if (address.address2) {
        address.address2 = removeBlockedCharacters(address.address2); // Remove blocked characters
    }
    return address;
}

/**
 * Sanitize billing address fields by removing blocked characters in address1 and address2.
 * @param {Object} address - The billing address object with fields to sanitize.
 */
function sanitizeBillingAddressFields(address) {
    if (address.address1.value) {
        address.address1.value = removeBlockedCharacters(address.address1.value); // Remove blocked characters
    }
    if (address.address2.value) {
        address.address2.value = removeBlockedCharacters(address.address2.value); // Remove blocked characters
    }
    return address;
}

module.exports = {
    sanitizeAddressFields: sanitizeAddressFields,
    sanitizeBillingAddressFields: sanitizeBillingAddressFields
};
