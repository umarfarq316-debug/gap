"use strict";

var Site = require("dw/system/Site");
var Resource = require("dw/web/Resource");
var URLUtils = require("dw/web/URLUtils");
var URLAction = require("dw/web/URLAction");
var BrandHelper = require("*/cartridge/scripts/helpers/brand");

/**
 * Creates an brand switcher model for the header
 * @returns {Object}
 */
function generateBrandSwitcherURLs() {
    var enableBrandSwitchByHostname = Site.current.preferences.custom.enableBrandSwitchByHostname;
    var gapHostName = Site.current.preferences.custom.gapHostName;
    var brHostName = Site.current.preferences.custom.brHostName;
    var brBrandName = Resource.msg("global.brand.bananarepublic", "common", null);
    var gapBrandName = Resource.msg("global.brand.gap", "common", null);
    var brands = [];

    var activeBrandID = BrandHelper.getActiveBrandId();
    var isGapBrand = activeBrandID === gapBrandName;
try {

    var urlAction = new URLAction("Home-Show");
    var gapUrl = URLUtils.url(urlAction);
    var brUrl = URLUtils.url(urlAction);
    // Add check System.getInstanceType for PROD instance before go-live
    if (!enableBrandSwitchByHostname) {
        gapUrl.append("brand", gapBrandName);
        brUrl.append("brand", brBrandName);
    }

    gapUrl = isGapBrand ? gapUrl : gapUrl.append("ssiteID", "BR_JP");
    brUrl = !isGapBrand ? brUrl : brUrl.append("ssiteID", "GAP_JP");

    brands.push({
        "sessionRedirectUrl": URLUtils.sessionRedirect(gapHostName, gapUrl).toString(),
        "name": gapBrandName,
        "active": isGapBrand
    });

    brands.push({
        "sessionRedirectUrl": URLUtils.sessionRedirect(brHostName, brUrl).toString(),
        "name": brBrandName,
        "active": !isGapBrand
    });

    return {
        brands: brands,
        isDisplayed: gapHostName && brHostName
    };
    } catch (error) {
    var e = error;
    var x = e;
}
}

/**
 * @description gets the logo (Static URL) of the given brand and the active status
 * @param {Object} brand
 * @param {Boolean} isGapBrand
 * @returns URL
 */
function getBrandFooterLogo(brand, isGapBrand) {
    var isActive = brand.active;
    var brandName = brand.name;
    var logoPath = "";
    if (isGapBrand) {
        logoPath = "images/brand/" + (isActive ? brandName + ".png" : brandName + "-dark.svg");
    } else {
        logoPath = "images/" + (isActive ? "brand/" + brandName + "-dark.svg" : "logo/" + brandName + "-dark.svg");
    }

    return URLUtils.staticURL(logoPath);
}

module.exports = {
    generateBrandSwitcherURLs: generateBrandSwitcherURLs,
    getBrandFooterLogo: getBrandFooterLogo
};
