"use strict";

var server = require("server");
var consentTracking = require("*/cartridge/scripts/middleware/consentTracking");
var URLUtils = require("dw/web/URLUtils");
var Resource = require("dw/web/Resource");
var csrfProtection = require("*/cartridge/scripts/middleware/csrf");
var ProductFactory = require("*/cartridge/scripts/factories/product");
var ProductMgr = require("dw/catalog/ProductMgr");

server.extend(module.superModule);

/**
 * Wishlist-AddToWislistIcon
 * @name Base/Wishlist-AddToWislistIcon
 * @function
 * @memberof Wishlist
 * @param {middleware} - consentTracking.consent
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.get("AddToWislistIcon", consentTracking.consent, function (req, res, next) {
    var isWishListEnabled = require("*/cartridge/scripts/helpers/preference").isWishlistEnabled();

    if (!isWishListEnabled || (req.currentCustomer && !req.currentCustomer.raw.authenticated)) {
        res.render("wishlist/components/addToWishListButton", {
            isCustomerLoggedIn:false,
            isWishListEnabled: isWishListEnabled
        });

        return next();
    }

    var productListHelper = require("*/cartridge/scripts/productList/productListHelpers");
    var ProductMgr = require("dw/catalog/ProductMgr");

    // get the list of wishlist items for the current customer
    var list = productListHelper.getCurrentOrNewList(req.currentCustomer.raw, { type: 10 });
    var pid = req.querystring.pid ? req.querystring.pid : req.form.pid;
    var config = {
        qty: 1,
        req: req,
        type: 10
    };

    var isItemExists = productListHelper.itemExists(list, pid, config) ? true : false;
    var isPDP = req.querystring.isPDP ? req.querystring.isPDP : req.form.isPDP;
    var isVariant = false;
    var product;

    if (isPDP === "true") {
        product = ProductMgr.getProduct(pid);
        isVariant = "variationModel" in product ? !!product.variationModel.selectedVariant : true;
    }

    var httpParams = req.httpParameterMap;
    var isQuickView = httpParams.isQuickView && httpParams.isQuickView.stringValue === "true";

    res.render("wishlist/components/addToWishListButton", {
        isItemExists : isItemExists,
        isCustomerLoggedIn:true,
        pid : pid,
        isVariant : isVariant,
        isPDP : isPDP === "false" ? false : true,
        isQuickView: isQuickView,
        isWishListEnabled: isWishListEnabled
    });

    next();
});

server.append("Show", function (req, res, next) {
    var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
    seoHelper.getSeoPageTitle(req.pageMetaData, "wishlist.show");

    var viewData = res.getViewData();
    viewData.breadcrumbs = [];

    if (req.currentCustomer.profile) {
        viewData.breadcrumbs.push({
            htmlValue: Resource.msg("dashboard.header.title", "account", null),
            url: URLUtils.url("Account-Show").toString()
        });
    }

    viewData.breadcrumbs.push({
        htmlValue: Resource.msg("dashboard.favourites.title", "account", null),
        url: URLUtils.home().toString()
    });

    var productViewDataArray = [];
    var productId;
    if (viewData && viewData.wishlist && viewData.wishlist.items.length > 0) {
        for (var i = 0; i < viewData.wishlist.items.length; i++) {
            var wishListItem = viewData.wishlist.items[i];
            var product = ProductMgr.getProduct(wishListItem.pid);
            if (!empty(product)) { 
                if (product.variant) {
                    var productVariationGroups = product.variationModel.variationGroups;
                    for (var j = 0; j < productVariationGroups.length; j++) {
                        var productVariationGroup = productVariationGroups[j];
                        for (var k = 0; k < productVariationGroup.variants.length; k++) {
                            var productVariant = productVariationGroup.variants[k];
                            if (productVariant.ID === product.ID) {
                                productId = productVariationGroup.ID;
                                break;
                            }
                        }
                    }
                } else {
                    productId = product.ID;
                }
                productViewDataArray.push({
                    product_brand: product.brand,
                    product_category: product.categories && product.categories.length > 0 ? product.categories[0].displayName : "",
                    product_cc_id: productId,
                    product_id: product.masterProduct.ID,
                    product_gross_retail: product.priceModel.price > 0 ? (product.priceModel.price.value).toString() : product.priceModel.minPrice.value.toString(),
                    product_name: product.name,
                    product_quantity: 1,
                });
            }
        }
    }
    viewData.wishListObj = JSON.stringify(productViewDataArray);

    res.setViewData(viewData);
    next();
});

/**
 * @param {middleware} - csrfProtection.validateAjaxRequest
 */
server.prepend("AddProduct", csrfProtection.validateAjaxRequest, function (req, res, next) {
    next();
});

server.append("AddProduct", function (req, res, next) {
    var customer = req.currentCustomer.raw; 
    session.custom.addToWhishList = false;
    var pid = req.form.pid  || "";
    var product = ProductFactory.get({pid: pid});
    if (product.productType !== "variationGroup") {
        var productData = ProductMgr.getProduct(product.id);
        if (!empty(productData)) {
            var productVariationGroups = productData.variationModel.variationGroups;
            for (var i = 0; i < productVariationGroups.length; i++) {
                var productVariationGroup = productVariationGroups[i];
                for (var j = 0; j < productVariationGroup.variants.length; j++) {
                    var productVariant = productVariationGroup.variants[j];
                    if (productVariant.ID === pid) {
                        var productId = productVariationGroup.ID;
                        product = ProductFactory.get({pid:productId});
                        break;
                    }
                }
            }
        }
    }

    product.masterId = product.raw.isVariant() || product.raw.isVariationGroup() ? product.raw.getMasterProduct().getID() : product.id;
    
    if (customer.profile == null) {
        session.custom.addToWhishList = true;
        session.custom.pid = pid;
        res.json({
            success: true,
            redirectUrl: URLUtils.url("Login-Show").toString()
        });
        return next();
    } else {
        res.json({
            success: true,
            message: Resource.msg("wishlist.addto.success", "wishlist", null),
            product: product
        });
    }
    next();
});

server.append("RemoveProduct", function (req, res, next) {
    var pid = req.httpParameterMap.pid.value  || "";
    var product = ProductFactory.get({pid: pid});
    if (product.productType !== "variationGroup") {
        var productData = ProductMgr.getProduct(product.id);
        if (!empty(productData)) {
            var productVariationGroups = productData.variationModel.variationGroups;
            for (var i = 0; i < productVariationGroups.length; i++) {
                var productVariationGroup = productVariationGroups[i];
                for (var j = 0; j < productVariationGroup.variants.length; j++) {
                    var productVariant = productVariationGroup.variants[j];
                    if (productVariant.ID === pid) {
                        var productId = productVariationGroup.ID;
                        product = ProductFactory.get({pid:productId});
                        break;
                    }
                }
            }
        }
    }

    product.masterId = product.raw.isVariant() || product.raw.isVariationGroup() ? product.raw.getMasterProduct().getID() : product.id;
    res.json({
        success: true,
        product: product
    });

    next();
});

module.exports = server.exports();
