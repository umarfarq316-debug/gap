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

server.replace("Show", cache.applyPromotionSensitiveCache, function (req, res, next) {
    var URLUtils = require("dw/web/URLUtils");
    var ProductFactory = require("*/cartridge/scripts/factories/product");

    // The req parameter has a property called querystring. In this use case the querystring could
    // have the following:
    // pid - the Product ID
    // ratings - boolean to determine if the reviews should be shown in the tile.
    // swatches - boolean to determine if the swatches should be shown in the tile.
    //
    // pview - string to determine if the product factory returns a model for
    //         a tile or a pdp/quickview display
    var productTileParams = { pview: "tile" };
    Object.keys(req.querystring).forEach(function (key) {
        productTileParams[key] = req.querystring[key];
    });

    var product;
    var productUrl;
    var quickViewUrl;
    var cgid = req.querystring.cgid;

    // TODO: remove this logic once the Product factory is
    // able to handle the different product types
    try {
        product = ProductFactory.get(productTileParams);
        productUrl = URLUtils.url("Product-Show", "pid", product.id, "cid", cgid).relative().toString();
        quickViewUrl = URLUtils.url("Product-ShowQuickView", "pid", product.id)
            .relative().toString();
    } catch (e) {
        product = false;
        productUrl = URLUtils.url("Home-Show");// TODO: change to coming soon page
        quickViewUrl = URLUtils.url("Home-Show");
    }

    var context = {
        product: product,
        urls: {
            product: productUrl,
            quickView: quickViewUrl
        },
        display: {}
    };

    Object.keys(req.querystring).forEach(function (key) {
        if (req.querystring[key] === "true") {
            context.display[key] = true;
        } else if (req.querystring[key] === "false") {
            context.display[key] = false;
        }
    });

    res.render("product/gridTile.isml", context);

    next();
});

module.exports = server.exports();
