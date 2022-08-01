"use strict";

/* API Includes */
var Logger = require("dw/system/Logger").getLogger("GapTech");

/**
 * Retrieves line item taxes associated with a basket or order
 * @param {dw.order.LineItemCtnr || dw.order.Order} lineItemCtnr - Line item container or order
 * @returns {Object} - Object containing line item taxes
 */
function getTaxes(lineItemCtnr) {
    // Check empty value
    if (lineItemCtnr == null) {
        Logger.error("Mandatory input parameter lineItemCtnr/Order is missing");
        return {};
    }

    var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
    var APIConstants = require("*/cartridge/scripts/APIConstants");

    try {
        var requestBody = {};

        // Prepare Vertex accepted data
        requestBody.body = require("~/cartridge/scripts/helpers/VertexTaxHelper.js").createVertexRequestObject(lineItemCtnr);

        if (requestBody.body == null) { // Empty value check
            return {};
        }

        // Preferences
        var apiKey = require("*/cartridge/scripts/helpers/preference").getValue("gapApigeeApiKey");

        // Return HTTP service call JSON response
        var vertexResponse =  GapServicesManager.post(APIConstants.VERTEX_SERVICE)
            .setHeaders({
                "ApiKey": apiKey,
                "Content-Type": APIConstants.CONTENT_TYPE_JSON
            })
            .send(requestBody);

        // Return parsed response
        return vertexResponse.parseJSON();
    } catch (e) {
        Logger.error("[VertexGetTaxes.js #" + e.lineNumber + "] - " + e);
        return {};
    }
}

module.exports = {
    getTaxes : getTaxes
};
