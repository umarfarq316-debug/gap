"use strict";


var pricingHelper = require("*/cartridge/scripts/helpers/pricing");
var DefaultPrice = require("*/cartridge/models/price/default");
var RangePrice = require("*/cartridge/models/price/range");
var BrandHelper = require("*/cartridge/scripts/helpers/brand");
var Resource = require("dw/web/Resource");

module.exports = function (object, searchHit, activePromotions, getSearchHit) {
    Object.defineProperty(object, "price", {
        enumerable: true,
        value: (function () {
            var searchHitPrice = searchHit.hitType !== "master"? searchHit.firstRepresentedProduct ? searchHit.firstRepresentedProduct.priceModel : searchHit.product.priceModel : searchHit.product.priceModel;
            var activeBrand = BrandHelper.getActiveBrandId().toLowerCase();
            var salePrice = { minPrice: searchHitPrice.minPrice, maxPrice: searchHitPrice.maxPrice };
            // check if the price definition is coming from the salespricebook
            if (!empty(searchHitPrice.priceInfo) && searchHitPrice.priceInfo.priceBook.ID == Resource.msgf("sales.price.book", "common", null, activeBrand)) {
                var fromPromotionPricebook = pricingHelper.fromPromotionPricebook(searchHitPrice, activeBrand);
                var fromMarkdownPricebook = pricingHelper.fromMarkdownPricebook(searchHitPrice, activeBrand);
            }
            var promotions = pricingHelper.getPromotions(searchHit, activePromotions);
            var promotionPriceAvailable = false;
            // work as promotion when price is coming from promo price book
            if (promotions.getLength() > 0 || fromPromotionPricebook) {
                var promotionalPrice = pricingHelper.getPromotionPrice(searchHit.firstRepresentedProduct, promotions);
                promotionalPrice = !promotionalPrice.available && fromPromotionPricebook ?  salePrice.minPrice : promotionalPrice ;
                if (promotionalPrice && promotionalPrice.available) {
                    salePrice = { minPrice: promotionalPrice, maxPrice: promotionalPrice };
                    promotionPriceAvailable = true;
                }
            }
            var listPrice = pricingHelper.getListPrices(searchHit, searchHitPrice, getSearchHit);
            if (!promotionPriceAvailable && !fromPromotionPricebook && !fromMarkdownPricebook) {
                salePrice= { minPrice:  listPrice.minPrice, maxPrice: listPrice.minPrice};
            }
            if (salePrice.minPrice.value !== salePrice.maxPrice.value) {
                // range price
                return new RangePrice(salePrice.minPrice, salePrice.maxPrice);
            }

            if (listPrice.minPrice && listPrice.minPrice.valueOrNull !== null) {
                if (listPrice.minPrice.value !== salePrice.minPrice.value) {
                    return new DefaultPrice(salePrice.minPrice, listPrice.minPrice, promotionPriceAvailable);
                }
            }
            return new DefaultPrice(salePrice.minPrice);
        }())
    });
};
