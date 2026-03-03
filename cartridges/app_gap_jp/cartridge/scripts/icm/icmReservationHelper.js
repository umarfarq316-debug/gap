"use strict";

/**
 * Builds the ICM reservation payload from an ORDER
 * and applies the response back to ORDER PLIs.
 * Reads brand-specific config (including TTL + client) from bopisConfiguration.
 */

var Site = require("dw/system/Site");
var Calendar = require("dw/util/Calendar");
var StringUtils = require("dw/util/StringUtils");


function safeLower(s) { return (s && String(s).toLowerCase()) || ""; }

function getBrandCodeForPLI(pli) {
    try {
        if (pli.product && pli.product.brand)
            return safeLower(pli.product.brand);
    } catch (e) {}
    return "gap";
}

function readConfig() {
    var raw = Site.getCurrent().getCustomPreferenceValue("bopisConfiguration");
    try { return raw ? JSON.parse(raw) : {}; } catch (e) { return {}; }
}

function getICMConfig(configJson, brandCode) {
    var key = safeLower(brandCode);
    var node = (configJson && configJson[key]) || {};
    var icm = node.icm || {};
    return {
        enabled: node.enabled !== false,
        market: node.market || "JP",
        brand: node.brand || key.toUpperCase(),
        dropship: node.dropship === true,
        backorder: node.backorder === true,
        ttl: (typeof icm.reserveTTLMin === "number" ? icm.reserveTTLMin : 15),
        client: icm.client || "SFCC"
    };
}

function computeExpireAtISO(ttlMinutes) {
    var minutes = parseInt(ttlMinutes, 10) || 15;
    var cal = new Calendar();
    cal.add(Calendar.MINUTE, minutes);
    return StringUtils.formatCalendar(cal, "yyyy-MM-dd'T'HH:mm:ssXXX");
}

function to3DigitStoreId(id) {
    id = String(id || '');
    return id.replace(/^0+/, '');
}

/**
 * Build reservation payload for ONLY pickup PLIs of the selected brand.
 * @param {dw.order.Order} order
 * @returns {{hasPickup:boolean, client:string, body:Object}}
 */
function buildFromOrder(order) {
    var rows = [];
    var clientForRequest = null;
    var cfgJson = readConfig();

    order.getAllProductLineItems().toArray().forEach(function (pli) {
        // var type = String(pli.custom && pli.custom.fulfillmentType || "");
        var type = "pickup"; // JP: force pickup for testing
        if (type !== "pickup") return;

        var storeId = pli.custom && pli.custom.storeId ? String(pli.custom.storeId) : "";
        if (!storeId) return;

        var brandCode = getBrandCodeForPLI(pli);
        var icmCfg = getICMConfig(cfgJson, brandCode);
        if (!icmCfg.enabled) return;

        if (!clientForRequest) clientForRequest = icmCfg.client;

        var expireAt = computeExpireAtISO(icmCfg.ttl);
        var sku = (pli.product && pli.product.ID) ? String(pli.product.ID) : pli.productID;

        rows.push({
            reference_id: String(pli.UUID),
            data: {
                market: icmCfg.market,
                brand: icmCfg.brand,
                sku: sku,
                node: to3DigitStoreId(storeId),
                quantity: pli.quantityValue,
                dropship: icmCfg.dropship,
                backorder: icmCfg.backorder,
                expire_at: expireAt
            }
        });
    });

    return {
        hasPickup: rows.length > 0,
        client: clientForRequest || "SFCC",
        body: { reservations: rows }
    };
}

/**
 * Apply reservation IDs/TTL back to ORDER PLIs using reference_id (PLI.UUID).
 */
function applyToOrder(currentBasket, icmResponse) {
    var byRef = {};
    (icmResponse && icmResponse.reservations || []).forEach(function (row) {
        if (row && row.reference_id) byRef[String(row.reference_id)] = row.data || {};
    });

    currentBasket.getAllProductLineItems().toArray().forEach(function (pli) {
        if (String(pli.custom && pli.custom.fulfillmentType || "") !== "pickup") return;
        var data = byRef[String(pli.UUID)];
        if (!data) return;

        if (data.id)        pli.custom.bopisReservationId   = String(data.id);
        // if (data.expire_at) pli.custom.bopisReserveExpireAt = String(data.expire_at);
    });
}

module.exports = {
    buildFromOrder: buildFromOrder,
    applyToOrder: applyToOrder
};
