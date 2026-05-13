"use strict";

var server = require("server");
var consentTracking = require("*/cartridge/scripts/middleware/consentTracking");
var brandHelper = require("*/cartridge/scripts/helpers/brand");
var Resource = require("dw/web/Resource");
var SystemObjectMgr = require("dw/object/SystemObjectMgr");
var ProductMgr = require("dw/catalog/ProductMgr");
var preferences = require("*/cartridge/scripts/helpers/preference");

server.get("Show", consentTracking.consent, function (req, res, next) {
    var ProductFactory = require("*/cartridge/scripts/store/storeProduct");
    var variationUtils = require("*/cartridge/scripts/product/variationUtils");
    var productHelper = require("*/cartridge/scripts/helpers/productHelpers");
    var storeForm = server.forms.getForm("storeSearch");
    var showProductPageHelperResult = productHelper.showProductPage(req.querystring, req.pageMetaData);
    var brandCondition = brandHelper.isGAPBrand() ? "custom.brand='Gap'" : "custom.brand='br'";
    var storeList = SystemObjectMgr.querySystemObjects("Store", brandCondition, null, null);
    var uniqueRegions = [];
    var regionNamesSet = new Set();
    var storeInventoryCarouselObj = productHelper.getCarouselObject(req);
    var isComingFromPDP = false;
    var cgid = req.querystring.cid;
    if (cgid !== undefined) {
        isComingFromPDP = true;
    }
    var regionOrderObj = preferences.getBrandValueFromJson("regionOrderObj");
    let regionMap = {};

    regionOrderObj.region.forEach(region => {
        regionMap[region.name] = region.code;
    });

    while (storeList.hasNext()) {
        let store = storeList.next();
        if (store.custom.region && !regionNamesSet.has(store.custom.region)) {
            let regionName = store.custom.region;
            // Check if the region exists in the regionMap
            if (regionMap[regionName] !== undefined) {
                let regObj = {
                    regionName: regionName,
                    check: store.custom.prefectureEnable !== false,
                    code: regionMap[regionName]
                };
                uniqueRegions.push(regObj);
                regionNamesSet.add(regionName);
            }
        }
    }

    uniqueRegions.sort((a, b) => a.code - b.code);

    var uniqueRegionsArray = Array.from(uniqueRegions);
    var param = req.querystring;
    var product = ProductFactory.get(param); 
    if (product && product.variationAttributes) {
        var variationAttributes = product.variationAttributes;
        var colorSwatches = {
            groups: variationUtils.getColorAttrGroupsByPrice(product),
            selectedColor: variationAttributes ? variationAttributes.find(function (attr) {
                if (attr.attributeId === "color") {
                    return attr.values ? attr.values.find(function (value) {
                        return value.selected;
                    }) : false;
                }
            }) : ""
        };
    }

    res.render("store/storeInventorySearch", {
        product: product,
        colorSwatches: colorSwatches,
        param: param,
        storeForm: storeForm,
        breadcrumbs: showProductPageHelperResult.breadcrumbs,
        uniqueRegionsArray: uniqueRegionsArray,
        carouselObjects: storeInventoryCarouselObj,
        isComingFromPDP: isComingFromPDP,
        cgid: cgid

    });
    next();
});

/**
 * StoreInventorySearch-Variation : This endpoint is called when all the product variants are selected
 * @name StoreInventorySearch-Variation
 * @function
 * @memberof Product
 * @param {querystringparameter} - pid - Product ID
 * @param {querystringparameter} - quantity - Quantity
 * @param {querystringparameter} - dwvar_<pid>_color - Color Attribute ID
 * @param {querystringparameter} - dwvar_<pid>_size - Size Attribute ID
 * @param {category} - non-sensitive
 * @param {returns} - json
 * @param {serverfunction} - get
 */
server.get("Variation", function (req, res, next) {
    var productHelper = require("*/cartridge/scripts/helpers/productHelpers");
    var ProductFactory = require("*/cartridge/scripts/store/storeProduct");
    var params = req.querystring;
    var product = ProductFactory.get(params);
    var carouselObjects = productHelper.getCarouselObject(req);

    if (product && product.variationAttributes) {
        product.selectedColor = product.variationAttributes.find(function (attr) {
            if (attr.attributeId === "color") {
                return attr.values.find(function (value) {
                    return value.selected;
                });
            }
        });
    }

    res.json({
        product: product,
        carouselObjects: carouselObjects,
        resources: productHelper.getResources()
    });

    next();
});

