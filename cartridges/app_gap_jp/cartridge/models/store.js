"use strict";

var base = module.superModule;
var preferenceHelper = require("*/cartridge/scripts/helpers/preference");


module.exports = function store(storeObject, storeDistance)  {
    base.call(this, storeObject);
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
    if (storeObject.custom.storeInformation) {
        this.storeInfromation = storeObject.custom.storeInformation;
    }
    if (preferenceHelper.getValue("storeDetailsUrl")) {
        this.detailsUrl = preferenceHelper.getValue("storeDetailsUrl") + this.ID;
    }
};

