"use strict";


var server = require("server");
var cache = require("*/cartridge/scripts/middleware/cache");

server.extend(module.superModule);
/**
 * Tile-Show : Used to return data for rendering a product tile
 * @name Base/Tile-Show
 * @function
 * @memberof Tile
 * @param {middleware} - cache.applyPromotionSensitiveCache
 * **/

server.append("Show", cache.applyPromotionSensitiveCache, function (req, res, next) {
    var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
    var Resource = require("dw/web/Resource");
    var viewData = res.getViewData();
    var product = viewData.product;
    // to verify the brand name and session has same brand 
    var isBrProduct = false;

    if (product.brand == Resource.msg("global.brand.bananarepublic", "common", null) && product.brand == session.custom.brand) {
        isBrProduct = true;
    }
    viewData.showOldPrice = preferenceHelper.getValueFromBrandSpecificJson("showOldPrice");
    viewData.isBrProduct = isBrProduct;
    res.setViewData(viewData);
    
    next();
});

module.exports = server.exports();
