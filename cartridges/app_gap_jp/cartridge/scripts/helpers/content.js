"use strict";

var suffix = require("*/cartridge/scripts/helpers/brand").getActiveBrandId();

/**
* Returns a potentially suffixed content asset ID
*
* @return {String}
*/
function getAssetID(cid) {
    return cid + "-" + suffix;
}

/**
* Returns a potentially suffixed content asset
*
* @return {Content Asset}
*/
function getAsset(cid) {
    var assetID = getAssetID(cid);
    var content = require("dw/content/ContentMgr").getContent(assetID);
    if (content && content.online) {
        return content;
    }
    return null;
}

/**
 * Get generic unavailable service error message
 * @returns {String}
 */
function getUnavailableServiceErrorMessage() {
    var URLUtils = require("dw/web/URLUtils");
    var Resource = require("dw/web/Resource");
    var preferenceHelper = require("*/cartridge/scripts/helpers/preference");

    var customerServiceAssetName = preferenceHelper.getValueFromBrandSpecificJson("customerServiceAssetName");
    var customerServiceUrl = customerServiceAssetName ? URLUtils.url("Page-Show", "cid", customerServiceAssetName).toString() : "";

    return Resource.msgf("service.nodata.warning.message", "common", null, customerServiceUrl);
}

module.exports = {
    getAssetID: getAssetID,
    getAsset: getAsset,
    getUnavailableServiceErrorMessage: getUnavailableServiceErrorMessage
};
