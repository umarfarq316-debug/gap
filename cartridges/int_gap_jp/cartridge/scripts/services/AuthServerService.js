"use strict";

var Logger = require("dw/system/Logger").getLogger("AuthServerService");
var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
var APIConstants = require("*/cartridge/scripts/APIConstants");
var JSONHelper = require("*/cartridge/scripts/helpers/json");

function callAuthServer(endpoint, headers, body, client) {
    var response = {
        error: true
    };

    var params = {
        client: client || "japan"
    };

    var requestBody = body || {};

    try {
        Logger.info(
            "AUTH SERVER REQUEST | endpoint={0} | params={1} | headers={2} | body={3}",
            endpoint,
            JSONHelper.stringify(params),
            JSONHelper.stringify(headers || {}),
            JSONHelper.stringify(requestBody)
        );

        response = GapServicesManager.post(APIConstants.AUTH_SERVER_SERVICE)
            .setPath(endpoint)
            .appendParams(params)
            .setHeaders(headers)
            .send({
                body: requestBody
            });

        Logger.info(
            "AUTH SERVER RESPONSE | endpoint={0} | status={1} | error={2} | response={3}",
            endpoint,
            response.responseCode,
            !empty(response.error),
            response.response || ""
        );
    } catch (error) {
        Logger.error("Auth Server Error: {0}", error.message);
    }

    return response;
}

module.exports = {
    callNativeLlsiStates: function (headers, client) {
        return callAuthServer(
            APIConstants.AUTH_SERVER_NATIVE_LLSI_STATES_ENDPOINT,
            headers,
            {},
            client
        );
    }
};
