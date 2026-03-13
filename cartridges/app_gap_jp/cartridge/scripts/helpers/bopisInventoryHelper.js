"use strict";

/**
 * BOPIS Inventory Helper — checks basket items against SFCC store inventory.
 * - Uses ProductInventoryMgr, ProductInventoryList, ProductInventoryRecord
 * - Store inventory list ID = storeId
 * - Gates by brand and exclusion window (no separate isBopisEligible flag)
 */

var BasketMgr = require("dw/order/BasketMgr");
var StoreMgr = require("dw/catalog/StoreMgr");
var ProductInventoryMgr = require("dw/catalog/ProductInventoryMgr");
var Calendar = require("dw/util/Calendar");
var Transaction = require("dw/system/Transaction");
var ProductLineItemsModel = require('*/cartridge/models/productLineItems');

function lower(v) {
    return (v && String(v).toLowerCase()) || "";
}

function getBrandFromPLI(pli) {
    try {
        if (pli.product && pli.product.brand) {
            return lower(pli.product.brand);
        }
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

/**
 * Exclusion rule:
 * If now is within [start, end] → not BOPIS candidate (skip).
 * If only start set → exclude when now >= start.
 * If only end set → exclude when now <= end.
 */
function isExcludedByWindow(pli) {
    var Site = require('dw/system/Site');

    var product = pli.product;
    var master  = product && product.masterProduct;
    var c = master && master.custom ? master.custom : null;
    if (!c) return false;

    var start = c.bopisExclusionStartDate || null;
    var end   = c.bopisExclusionEndDate   || null;

    if (!start || !end) return false;

    var nowMs   = Site.getCurrent().getCalendar().getTime().getTime();
    var startMs = start.getTime();
    var endMs   = end.getTime();

    return nowMs >= startMs && nowMs <= endMs;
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
function checkBasketInventory(storeId, brand, QUflag, updatedUUID) {
    var store = StoreMgr.getStore(storeId);
    if (!store) {
        return { ok: false, error: "invalid_store" };
    }

    if (!store.custom || store.custom.isBopisEnabled !== true) {
        return { ok: false, error: "受け取り可能な商品がありません" };
    }

    // The store’s inventory list ID = storeId
    var invList = ProductInventoryMgr.getInventoryList(store.custom.inventoryListId);
    if (!invList) {
        return { ok: false, error: "受け取り可能な商品がありません", listId: storeId };
    }

    var basket = BasketMgr.getCurrentBasket();
    if (!basket) {
        return { ok: false, error: "empty_basket" };
    }
    var allPLIs = basket.getAllProductLineItems().toArray();
    var selectedBrand = lower(brand || "");
    var lineItems = {};
    var gatedOut = [];
    var candidates = [];

    allPLIs.forEach(function (pli) {
        var uuid = String(pli.UUID);
        var pliBrand = getBrandFromPLI(pli);
        // cross-brand gate
        if ((selectedBrand && pliBrand && pliBrand !== selectedBrand) || isExcludedByWindow(pli)) {
            gatedOut.push(uuid);

            lineItems[uuid] = {
                productId: String(pli.productID),
                requestedQty: getRequestedQty(pli),
                availableQty: 0,
                inStock: false,
                canPickup: false,
                suggestedFulfillment: "ship",
                productBrand: pliBrand
            };
            return;
        }
        candidates.push(pli);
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
    var storeInfo = null;

    if (store) {
        storeInfo = {
            id: store.ID || null,
            name: store.name || "",
            postalCode: store.postalCode || "",
            address1: store.address1 || "",
            address2: store.address2 || "",
            city: store.city || "",
            stateCode: store.stateCode || "",
            storeHours: store.storeHours || "",
            storeBrand: store.custom && store.custom.brand ? store.custom.brand : ""
        };
    } else {
        // Fallback values if store object is missing
        storeInfo = {
            id: storeId || null,
            name: "",
            address1: "",
            address2: "",
            city: "",
            storeHours: "",
            storeBrand: ""
        };
    }

    var inStockCount = 0;
    var productLineItemsModel = new ProductLineItemsModel(basket.productLineItems, 'basket');
    var numItems = productLineItemsModel.totalQuantity;
    var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
    var bopisMaxQTYPerOrder = preferenceHelper.getValue("maxBopisQty");
    candidates.forEach(function (pli) {
        var productId = String(pli.productID);
        var requestedQty = getRequestedQty(pli);
        var result = availabilityForProduct(invList, productId);
        var availableQty = result.perpetual ? Number.MAX_SAFE_INTEGER : result.ats;
        var inStock = availableQty >= requestedQty;
        var productBrand = pli.product.brand;

        if (inStock) inStockCount++;
        var canPickup = inStock && (numItems <= bopisMaxQTYPerOrder);
        var existingFulfillment = pli.custom.fulfillmentType || "ship";
        var suggestedFulfillment = existingFulfillment;

        if (QUflag === true) {
            if (pli.UUID === updatedUUID) {

                if (!inStock || numItems > bopisMaxQTYPerOrder) {
                    suggestedFulfillment = canPickup ? "pickup" : "ship";
                } else {
                    // quantity decreased and pickup allowed again
                    suggestedFulfillment = (existingFulfillment === "pickup" && canPickup) ? "pickup" : "ship";
                }
            }
        } else {
            // non-quantity flows store select/reload
            suggestedFulfillment = numItems > bopisMaxQTYPerOrder ? "ship" : (inStock && existingFulfillment === "pickup" ? "pickup": "ship"); 
        }

        lineItems[pli.UUID] = {
            productId: productId,
            requestedQty: requestedQty,
            availableQty: result.perpetual ? "perpetual" : availableQty,
            inStock: inStock,
           // suggestedFulfillment: inStock ? "pickup" : "ship"
           suggestedFulfillment: suggestedFulfillment,
           productBrand: productBrand,
           canPickup: canPickup
        };
    });

    return {
        ok: true,
        storeId: storeId,
        storeInfo: storeInfo,
        brand: selectedBrand,
        totalSkus: candidates.length + gatedOut.length,
        inStockCount: inStockCount,
        gatedOutPliUUIDs: gatedOut,
        lineItems: lineItems
    };
}

/**
 * Persist the selected BOPIS store & brand on basket.
 */
function setBopisSelection(basket, storeId, brand) {
    if (!basket) return;
    Transaction.wrap(function () {
        if (!basket.custom) basket.custom = {};
        basket.defaultShipment.custom.fromStoreId = String(storeId || '');
    });
}

/**
 * Apply availability to PLIs (pickup/ship + storeId).
 * summary = { storeId, gatedOutPliUUIDs:[], lineItems:{uuid:{inStock:true|false}} }
 */
function applyBopisAvailabilityToPLIs(basket, summary, opts) {
    if (!basket || !summary) return;

    opts = opts || {};
    var mode = opts.mode || 'storeSelect';
    var targetUUID = opts.targetUUID || null;

    var storeId = String(summary.storeId || '');
    var gated   = summary.gatedOutPliUUIDs || [];

    function isGated(uuid) {
        return gated.indexOf(uuid) >= 0;
    }

    Transaction.wrap(function () {
        basket.getAllProductLineItems().toArray().forEach(function (pli) {
            var uuid = String(pli.UUID);
            var row  = summary.lineItems && summary.lineItems[uuid];

            // ADD / QUANTITY → only touch target
            if (mode === 'add' && uuid !== targetUUID) { return; } 
            if (mode === 'quantity' && uuid !== targetUUID) { return; }
            // GATED OR MISSING → ALWAYS SHIP
            if (isGated(uuid) || !row) {
                if (mode === 'add' && uuid !== targetUUID) {
                    return;
                }
                pli.custom.fulfillmentType = 'ship';
                pli.custom.storeId = null;
                return;
            }

            if (mode === 'remove') {
                if (uuid !== targetUUID) return; // Skip other PLIs
                if (!row.inStock || !row.canPickup) {
                    pli.custom.fulfillmentType = 'ship';
                    pli.custom.storeId = null;
                }
            }

            if (row.inStock === true) {
                if (mode === 'storeSelect') {
                    pli.custom.fulfillmentType = 'pickup';
                    pli.custom.storeId = storeId;
                } else if (mode === 'add' || (mode === 'quantity' && pli.custom.fulfillmentType === 'pickup')) {
                    pli.custom.fulfillmentType = 'pickup';
                    pli.custom.storeId = storeId;
                } else {
                    pli.custom.fulfillmentType = 'ship';
                    pli.custom.storeId = null;
                }
            } else {
                    pli.custom.fulfillmentType = 'ship';
                    pli.custom.storeId = null;
            }
        });
    });
}

/**
 * Clear basket-level selection if there are no pickup PLIs remaining.
 */
function clearSelectionIfNoPickup(basket) {
    if (!basket) return;
    var anyPickup = basket.getAllProductLineItems().toArray().some(function (p) {
        return p.custom && p.custom.fulfillmentType === 'pickup';
    });
    if (anyPickup) return;

    Transaction.wrap(function () {
        if (!basket.custom) basket.custom = {};
        basket.defaultShipment.custom.fromStoreId = null;
    });
}

/**
 * Resets ALL pickup selections across ALL shipments if BOPIS feature is disabled.
 *
 * @param {dw.order.Basket} basket - current basket
 * @param {boolean} bopisEnabled - feature flag from custom preference
 */
function resetPickupForAllShipments(basket, bopisEnabled) {
    
    var cartHelpers = require('*/cartridge/scripts/cart/cartHelpers');
    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');

    if (!basket || bopisEnabled) return;

    Transaction.wrap(function () {

        // Loop all shipments
        var shipments = basket.getShipments().toArray();

        shipments.forEach(function (shipment) {
            if (shipment.custom) {
                if ('fromStoreId' in shipment.custom) shipment.custom.fromStoreId = null;
            }
        });
        var plis = basket.getAllProductLineItems().toArray();
        plis.forEach(function (pli) {

            if (pli.custom && pli.custom.fulfillmentType === 'pickup') {
                pli.custom.fulfillmentType = 'ship';
                if ('storeId' in pli.custom) pli.custom.storeId = null;
            }
        });
    });
    cartHelpers.syncShipmentsForBopis(basket);
}


function getBopisFlags(basket) {
    if (!basket) return { purePickup:false, mixed:false, pureShip:true };
    var ship=0, pick=0;
    basket.getAllProductLineItems().toArray().forEach(function (pli) {
        var ft = (pli.custom && String(pli.custom.fulfillmentType)) || "ship";
        if (ft === "pickup") pick++; else ship++;
    });
    return {
        purePickup: pick > 0 && ship === 0,
        mixed:      pick > 0 && ship > 0,
        pureShip:   pick === 0
    };
}

function getPickupStoreInfo(currentBasket) {
    if (!currentBasket) {
        return {
            storeId: null,
            brand: null
        };
    }

    var flags = getBopisFlags(currentBasket);
    var storeId = null;

    // PURE PICKUP - use default shipment's fromStoreId
    if (flags.purePickup === true) {
        var defaultShip = currentBasket.defaultShipment;
        if (defaultShip && defaultShip.custom && defaultShip.custom.fromStoreId) {
            storeId = defaultShip.custom.fromStoreId;
        }
    }

    // MIXED - use pickup shipment: getShipment("pickup")
    if (flags.mixed === true) {
        var pickupShipment = currentBasket.getShipment("pickup");
        if (pickupShipment && pickupShipment.custom && pickupShipment.custom.fromStoreId) {
            storeId = pickupShipment.custom.fromStoreId;
        }
    }
    if (!storeId) {
        var shipments = currentBasket.getShipments();
        for each(var ship in shipments) {
            if (ship.custom && ship.custom.fromStoreId) {
                storeId = ship.custom.fromStoreId;
                break;
            }
        }
    }

    // If no storeId - return null
    if (!storeId) {
        return {
            storeId: null,
            brand: null
        };
    }

    var store = StoreMgr.getStore(storeId);
    var brand = store && store.custom && store.custom.brand ? store.custom.brand : null;

    return {
        storeId: storeId,
        brand: brand,
        store: store
    };
}



/**
 * If basket is pure pickup, stamp default shipment shippingAddress with store address.
 * Otherwise, leave customer-entered shipping address untouched.
*/
function ensureShippingStoreAddress(basket) {
    var storeAddr   = require("*/cartridge/scripts/helpers/storeHelpers.js");
    if (!basket) return;

    var state = getBopisFlags(basket);
    var shipment = basket.getDefaultShipment && basket.getDefaultShipment();
    if (!shipment) return;

    if (state.purePickup) {
        var storeId = basket.defaultShipment.custom.fromStoreId;
        var addrVal = storeAddr.buildFromStore(storeId);
        if (!addrVal) return;

        Transaction.wrap(function () {
            var addr = shipment.shippingAddress || shipment.createShippingAddress();
            addr.setFirstName(addrVal.firstName);
            addr.setLastName(addrVal.lastName);
            addr.setAddress1(addrVal.address1);
            addr.setAddress2(addrVal.address2);
            addr.setCity(addrVal.city);
            addr.setPostalCode(addrVal.postalCode);
            addr.setStateCode(addrVal.stateCode);
            addr.setCountryCode(addrVal.countryCode);
            addr.setPhone(addrVal.phone);
        });
    }
    // mixed/pure-ship: do nothing (keep user shipping address)
}

module.exports = {
    checkBasketInventory: checkBasketInventory,
    setBopisSelection: setBopisSelection,
    applyBopisAvailabilityToPLIs: applyBopisAvailabilityToPLIs,
    clearSelectionIfNoPickup: clearSelectionIfNoPickup,
    getBopisFlags: getBopisFlags,
    ensureShippingStoreAddress: ensureShippingStoreAddress,
    availabilityForProduct: availabilityForProduct,
    getPickupStoreInfo: getPickupStoreInfo,
    resetPickupForAllShipments: resetPickupForAllShipments
};
