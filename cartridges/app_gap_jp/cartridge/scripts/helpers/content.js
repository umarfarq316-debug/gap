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


module.exports = {
    getAssetID: getAssetID
};
