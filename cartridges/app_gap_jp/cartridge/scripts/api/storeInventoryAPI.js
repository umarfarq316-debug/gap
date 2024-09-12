"use strict";

var ApiConstants = require("*/cartridge/scripts/APIConstants");
var preferences = require("*/cartridge/scripts/helpers/preference");
var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");

function storeInventoryAPI(data) {
    var UrlsHelper = require("*/cartridge/scripts/helpers/url.js");
    var queryParams = {
        sku_ids: data.productId,
        brand: data.brand,
        store_ids: data.storesIds 
    };
    var path = UrlsHelper.appendParams(ApiConstants.STORE_INVENTORY_ENDPOINT, queryParams);
    var headers = {
        "Content-Type": ApiConstants.STORE_CONTENT_TYPE_JSON,
        "Accept": ApiConstants.STORE_CONTENT_TYPE_JSON,
        "apiKey": preferences.getValue("gapStoreInventoryApiKey")
    };

    var response = GapServicesManager.get(ApiConstants.STORE_INVENTORY_GET_SERVICE)
        .setPath(path)
        .setHeaders(headers)
        .send({});

    return response;
}

module.exports = {
    storeInventoryAPI: storeInventoryAPI
};
