"use strict";


var server = require("server");
var cache = require("*/cartridge/scripts/middleware/cache");

server.extend(module.superModule);

server.replace("Show", cache.applyPromotionSensitiveCache, function (req, res, next) {
    var URLUtils = require("dw/web/URLUtils");
    var ProductFactory = require("*/cartridge/scripts/factories/product");
    var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
    var Resource = require("dw/web/Resource");
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var isGAPBrand=require("*/cartridge/scripts/helpers/brand").isGAPBrand();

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
    var comingSoonDetail = req.querystring && req.querystring.comingSoonDetailMsg ? req.querystring.comingSoonDetailMsg : "";
    var isComingSoon = req.querystring && req.querystring.isComingSoon ? req.querystring.isComingSoon : "";
    var isBrProduct = false;
    var showOldPrice;
    var prodUrl;
    var swatchShowPage = req.httpParameterMap;

    // TODO: remove this logic once the Product factory is
    // able to handle the different product types
    try {
        product = ProductFactory.get(productTileParams);
        quickViewUrl = URLUtils.url("Product-ShowQuickView", "pid", product.id)
            .relative().toString();
        if (product.variationAttributes && product.variationAttributes[0] && product.variationAttributes[0].values.length > 0) {
            prodUrl = product.variationAttributes[0].values[0].url;   
        }          
        productUrl = cgid ? prodUrl + "&cid=" + cgid : prodUrl;      
        if (cgid) {
            quickViewUrl = quickViewUrl + "&cgid=" + cgid;
        }
        if (product.brand == Resource.msg("global.brand.bananarepublic", "common", null) && product.brand == session.custom.brand) {
            isBrProduct = true;
        }
        showOldPrice = preferenceHelper.getValueFromBrandSpecificJson("showOldPrice");
        var enableSwatch = preferences.getBrandValueFromJson("enableSwatch");
    } catch (e) {
        product = false;
        productUrl = URLUtils.url("Home-Show");// TODO: change to coming soon page
        quickViewUrl = URLUtils.url("Home-Show");
    }

    var context = {
        product: product,
        comingSoonDetailMsg: comingSoonDetail,
        isComingSoon: isComingSoon,
        urls: {
            product: productUrl,
            quickView: quickViewUrl
        },
        display: {},
        isBrProduct: isBrProduct,
        showOldPrice: showOldPrice,
        EnableWasPriceMarkdown: preferenceHelper.getValueFromBrandSpecificJson("EnableWasPriceMarkdown"),
        enableSwatch : enableSwatch,
        enableDynamicMarketingFlag: preferences.getBrandValueFromJson("enableDynamicMarketingFlag").enableDynamicMarketingFlag,
        cgid: cgid,
        prodUrl : prodUrl,
        showOnPLPPage : (swatchShowPage && swatchShowPage.showOnPLPPage) ? swatchShowPage.showOnPLPPage.value : "",
        showOnSearchPage : (swatchShowPage && swatchShowPage.showOnSearchResultPage) ? swatchShowPage.showOnSearchResultPage.value : "",
        showOnRecommendation : (swatchShowPage && swatchShowPage.swatchShowOnRecommendation) ? swatchShowPage.swatchShowOnRecommendation.value : "",
        showShade: (swatchShowPage && swatchShowPage.showShade) ? swatchShowPage.showShade.value : false,
        isGAPBrand:isGAPBrand,
        showOnSearchPopup : (swatchShowPage && swatchShowPage.showOnSearchPopup) ? swatchShowPage.showOnSearchPopup.value : "",
    };

    Object.keys(req.querystring).forEach(function (key) {
        if (req.querystring[key] === "true") {
            context.display[key] = true;
        } else if (req.querystring[key] === "false") {
            context.display[key] = false;
        }
    });

    if (empty(context.display.marketingFlags)) {
        context.display.marketingFlags = true;
    }
    res.render("product/gridTile.isml", context);
    if (req.querystring.colorTile ? true : false) {
        res.json({context:context});
    }

    next();
});

/**
 * Tile-ISMInclude : This endpoint is called when the category clicked and renders ISM tiles
 * @name Tile-ISMInclude
 * @function
 * @memberof Tile
 * @param {querystringparameter} - SubCategoryID - SubCategory ID
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.get('ISMInclude', function (req, res, next) {
    var CatalogMgr = require("dw/catalog/CatalogMgr");
    var categoryData = CatalogMgr.getCategory(req.querystring.subCategoryID);
    var subCategoryCustom = categoryData ? categoryData.custom : null;
    
    res.render('product/firstISMTile', {
        subCategoryCustom: subCategoryCustom,
        position : req.querystring.first ? req.querystring.first : ""
    });
    next();
});

module.exports = server.exports();
