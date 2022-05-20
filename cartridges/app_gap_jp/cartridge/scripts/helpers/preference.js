"use strict";

var Site = require("dw/system/Site");
var BrandHelper = require("*/cartridge/scripts/helpers/brand");

/**
* Check if wishlist is enabled in site preference
*
* @return {Boolean}
*/
function isWishlistEnabled() {
    return BrandHelper.isGAPBrand() ? Site.current.preferences.custom.enableWishlistForGAP : Site.current.preferences.custom.enableWishlistForBR;
}

module.exports = {
    isWishlistEnabled: isWishlistEnabled
};
