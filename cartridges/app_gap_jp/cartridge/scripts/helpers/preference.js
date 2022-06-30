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
* Returns the value of product carousel size for active brand
*
* @return {Object}
*/
function getProductCarouselSize() {
    var productCarouselSize = null;
    productCarouselSize = BrandHelper.isGAPBrand() ? getValue("productCarouselSizeForGAP") : getValue("productCarouselSizeForBR");
    if (productCarouselSize != null && typeof productCarouselSize !== "undefined") {
        productCarouselSize = JSON.parse(productCarouselSize);
    } else {
        // set default value if there is no value in the preference
        productCarouselSize = {
            "desktop": 5,
            "mobile": 3
        };
    }
    return productCarouselSize;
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
    getProductCarouselSize: getProductCarouselSize,
    isEnabled: isEnabled,
    getValue: getValue
};
