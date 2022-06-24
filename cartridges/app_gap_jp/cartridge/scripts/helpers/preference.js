"use strict";

var Site = require("dw/system/Site");
var BrandHelper = require("*/cartridge/scripts/helpers/brand");

/**
* Check if wishlist is enabled in site preference
*
* @return {Boolean}
*/
function isWishlistEnabled() {
    return BrandHelper.isGAPBrand() ? isEnabled("enableWishlistForGAP") : isEnabled("enableWishlistForBR");
}

/**
* Check if einstein popular search terms is enabled in site preference
*
* @return {Boolean}
*/
function isPopularSearchTermsEnabled() {
    return BrandHelper.isGAPBrand() ? isEnabled("enableEinsteinPopularSearchTermsGAP") : isEnabled("enableEinsteinPopularSearchTermsBR");
}

/**
* Returns a value of boolean site preference
* Otherwise false is returned.
* @return {Boolean}
*/
function isEnabled(preferenceID) {
    return preferenceID in Site.current.preferences.custom ? Site.current.preferences.custom[preferenceID] : false;
}

/**
* Returns a value of site preference
* Otherwise null is returned.
*
* @return {String|null}
*/
function getValue(preferenceID) {
    return preferenceID in Site.current.preferences.custom ? Site.current.preferences.custom[preferenceID] : null;
}

module.exports = {
    isWishlistEnabled: isWishlistEnabled,
    isPopularSearchTermsEnabled: isPopularSearchTermsEnabled,
    isEnabled: isEnabled,
    getValue: getValue
};
