"use strict";

var Logger = require("dw/system/Logger").getLogger("AuthServerService");
var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
var APIConstants = require("*/cartridge/scripts/APIConstants");
var JSONHelper = require("*/cartridge/scripts/helpers/json");

function normalizeBody(body) {
    if (empty(body)) {
        return {};
    }

    // If body was accidentally stringified before reaching service, convert back to object
    if (typeof body === "string") {
        try {
            return JSONHelper.parse(body);
        } catch (e) {
            Logger.error("Auth Server invalid request body string: {0}", body);
            return {};
        }
    }

    return body;
}

function callAuthServer(endpoint, headers, body, client) {
    var response = { error: true };
    var params = { client: client || "mobile" };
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
            .send({
                headers: headers,
                body: JSONHelper.stringify(requestBody)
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
    },

    callNativeAuthenticate: function (headers, requestBody, client) {
        return callAuthServer(
            APIConstants.AUTH_SERVER_NATIVE_AUTHENTICATE_ENDPOINT,
            headers,
            requestBody,
            client
        );
    },

    callNativeGuestAuthenticate: function (headers, requestBody, client) {
        return callAuthServer(
            APIConstants.AUTH_SERVER_NATIVE_GUEST_AUTHENTICATE_ENDPOINT,
            headers,
            requestBody,
            client
        );
    },

    callNativeRefresh: function (headers, requestBody, client) {
        return callAuthServer(
            APIConstants.AUTH_SERVER_NATIVE_REFRESH_ENDPOINT,
            headers,
            requestBody,
            client
        );
    },

    callNativeRevoke: function (headers, requestBody, client) {
        return callAuthServer(
            APIConstants.AUTH_SERVER_NATIVE_REVOKE_ENDPOINT,
            headers,
            requestBody,
            client
        );
    },

    callNativeCreate: function (headers, requestBody, client) {
        return callAuthServer(
            APIConstants.AUTH_SERVER_NATIVE_CREATE_ENDPOINT,
            headers,
            requestBody,
            client
        );
    }
};
