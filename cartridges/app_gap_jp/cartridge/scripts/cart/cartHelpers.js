"use strict";
var base = module.superModule;
var Logger = require("dw/system/Logger");
var Resource = require("dw/web/Resource");

function checkStock(product) {
    var perpetual, canBeAdded = false;

    if (!product) {
        Logger.error(Resource.msg("product.not.found"));
        return false;
    }

    //only master product, variation product and product type product are visible on product tile
    var inventoryRecord  = product.availabilityModel.inventoryRecord;
    if (product.online && product.product && product.variant) {
        perpetual = inventoryRecord && inventoryRecord.perpetual;
        canBeAdded = (perpetual || (inventoryRecord ? inventoryRecord.ATS.value : 0) > 0);
    } else if (product.online && (product.master || product.variationGroup)) {
        var inStockVariants = product.variants.toArray().filter(function (variationProduct) {
            return checkStock(variationProduct);
        });
        canBeAdded = inStockVariants.length > 0;
    } else {
        Logger.error(Resource.msgf("product.offline.or.not.master.variant", "cart", null, product.ID));
    }

    return canBeAdded;
}
base.isProductInStock = function (productID) {
    var ProductMgr = require("dw/catalog/ProductMgr");

    if (!productID) {
        Logger.error(Resource.msg("stock.check.missing.productid", "cart", null));
        return false;
    }
    return checkStock(ProductMgr.getProduct(productID));
};

base.refineProductsBasedOnStock = function (products) {
    products = products.toArray();
    var refinedProducts = products.filter(function (product) { // filters out the product of the Array that either doesn't have the ATS greater than 0 or invetory is perpetual.
        return checkStock(product);
    });
    return refinedProducts;
};

base.setShippingMethod = function () {
    var BasketMgr = require("dw/order/BasketMgr");
    var ShippingMgr = require("dw/order/ShippingMgr");
    var Transaction = require("dw/system/Transaction");
    var brandHelper = require("*/cartridge/scripts/helpers/brand");
    var collections = require("*/cartridge/scripts/util/collections");
    var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");

    var currentBasket = BasketMgr.getCurrentBasket();
    if (currentBasket) {
        var isGapProductInBasket = false;
        var isBrProductInBasket = false;
        var productLineItems = currentBasket.productLineItems;
        var allShippingMethods = ShippingMgr.getAllShippingMethods();
        var gapShippingMethod = null;
        var brShippingMethod = null;
        var gapShippingThreshold = null;
        var brShippingThreshold = null;
        var updatedShippingMethod = null;

        collections.forEach(productLineItems, function (productLineItem) {
            if (productLineItem.product.brand === Resource.msg("global.brand.gap", "common", null)) {
                isGapProductInBasket = true;
            }
            if (productLineItem.product.brand === Resource.msg("global.brand.bananarepublic", "common", null)) {
                isBrProductInBasket = true;
            }
        });
        var isMixedCart = isGapProductInBasket && isBrProductInBasket ? true : false;
        var isOnlyGapProductInBasket = isGapProductInBasket && !isBrProductInBasket ? true : false;
        var isOnlyBrProductInBasket = !isGapProductInBasket && isBrProductInBasket ? true : false;
        collections.forEach(allShippingMethods, function (shippingMethod) {
            if (shippingMethod.ID === Resource.msg("global.shippingMethod.gap", "common", null)) {
                gapShippingMethod = shippingMethod;
                gapShippingThreshold = shippingMethod.custom.freeShippingAmount;
            } else if (shippingMethod.ID === Resource.msg("global.shippingMethod.bananarepublic", "common", null)) {
                brShippingMethod = shippingMethod;
                brShippingThreshold = shippingMethod.custom.freeShippingAmount;
            }
        });

        updatedShippingMethod = brandHelper.isGAPBrand() ? gapShippingMethod : brShippingMethod;

        if (isMixedCart) {
            updatedShippingMethod = gapShippingThreshold < brShippingThreshold ? gapShippingMethod : brShippingMethod
        } else {
            if (brandHelper.isGAPBrand() && isOnlyBrProductInBasket) {
                updatedShippingMethod = brShippingMethod;
            } else if (!brandHelper.isGAPBrand() && isOnlyGapProductInBasket) {
                updatedShippingMethod = gapShippingMethod;
            }
        }
        Transaction.wrap(function () {
            currentBasket.getDefaultShipment().setShippingMethod(updatedShippingMethod);
            basketCalculationHelpers.calculateTotals(currentBasket);
        });
    }
};

base.getRenderedCouponsList = function () {
    var HashMap = require("dw/util/HashMap");
    var Template = require("dw/util/Template");

    var preferences = require("*/cartridge/scripts/helpers/preference");
    var object = require("*/cartridge/scripts/util/object");

    var isCRMEnabled = preferences.getBrandValueFromJson("isCRMEnabled");
    var model = new HashMap();
    var currentCustomer = session.customer;
    var isCRMCustomer = currentCustomer.authenticated && currentCustomer.profile
        ? object.getAttributeValue(currentCustomer.profile, "isCRMCustomer") : false;

    model.rewards = [];
    model.isCRMCustomer = isCRMCustomer;

    if (isCRMEnabled && isCRMCustomer) {
        var CRMCouponsList = require("*/cartridge/scripts/helpers/CRMCouponsList");

        var CouponListModel = new CRMCouponsList();
        var sortedCoupons = CouponListModel.getSortedCouponList();

        model.CouponListModel = CouponListModel;
        model.rewards = sortedCoupons.filter(function (reward) {
            return reward.active && !reward.inStore;
        });
    }

    return new Template("cart/components/cartCoupons").render(model).text;
};


module.exports = base;
