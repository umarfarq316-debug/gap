"use strict";

var money = require("dw/value/Money");
var priceHelper = require("*/cartridge/scripts/helpers/pricing");
var DefaultPrice = require("*/cartridge/models/price/default");
var RangePrice = require("*/cartridge/models/price/range");
var TieredPrice = require("*/cartridge/models/price/tiered");
var collections = require("*/cartridge/scripts/util/collections");
var BrandHelper = require("*/cartridge/scripts/helpers/brand");
var activeBrand = BrandHelper.getActiveBrandId().toLowerCase();

/**
 * Get list price for a product
 *
 * @param {dw.catalog.ProductPriceModel} priceModel - Product price model
 * @return {dw.value.Money} - List price
 */
function getListPrice(priceModel) {
    var price = money.NOT_AVAILABLE;
    var priceBook;
    var priceBookPrice;

    if (priceModel.price.valueOrNull === null && priceModel.minPrice) {
        return priceModel.minPrice;
    }

    priceBook = priceHelper.getRootPriceBook(priceModel.priceInfo.priceBook);
    priceBookPrice = priceModel.getPriceBookPrice(priceBook.ID);

    if (priceBookPrice.available) {
        return priceBookPrice;
    }

    price = priceModel.price.available ? priceModel.price : priceModel.minPrice;

    return price;
}

/**
 * Retrieves Price instance
 *
 * @param {dw.catalog.Product|dw.catalog.productSearchHit} inputProduct - API object for a product
 * @param {string} currency - Current session currencyCode
 * @param {boolean} useSimplePrice - Flag as to whether a simple price should be used, used for
 *     product tiles and cart line items.
 * @param {dw.util.Collection<dw.campaign.Promotion>} promotions - Promotions that apply to this
 *                                                                 product
 * @param {dw.catalog.ProductOptionModel} currentOptionModel - The product's option model
 * @return {TieredPrice|RangePrice|DefaultPrice} - The product's price
 */
function getPrice(inputProduct, currency, useSimplePrice, promotions, currentOptionModel) {
    var rangePrice;
    var salesPrice;
    var listPrice;
    var product = inputProduct;
    var promotionPrice = money.NOT_AVAILABLE;
    var priceModel = currentOptionModel
        ? product.getPriceModel(currentOptionModel)
        : product.getPriceModel();
    var priceTable = priceModel.getPriceTable();

    // TIERED
    if (priceTable.quantities.length > 1) {
        return new TieredPrice(priceTable, useSimplePrice);
    }

    // RANGE
    if ((product.master || product.variationGroup) && priceModel.priceRange) {
        var variationModel = product.master ? product.getVariationModel() : product.masterProduct.getVariationModel();
        var variants = variationModel.getVariants();

        if (!empty(variants)) {
            var ProductFactory = require("*/cartridge/scripts/factories/product");
            var minPrice = money.NOT_AVAILABLE;
            var maxPrice = money.NOT_AVAILABLE;
            var minPriceVariant;
            var maxPriceVariant;

            // Get the range price from the minimum variant sale price and maximum variant sale price
            collections.forEach(variants, function (variantPrd) {
                var variant = ProductFactory.get({ pid: variantPrd.ID });

                if (variant && variant.available && (minPrice.valueOrNull === null || (variant.price.sales.value < minPrice.value))) {
                    minPrice = variant.price.sales;
                    minPriceVariant = variant;
                }

                if (variant && variant.available && (maxPrice.valueOrNull === null || (variant.price.sales.value > maxPrice.value))) {
                    maxPrice = variant.price.sales;
                    maxPriceVariant = variant;
                }
            });

            if (minPriceVariant && maxPriceVariant && minPrice.valueOrNull !== null && maxPrice.valueOrNull !== null) {
                return {
                    type: "range",
                    min: minPriceVariant.price,
                    max: maxPriceVariant.price
                };
            }
        }

        // Fallback range price
        rangePrice = new RangePrice(priceModel.minPrice, priceModel.maxPrice);

        if (rangePrice && rangePrice.min.sales.value !== rangePrice.max.sales.value) {
            return rangePrice;
        }
    }

    // DEFAULT
    if (product.master || product.variationGroup) {
        var variantProduct;

        // Get the first available variant in the variation group
        if (product.variationGroup && product.variants && product.variants.length > 0) {
            variantProduct = collections.find(product.variants, function (variant) {
                return variant.availabilityModel.isOrderable(1);
            });
        }

        // Get the first available variant in the variation model
        if (empty(variantProduct) && product.variationModel.variants.length > 0) {
            variantProduct = collections.find(product.variationModel.variants, function (variant) {
                return variant.availabilityModel.isOrderable(1);
            });
        }

        // If there is no available variant get the first variant in the variation model
        product = variantProduct || product.variationModel.variants[0] || product;
        priceModel = product.priceModel;
    }

    var promotionPriceAvailable = false;
    promotionPrice = priceHelper.getPromotionPrice(product, promotions, currentOptionModel);
    listPrice = getListPrice(priceModel);
    salesPrice = priceModel.price;
    var pricingHelper = require("*/cartridge/scripts/helpers/pricing");
    var fromMarkdownPricebook =  pricingHelper.fromMarkdownPricebook(priceModel, activeBrand);
    var fromPromotionPricebook = pricingHelper.fromPromotionPricebook(priceModel, activeBrand);

    if (promotionPrice.available || fromPromotionPricebook) {
        salesPrice = promotionPrice && promotionPrice.available && salesPrice.compareTo(promotionPrice) ? promotionPrice : salesPrice;
        promotionPriceAvailable = true;
    }

    if (!fromMarkdownPricebook && !fromPromotionPricebook) {
        salesPrice = listPrice;
    }

    if (salesPrice && listPrice && salesPrice.value === listPrice.value) {
        listPrice = null;
    }

    if (salesPrice.valueOrNull === null && (listPrice && listPrice.valueOrNull !== null)) {
        salesPrice = listPrice;
        listPrice = {};
    }
    return new DefaultPrice(salesPrice, listPrice, promotionPriceAvailable);
}

module.exports = {
    getPrice: getPrice
};
