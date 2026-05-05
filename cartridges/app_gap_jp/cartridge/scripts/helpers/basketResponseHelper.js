var ProductMgr = require("dw/catalog/ProductMgr");
var Status = require('dw/system/Status');
var Logger = require('dw/system/Logger');
var Enums = require("*/cartridge/scripts/helpers/enum");

function enrichLineItemData(pli) {
    var productHelper = require("*/cartridge/scripts/helpers/productHelpers");
    var priceBookUtil = require("*/cartridge/scripts/util/priceBookUtil");

    var product = ProductMgr.getProduct(pli.productId);
    var priceModel = product.getPriceModel();
    var colorValue = productHelper.getProductVariationValue(product, "color");
    var sizeValue = productHelper.getProductVariationValue(product, "size");
    var size2Value = productHelper.getProductVariationValue(product, "size2");
    var itemDesc = [sizeValue, size2Value].filter(Boolean).join(' ');
    var brand = (product.brand || '').toLowerCase();

    var applicablePriceBooks = priceBookUtil.getApplicablePriceBooks(brand);
    var salePricebook = applicablePriceBooks.salePricebook || {};
    var listPricebook = applicablePriceBooks.listPricebook || {};
    var unitSalePrice = priceModel.getPriceBookPrice(salePricebook.ID);
    var unitStandardPrice = priceModel.getPriceBookPrice(listPricebook.ID);
    
    // Adding custom attributes information to product line item
    pli.c_colorName = colorValue;
    pli.c_sizeName = itemDesc;
    pli.c_brand = brand;
    pli.c_unitSalePrice = unitSalePrice.value;
    pli.c_unitStandardPrice = unitStandardPrice.value;
}

function enrichBasketData(basketResponse){
    const responseBrand = (basketResponse.c_brandCode || "").trim();
    basketResponse.c_brandCode = responseBrand || Enums.Brand.BRAND_CODE_DEFAULT;
}

module.exports = {
    enrichLineItemData: enrichLineItemData,
    enrichBasketData: enrichBasketData
};