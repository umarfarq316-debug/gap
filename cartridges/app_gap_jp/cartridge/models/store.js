"use strict";

var base = module.superModule;
var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
var BrandHelper = require("*/cartridge/scripts/helpers/brand");
var URLUtils = require("dw/web/URLUtils");
var server = require("server");

function getPrefectures() {
    var  stateForm = server.forms.getForm("states");
    var prefectures = stateForm.stateCode.options;
    return prefectures;
}

function getPhoneNumbers(phoneNumber) {
    var phoneNumbers = [];

    if (phoneNumber && phoneNumber.includes(" ") || phoneNumber.includes(",")) {
        phoneNumbers = phoneNumber.includes(" ") ? phoneNumber.split(" ") : phoneNumber.split(",");
    } else {
        phoneNumbers.push(phoneNumber);
    }

    return phoneNumbers;
}

module.exports = function store(storeObject, storeDistance)  {
    base.call(this, storeObject);
    var activeBrand = BrandHelper.getActiveBrandId();
    var storeDetailsUrl = URLUtils.url("Stores-Find", "brand", activeBrand, "storeID", this.ID);
    if (storeObject.custom && storeObject.custom.brand) {
        this.brand = storeObject.custom.brand;
    }
    if (storeObject.custom && storeObject.custom.storeType) {
        this.storeType = storeObject.custom.storeType;
    }
    if (storeObject.custom && storeObject.custom["store-specialty"]) {
        this.productTypes = storeObject.custom["store-specialty"];
    }
    if (storeObject.custom && storeObject.custom.storespecialhrs) {
        this.storeSpecialHrs = storeObject.custom.storespecialhrs.markup;
    }
    this.storeDistance = storeDistance;
    if (storeDetailsUrl) {
        this.detailsUrl = storeDetailsUrl;
    }
    if (storeObject.stateCode) {
        this.prefecture = isNaN(parseInt(storeObject.stateCode, 10)) ? storeObject.stateCode : getPrefectures()[parseInt(storeObject.stateCode, 10)].value;
    }

    if (!empty(storeObject.phone)) {
        this.phone = getPhoneNumbers(storeObject.phone);
    }
};
