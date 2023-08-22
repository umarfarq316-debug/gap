/* eslint-disable guard-for-in, no-restricted-syntax */

"use strict";

/* global empty, request session */
// API includes
var ISML = require("dw/template/ISML");

// OSF module includes
var OSFLicenseManager = require("*/cartridge/scripts/utils/osfLicenseManager");
var OSFLicense = require("*/cartridge/scripts/utils/osfLicense");
var productList = require("*/cartridge/productsMapping.json");
var sessionUserName = session.getUserName();
if (sessionUserName === "storefront") {
    throw Error("Unauthorized Access");
}

/**
 * @description get instaled license information
 */
function getLicenses() {
    var installedProducts = [];
    var installedLicenses = OSFLicense.getLicenses();
    for (var index in installedLicenses) {
        var license = installedLicenses[index];
        installedProducts.push(license.productName);
    }

    ISML.renderTemplate("licenses", {
        osfLicenses: installedLicenses,
        productList: productList.PRODUCTS,
        installedProducts: installedProducts
    });
}
exports.GetLicenses = getLicenses;
exports.GetLicenses.public = true;

/**
 * @description install new license
 */
function saveLicense() {
    var license = JSON.parse(request.httpParameterMap.requestBodyAsString);

    if ((empty(license.productID) || empty(license.productCode)) && !empty(license.activationKey)) {
        var licenseCredential = OSFLicenseManager.searchProductCredential(license.productName);
        license.productCode = licenseCredential.productCode;
        license.productID = licenseCredential.productID;
    }

    OSFLicenseManager.installLicense(license);
}
exports.SaveLicense = saveLicense;
exports.SaveLicense.public = true;

/**
 * @description remove existing license
 */
function removeLicense() {
    var licenseObj = JSON.parse(request.httpParameterMap.requestBodyAsString);
    var licenseToRemove = OSFLicense.getLicense(licenseObj.licenseUniqueID);

    var equalProduct = licenseToRemove.productCode === licenseObj.productCode;
    var isValid = licenseToRemove.isValid;
    var isInstalled = licenseToRemove.isInstalled;

    if (licenseObj.action && equalProduct && (isValid || isInstalled)) {
        return;
    }
    ISML.renderTemplate("json", {
        jsonObject: licenseToRemove.remove()
    });
}
exports.RemoveLicense = removeLicense;
exports.RemoveLicense.public = true;

/**
 * @description Update license by removing and re adding license
 */
function updateLicense() {
    removeLicense();
    saveLicense();
}
exports.UpdateLicense = updateLicense;
exports.UpdateLicense.public = true;
