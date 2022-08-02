"use strict";

/**
 * Gets the value of the given attribute from the given object.
 *
 * @param {Object} obj the extensible object
 * @param {String} attribute attribute name
 * @return {Object} returns value of the attribute or null
 */
function getAttributeValue(obj, attribute) {
    if (!empty(obj.custom) && Object.hasOwnProperty.call(obj.custom, attribute)) {
        return obj.custom[attribute];
    }

    return null;
}

module.exports = Object.assign((module.superModule || {}), {
    getAttributeValue: getAttributeValue
});
