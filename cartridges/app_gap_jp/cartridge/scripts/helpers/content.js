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


module.exports = {
    getAssetID: getAssetID,
    getAsset: getAsset
};
