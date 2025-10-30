"use strict";

// API includes
var Site = require("dw/system/Site");
var Logger = require("dw/system/Logger");
var Cache = require("dw/system/Cache");
var CacheMgr = require("dw/system/CacheMgr");
var JSONHelper = require("~/cartridge/scripts/helpers/json");

// script modules
var BrandHelper = require("~/cartridge/scripts/helpers/brand");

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
        productCarouselSize = JSONHelper.parse(productCarouselSize);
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
    var preferenceValue = getValue(preferenceID);

    if (typeof preferenceValue === "boolean") {
        return preferenceValue;
    } else if (typeof preferenceValue === "string") {
        return preferenceValue.toLowerCase() == "true";
    }

    return false;
}

/**
* Returns a value of site preference.
* Otherwise null is returned.
* @param {String} key A custom preference id
*
* @return {String|null} Returned value for the given custom preference key.
*/
function getValue(key) {
    try {
        // site preference cache instance
        var cache = CacheMgr.getCache("SitePreferences");

        // site preference cache key
        var prefKey = key + "_" + Site.getCurrent().getID();

        // get value from cache if exists
        var prefValue = cache instanceof Cache ? cache.get(prefKey) : null;

        // get value from site preference if the value does not exists in cache and store the value in cache
        if (prefValue == null) {
            prefValue = Site.getCurrent().getCustomPreferenceValue(key);

            // Caching of objects of type dw.value.EnumValue is not supported
            /* global dw */
            if (!(prefValue  instanceof dw.value.EnumValue)) {
                cache.put(prefKey, prefValue);
            }
        }

        return prefValue;

    } catch (error) {
        Logger.error(error.message + " : " + error.stack);

        return Site.getCurrent().getCustomPreferenceValue(key);
    }
}

/**
* Returns a brand value from json site preference
* Otherwise null is returned.
*
* @return {Object}
*/
function getBrandValueFromJson(preferenceID) {
    var prefValue = getValue(preferenceID);

    if (prefValue != null && typeof prefValue !== "undefined") {
        // checking if prefValue is not null and undefined
        try {
            prefValue = JSONHelper.parse(prefValue);
            var brand = BrandHelper.getActiveBrandId();
            prefValue = brand in prefValue ? prefValue[brand] : null;
        } catch (e) {
            Logger.error("Error in fetching site preference value of ID - {0} : [{1}]", preferenceID, e.toString());
            return null;
        }
    }

    return prefValue;
}

/**
* Returns a brand preference value from json site preference
* Otherwise null is returned.
*
* @param {Object} preference - custom preference name
* @return {Object}
*/
function getValueFromBrandSpecificJson(preference) {
    var brandSpecificPreferences = getBrandValueFromJson("brandSpecificPreferences");

    if (brandSpecificPreferences != null) {
        return preference in brandSpecificPreferences ? brandSpecificPreferences[preference] : null;
    }

    return null;
}

/*** Returns country code from site preference
 * @returns { String } country code
 */
function getCountryCode() {
    var pref = Site.getCurrent().getCustomPreferenceValue("countryCode");
    var countryCode = (pref && typeof pref.value !== "undefined") ? String(pref.value) : null;
    if (countryCode !== "JP") {
        Logger.error("The country code in site preference is not set to JP. Current country code: {0}", countryCode);
        countryCode = "JP";
    }
    return countryCode;
}

module.exports = {
    isWishlistEnabled: isWishlistEnabled,
    isPopularSearchTermsEnabled: isPopularSearchTermsEnabled,
    getProductCarouselSize: getProductCarouselSize,
    isEnabled: isEnabled,
    getValue: getValue,
    getBrandValueFromJson: getBrandValueFromJson,
    getValueFromBrandSpecificJson: getValueFromBrandSpecificJson,
    getCountryCode: getCountryCode
};
