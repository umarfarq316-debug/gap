var ProductMgr = require("dw/catalog/ProductMgr");
var Status = require('dw/system/Status');
var Logger = require('dw/system/Logger');

function enrichLineItemData(pli) {
    var product = ProductMgr.getProduct(pli.productId);
    var priceModel = product.getPriceModel();
    var productHelper = require("*/cartridge/scripts/helpers/productHelpers");
    var colorValue = productHelper.getProductVariationValue(product, "color");
    var sizeValue = productHelper.getProductVariationValue(product, "size");
    var size2Value = productHelper.getProductVariationValue(product, "size2");
    var itemDesc = [sizeValue, size2Value].filter(Boolean).join(' ');

    var brand = (product.brand || '').toLowerCase();
    var priceBookUtil = require("*/cartridge/scripts/util/priceBookUtil");
    var applicablePriceBooks = priceBookUtil.getApplicablePriceBooks(brand);
    var salePricebook = applicablePriceBooks.salePricebook || {};
    var listPricebook = applicablePriceBooks.listPricebook || {};
    var unitSalePrice = priceModel.getPriceBookPrice(salePricebook.ID);
    var unitStandardPrice = priceModel.getPriceBookPrice(listPricebook.ID);
    pli.c_colorName = colorValue;
    pli.c_sizeName = itemDesc;
    pli.c_brand = brand;
    pli.c_unitSalePrice = unitSalePrice.value;
    pli.c_unitStandardPrice = unitStandardPrice.value;
}


function enrichBasketData(basket, basketResponse){
    if (!basket || !basketResponse) {
        return;
    }

    // Shipping Discount
    if (basket.shippingTotalPrice && basket.adjustedShippingTotalPrice) {
        var totalExcludingShippingDiscount = basket.shippingTotalPrice;
        var totalIncludingShippingDiscount = basket.adjustedShippingTotalPrice;
        var shippingDiscount = totalExcludingShippingDiscount.subtract(totalIncludingShippingDiscount);

        basketResponse.c_shippingLevelDiscount = shippingDiscount.value;
    }

    // Order Discount
    if (basket.getAdjustedMerchandizeTotalPrice) {
        var totalExcludingOrderDiscount = basket.getAdjustedMerchandizeTotalPrice(false);
        var totalIncludingOrderDiscount = basket.getAdjustedMerchandizeTotalPrice(true);

        if (totalExcludingOrderDiscount && totalIncludingOrderDiscount) {
            var orderDiscount = totalExcludingOrderDiscount.subtract(totalIncludingOrderDiscount);
            basketResponse.c_orderOrderDiscount = orderDiscount.value;
        }
    }

    // Merchandise Net Price
    if (basket.adjustedMerchandizeTotalNetPrice) {
        basketResponse.c_adjustedMerchandizeTotalNetPrice = basket.adjustedMerchandizeTotalNetPrice.value;
    }
}

module.exports = {
    enrichLineItemData: enrichLineItemData,
    enrichBasketData: enrichBasketData
};