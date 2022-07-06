"use strict";

var base = module.superModule;
/**
 * creates a plain object that contains address information
 * @param {dw.order.OrderAddress} addressObject - User's address
 * @returns {Object} an object that contains information about the users address
*/
function createAddressObject(addressObject) {
    var Resource = require("dw/web/Resource");
    var result;
    if (addressObject) {
        result = {
            address1: addressObject.address1,
            address2: addressObject.address2,
            city: addressObject.city,
            firstName: addressObject.firstName,
            lastName: addressObject.lastName,
            ID: Object.hasOwnProperty.call(addressObject, "ID")
                ? addressObject.ID : null,
            addressId: Object.hasOwnProperty.call(addressObject, "ID")
                ? addressObject.ID : null,
            phone: addressObject.phone,
            postalCode: addressObject.postalCode,
            stateCode: addressObject.stateCode,
            jobTitle: addressObject.jobTitle,
            postBox: addressObject.postBox,
            salutation: addressObject.salutation,
            secondName: addressObject.secondName,
            companyName: addressObject.companyName,
            suffix: addressObject.suffix,
            suite: addressObject.suite,
            title: addressObject.title,
            postalCodeSign: Resource.msg("zip.code.official.sign", "checkout", null)
        };

        if (result.stateCode === "undefined") {
            result.stateCode = "";
        }

        if (Object.hasOwnProperty.call(addressObject, "countryCode")) {
            result.countryCode = {
                displayValue: addressObject.countryCode.displayValue,
                value: addressObject.countryCode.value.toUpperCase()
            };
        }
    } else {
        result = null;
    }
    return result;
}

module.exports = function address(addressObject) {
    base.call(this, addressObject);
    this.address = createAddressObject(addressObject);
};
