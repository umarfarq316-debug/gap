"use strict";

var Site = require("dw/system/Site");
var Resource = require("dw/web/Resource");
var System = require("dw/system/System");
var URLUtils = require("dw/web/URLUtils");
var URLAction = require("dw/web/URLAction");


/**
 * Creates an brand switcher model for the header
 * @returns {Object}
 */
function get() {
    var enableBrandSwitchByHostname = Site.current.preferences.custom.enableBrandSwitchByHostname;
    var gapHostName = Site.current.preferences.custom.gapHostName;
    var brHostName = Site.current.preferences.custom.brHostName;
    var brBrandName = Resource.msg("global.brand.bananarepublic", "common", null);
    var siteThemes = [];

    var urlAction = new URLAction("Home-Show");
    var theUrl = URLUtils.url(urlAction);

    if (System.getInstanceType() != System.PRODUCTION_SYSTEM) {
        theUrl.append("changeSite", "yes");
    }

    siteThemes.push({
        "sessionRedirectUrl": URLUtils.sessionRedirect(gapHostName, theUrl).toString(),
        "brandName": Resource.msg("global.brand.gap", "common", null)
    });

    if (!enableBrandSwitchByHostname || System.getInstanceType() != System.PRODUCTION_SYSTEM) {
        theUrl.append("brand", brBrandName);
    }

    siteThemes.push({
        "sessionRedirectUrl": URLUtils.sessionRedirect(brHostName, theUrl).toString(),
        "brandName": brBrandName
    });

    return {
        siteThemes: siteThemes,
        isDisplay: gapHostName && brHostName
    };
}

module.exports = {
    get: get,
};
