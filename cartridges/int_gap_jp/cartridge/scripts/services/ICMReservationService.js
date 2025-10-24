"use strict";

/**
 * ICM Reservation (bulk_insertions)
 * Uses GapServicesManager + OAuth Bearer (same pattern as OMS).
 * Appends ?client=<value> using appendParams().
 */

var Logger = require("dw/system/Logger").getLogger("Checkout", "ICMReservationService");
var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
var APIConstants = require("*/cartridge/scripts/APIConstants");
var AuthHelper = require("*/cartridge/scripts/login/auth");
var UUIDUtils = require("dw/util/UUIDUtils");

function buildTraceparent() {
    // 00-<32hex traceId>-0000000000000001-00
    var traceId = UUIDUtils.createUUID().replace(/-/g, "").substring(0, 32).toLowerCase();
    return "00-" + traceId + "-0000000000000001-00";
}

function buildHeaders() {
    var headers = {
        "Content-Type": APIConstants.CONTENT_TYPE_JSON || "application/json",
        "Accept": APIConstants.CONTENT_TYPE_JSON || "application/json",
        "traceparent": buildTraceparent()
    };

    try {
        var token = AuthHelper.getOAuthAccessToken();
        if (!token) token = AuthHelper.obtainAnonymousAccessToken("GapAnonymousAuthentication");
        if (token) headers.Authorization = "Bearer " + token;
        else Logger.error("ICMReservationService: No access token available");
    } catch (e) {
        Logger.error("ICMReservationService: Error obtaining token: {0}", e.message);
    }

    return headers;
}

/**
 * @param {{ body:Object, client?:string }} req
 * @returns {{ ok:boolean, response:Object, status:number }}
 */
function reserve(req) {
    try {
        var headers = buildHeaders();
        var client = (req && req.client) ? String(req.client) : "SFCC";

        // Build service call in the same style as OMS
        var svc = GapServicesManager
            .post(APIConstants.ICM_RESERVATION_SERVICE)
            .setHeaders(headers)
            .appendParams({ client: client });

        var call = svc.send({ body: req.body });

        if (call && call.error) {
            Logger.error("ICMReservationService error: {0}", call.errorMessage || "unknown_error");
            return { ok: false, response: call, status: 500 };
        }

        var payload = (call && typeof call.parseJSON === "function")
            ? call.parseJSON()
            : (call.object || call);

        return { ok: true, response: payload, status: call.responseCode || 200 };

    } catch (e) {
        Logger.error("ICMReservationService exception: {0}\n{1}", e.message, e.stack);
        return { ok: false, response: { error: e.message }, status: 500 };
    }
}

module.exports = { reserve: reserve };