server.get("UpdatePrefecture", function (req, res, next) {
    var params = req.querystring.region;
    var query = "custom.region={0}";
    var storeList = SystemObjectMgr.querySystemObjects("Store", query, null, params);
    var prefectureOrderObj = preferences.getBrandValueFromJson("prefectureOrderObj");
    var prefectureRegions = [];
    let prefectureMap = {};

    prefectureOrderObj.prefecture.forEach(prefecture => {
        prefectureMap[prefecture.name] = prefecture.code;
    });
    
    while (storeList.hasNext()) {
        let store = storeList.next();
        if (!empty(store.custom.prefecture)) {
            let prefectureName = store.custom.prefecture;            
            // Check if the store's prefecture exists in the prefectureMap
            if (prefectureMap[prefectureName] !== undefined) {
                prefectureRegions.push({
                    prefecture: prefectureName,
                    code: prefectureMap[prefectureName]
                });
            }
        }
    }

    prefectureRegions.sort((a, b) => a.code - b.code);

    res.json({
        prefectureRegions: prefectureRegions,
    });

    next();
});

server.get("GetStores", function (req, res, next) {
    var storeAPI = require("*/cartridge/scripts/api/storeInventoryAPI");
    var storeInventory = require("*/cartridge/scripts/helpers/storeInventory");
    var Logger = require("dw/system/Logger").getLogger("StoreInventory");
    var bopisEnabled = preferences.isEnabled("enableBOPIS");
    var params = req.querystring;
    var productId = req.querystring.productId;
    var brand  =  brandHelper.isGAPBrand() ? "GAP" : "BR"; 
    var storeTypePreference = preferences.getBrandValueFromJson("storeType");

    var apiProduct = productId ? ProductMgr.getProduct(productId) : null;
    var gapIncSellingDivName = apiProduct && apiProduct.custom && apiProduct.custom.gapIncSellingDivName ? String(apiProduct.custom.gapIncSellingDivName) : null;
    var storeType = gapIncSellingDivName && storeTypePreference && storeTypePreference[gapIncSellingDivName]
        ? storeTypePreference[gapIncSellingDivName]
        : null;
    var outletStoreType = storeTypePreference && storeTypePreference && storeTypePreference.BRF ? storeTypePreference.BRF : null;    

    // Construct the query based on the presence of region and district
    var query = params.region && params.district
        ? "custom.region='" + params.region + "' AND custom.prefecture='" + params.district + "'"
        : "custom.region='" + params.region + "'";

    // Add the brand condition
    query += " AND " + (brandHelper.isGAPBrand() ? "custom.brand='Gap'" : "custom.brand='br'");

    if (storeType) {
        query += " AND custom.storeType='" + storeType + "'";
    }
    else if (outletStoreType) {
        query += " AND custom.storeType!='" + outletStoreType + "'";
    }

    var storeList = SystemObjectMgr.querySystemObjects("Store", query, null);
    var storesId = [];
    var bopisMetaByStore = {}; // storeId -> { isBopisEnabled, bopisInventoryListId }
    
    var responseBody;
    while (storeList.hasNext()) {
        var store = storeList.next();
        if (store.custom.prefecture) {
            storesId.push(parseInt(store.ID, 10));
            bopisMetaByStore[store.ID] = {
                isBopisEnabled: store.custom.isBopisEnabled ? store.custom.isBopisEnabled : false,
                bopisInventoryListId: store.custom.inventoryListId ? store.custom.inventoryListId : null,
                storeDisplayOrder: !empty(store.custom.storeDisplayOrder) ? Number(store.custom.storeDisplayOrder) : 9999
            };
        }
    }

    var data = {
        storesIds: storesId,
        productId: productId,
        brand: brand
    };
    try {
        if (storesId.length > 0 && productId) {
            var apiResponse = storeAPI.storeInventoryAPI(data);
            responseBody = apiResponse.response ? require("*/cartridge/scripts/helpers/json").parse(apiResponse.response) : null;
            if (apiResponse.responseCode === 200) {
                var storeInventoryList = (responseBody && responseBody.skus.length > 0) ? storeInventory.getStoreLists(responseBody, storeType) : "";

                // Enrich each store row with BOPIS flags from SFCC Store object
                if (storeInventoryList && storeInventoryList.length) {
                    storeInventoryList.forEach(function (row) {
                        // row.storeId should already be in your helper’s model; if different, map accordingly
                        var idStr = row.ID;
                        if (bopisEnabled) {
                            var meta = bopisMetaByStore[idStr];
                            row.isBopisEnabled = meta ? meta.isBopisEnabled : false;
                            row.bopisInventoryListId = meta ? meta.bopisInventoryListId : null;
                        } else {
                            row.isBopisEnabled = false;
                            row.bopisInventoryListId = null;
                        }
                    });
                }

                if (!empty (storeInventoryList) && (storeInventoryList.length > 0)) {
                    res.json({
                        bopisEnabled: bopisEnabled,
                        stores: storeInventoryList
                    });
                } else {
                    res.json({
                        noStoreMsg: Resource.msg("no.stores", "storeInventory", null)
                    });
                }                
            }
        } else {
            res.json({
                noStoreMsg: Resource.msg("no.stores", "storeInventory", null)
            });
        }
    } catch (e) {
        Logger.error("Error Occured during storeInventoryAPICall: error is : {0}", e.toString());
    }

    next();
});

module.exports = server.exports();
