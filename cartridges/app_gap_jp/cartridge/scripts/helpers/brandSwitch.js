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

    var urlAction = new URLAction("Home-Show");
    var gapUrl = URLUtils.url(urlAction);
    var brUrl = URLUtils.url(urlAction);
    // Add check System.getInstanceType for PROD instance before go-live
    if (!enableBrandSwitchByHostname) {
        gapUrl.append("brand", gapBrandName);
        brUrl.append("brand", brBrandName);
    }

    brands.push({
        "sessionRedirectUrl": URLUtils.sessionRedirect(gapHostName, gapUrl).toString(),
        "name": gapBrandName,
        "active": BrandHelper.getActiveBrandId() == gapBrandName ? true : false
    });

    brands.push({
        "sessionRedirectUrl": URLUtils.sessionRedirect(brHostName, brUrl).toString(),
        "name": brBrandName,
        "active": BrandHelper.getActiveBrandId() == brBrandName ? true : false
    });

    return {
        brands: brands,
        isDisplayed: gapHostName && brHostName
    };
}

module.exports = {
    generateBrandSwitcherURLs: generateBrandSwitcherURLs
};
