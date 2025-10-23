"use strict";

/**
 * BOPIS Inventory Helper — checks basket items against SFCC store inventory.
 * - Uses ProductInventoryMgr, ProductInventoryList, ProductInventoryRecord
 * - Store inventory list ID = storeId
 * - Gates by brand and BOPIS eligibility
 */

var BasketMgr = require("dw/order/BasketMgr");
var StoreMgr = require("dw/catalog/StoreMgr");
var ProductInventoryMgr = require("dw/catalog/ProductInventoryMgr");

function lower(v) {
    return (v && String(v).toLowerCase()) || "";
}

function getBrandFromPLI(pli) {
    try {
        if (pli.custom && pli.custom.brand) return lower(pli.custom.brand);
        if (pli.product && pli.product.custom && pli.product.custom.brand)
            return lower(pli.product.custom.brand);
    } catch (e) {}
    return "";
}

function isBopisEligible(pli) {
    try {
        if (pli.custom && pli.custom.isBopisEligible === false) return false;
        if (pli.product && pli.product.custom && pli.product.custom.isBopisEligible === false)
            return false;
    } catch (e) {}
    return true;
}

function getRequestedQty(pli) {
    return pli.quantity && pli.quantity.value
        ? Number(pli.quantity.value)
        : Number(pli.quantityValue || 1);
}

function availabilityForProduct(invList, productId) {
    if (!invList || !productId) {
        return { exists: false, perpetual: false, ats: 0 };
    }

    var record = invList.getRecord(productId);
    if (!record) {
        return { exists: false, perpetual: false, ats: 0 };
    }

    var perpetual = record.perpetual;
    var atsQty = 0;

    try {
        var ats = record.getATS(); // Quantity
        atsQty = ats ? ats.getValue() : 0;
    } catch (e) {
        atsQty = 0;
    }

    return { exists: true, perpetual: perpetual, ats: atsQty };
}

/**
 * Main entry
 * @param {string} storeId
 * @param {string} brand ("gap" or "br")
 * @returns {Object}
 */
function checkBasketInventory(storeId, brand) {
    var store = StoreMgr.getStore(storeId);
    if (!store) {
        return { ok: false, error: "invalid_store" };
    }

    if (!store.custom || store.custom.isBopisEnabled !== true) {
        return { ok: false, error: "store_not_bopis_enabled" };
    }

    // The store’s inventory list ID = storeId
    var invList = ProductInventoryMgr.getInventoryList(storeId);
    if (!invList) {
        return { ok: false, error: "inventory_list_not_found", listId: storeId };
    }

    var basket = BasketMgr.getCurrentBasket();
    if (!basket) {
        return { ok: false, error: "empty_basket" };
    }

    var allPLIs = basket.getAllProductLineItems().toArray();
    var selectedBrand = lower(brand || "");
    var candidates = [];
    var gatedOut = [];

    allPLIs.forEach(function (pli) {
        var pliBrand = getBrandFromPLI(pli);
        if (selectedBrand && pliBrand && pliBrand !== selectedBrand) {
            gatedOut.push(pli.UUID);
            return;
        }
        if (isBopisEligible(pli)) {
            candidates.push(pli);
        }
    });

    if (candidates.length === 0) {
        return {
            ok: true,
            storeId: storeId,
            brand: selectedBrand,
            totalSkus: 0,
            inStockCount: 0,
            gatedOutPliUUIDs: gatedOut,
            lineItems: {},
            message: "no_bopis_candidates"
        };
    }

    var lineItems = {};
    var inStockCount = 0;

    candidates.forEach(function (pli) {
        var productId = String(pli.productID);
        var requestedQty = getRequestedQty(pli);
        var result = availabilityForProduct(invList, productId);
        var availableQty = result.perpetual ? Number.MAX_SAFE_INTEGER : result.ats;
        var inStock = availableQty >= requestedQty;

        if (inStock) inStockCount++;

        lineItems[pli.UUID] = {
            productId: productId,
            requestedQty: requestedQty,
            availableQty: result.perpetual ? "perpetual" : availableQty,
            inStock: inStock,
            suggestedFulfillment: inStock ? "pickup" : "ship"
        };
    });

    return {
        ok: true,
        storeId: storeId,
        brand: selectedBrand,
        totalSkus: candidates.length,
        inStockCount: inStockCount,
        gatedOutPliUUIDs: gatedOut,
        lineItems: lineItems
    };
}

module.exports = {
    checkBasketInventory: checkBasketInventory
};
