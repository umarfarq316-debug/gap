"use strict";

var Site = require("dw/system/Site");
var URLUtils = require("dw/web/URLUtils");
var URLAction = require("dw/web/URLAction");
var Resource = require("dw/web/Resource");

/**
 * Creates an brand switcher model for the header
 * @returns {Object}
 */
function get() {
    var gapHostName = Site.current.preferences.custom.gapHostName;
    var brHostName = Site.current.preferences.custom.brHostName;
    var brBrandName = Resource.msg("global.brand.bananarepublic", "common", null);
    var siteThemes = [];

    var urlAction = new URLAction("Home-Show");
    var theUrl = URLUtils.url(urlAction);
    theUrl.append("changeSite", "yes");

    siteThemes.push({
        "sessionRedirectUrl": URLUtils.sessionRedirect(gapHostName, theUrl).toString(),
        "brandName": Resource.msg("global.brand.gap", "common", null)
    });

    if (gapHostName == brHostName) {
        theUrl.append("brandID", brBrandName);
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
