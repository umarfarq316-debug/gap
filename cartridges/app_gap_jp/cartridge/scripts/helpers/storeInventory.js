
"use strict";

var StoreMgr = require("dw/catalog/StoreMgr");
var StoreModel = require("*/cartridge/models/store");

function matchesStoreType(storeType, targetStoreTypes) {
    if (!targetStoreTypes) {
        return false;
    }

    if (!(targetStoreTypes instanceof Array)) {
        targetStoreTypes = [targetStoreTypes];
    }

    for (var i = 0; i < targetStoreTypes.length; i++) {
        if (String(storeType) === String(targetStoreTypes[i])) {
            return true;
        }
    }

    return false;
}

function getStoreLists(responseBody, targetStoreTypes) {
    var storeInventory = responseBody.skus[0].store_inventory;
    var storeDetails = [];
    var storesWithOrder = [];
    var preferences = require("*/cartridge/scripts/helpers/preference");

    // Collect all store models into an array
    if (!empty(storeInventory)) {
        storeInventory.forEach(function (store) {
            var storeId = store.store_id.toString();
            if (storeId.length === 3) {
                storeId = "0" + storeId;
            }
            var storeObj = StoreMgr.getStore(storeId);
            var storeType = storeObj && storeObj.custom.storeType ? storeObj.custom.storeType : "";
            var outletStoreType = preferences.getBrandValueFromJson("storeType");
            if (storeObj && (targetStoreTypes ? matchesStoreType(storeType, targetStoreTypes) : storeType !== outletStoreType.store_Type)) {
                var storeModel = new StoreModel(storeObj, null);
                storeModel.status = store.status;
                storeModel.storeDisplayOrder = storeObj.custom.storeDisplayOrder;
                storesWithOrder.push(storeModel);          
            }        
        });

        var statusOrder = preferences.getValue("status_order");
        // Sort the array first by status and then by the storeDisplayOrder attribute
        storesWithOrder.sort(function (a, b) {
            if (statusOrder[a.status] === statusOrder[b.status]) {
                return a.storeDisplayOrder - b.storeDisplayOrder;
            }
            return statusOrder[a.status] - statusOrder[b.status];
        });

        // Push the sorted stores into the storeDetails array
        storesWithOrder.forEach(function (storeModel) {
            storeDetails.push(storeModel);
        });
    }
    return storeDetails;
}

module.exports = exports = {
    getStoreLists: getStoreLists
};
