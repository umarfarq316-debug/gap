
'use strict';

var Logger = require('dw/system/Logger');
var UUIDUtils = require('dw/util/UUIDUtils');
var GapServicesManager = require('*/cartridge/scripts/services/GapServicesManager');
var APIConstants = require("*/cartridge/scripts/APIConstants");
var Enums = require("*/cartridge/scripts/helpers/enum");

function cancelOrdeItems(orderNo, lineItems, release_id) {
    try {
        var AuthHelper = require("*/cartridge/scripts/login/auth");
        var accessToken = AuthHelper.getOAuthAccessToken();
        if(!accessToken) {
            accessToken = AuthHelper.obtainAnonymousAccessToken("GapAnonymousAuthentication");
        }

        var payload = {
            "client": Enums.Order.ORIGINATING_CLIENT_APP,
            "requested_by":Enums.Order.Requested_By,
            "line_items": lineItems
        };

        var requestId = UUIDUtils.createUUID();

        var path = orderNo + "/line_items/cancellations";

        var headers = {
            "Authorization": "Bearer " + accessToken,
            "Content-Type": APIConstants.CONTENT_TYPE_JSON,
            "request_id": requestId
        };

        GapServicesManager.patch(APIConstants.ORDER_CANCEL_PATCH_SERVICE).setHeaders(headers)

        var response = GapServicesManager.patch(APIConstants.ORDER_CANCEL_PATCH_SERVICE)
            .setPath(path)
            .setHeaders(headers)
            .send({
                body: payload
            });

        return response;

    } catch (err) {
        Logger.error('Cancel API Error: ' + err.message + ' | ' + err.stack);
        return {
            error: true,
            errorMessage: err.message
        };
    }
}

module.exports = {
    cancelOrdeItems: cancelOrdeItems
};