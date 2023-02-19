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

module.exports = base;
