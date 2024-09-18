"use strict";

var base = module.superModule;

var Resource = require("dw/web/Resource");
var Calendar = require("dw/util/Calendar");
var Logger = require("dw/system/Logger");
var brandHelper = require("*/cartridge/scripts/helpers/brand");

/**
 * Get the particular pricing book's online date.
 * @param {Object} priceInfo - pricebook
 */
function getDate(priceInfo) {
    return new Calendar(new Date(priceInfo.onlineFrom));
}


/**
 * Check the particular pricebook's availability and online status. 
 * @param {Object} hit - pricebook of from price modal
 */
function getPriceBookOnlineDate(hit) {
    var promoPriceOnlineDate = false;
    var markdownPriceOnlineDate = false;
    var salePriceOnlineDate;
    var brand = brandHelper.getActiveBrandId();
    try {
        var salePriceInfo =  hit.getPriceBookPriceInfo(Resource.msgf(`sales.price.book.${brand}`, "common", null));
        if (salePriceInfo) {
            salePriceOnlineDate = getDate(salePriceInfo);

            var markdownPriceInfo = hit.getPriceBookPriceInfo(Resource.msgf(`markdown.price.book.${brand}`, "common", null));
            if (markdownPriceInfo) {
                var markdownDate = getDate(markdownPriceInfo);
                markdownPriceOnlineDate = markdownDate.isSameDayByTimestamp(salePriceOnlineDate);
            }

            var promoPriceInfo = hit.getPriceBookPriceInfo(Resource.msgf(`promotion.price.book.${brand}`, "common", null));
            if (promoPriceInfo) {
                var promoDate = getDate(promoPriceInfo);
                promoPriceOnlineDate = promoDate.isSameDayByTimestamp(salePriceOnlineDate);
            }
        }
        return {
            markdownPriceOnlineDate: markdownPriceOnlineDate,
            promoPriceOnlineDate: promoPriceOnlineDate
        };
    } catch (error) {
        Logger.error(error.toString());
        return {
            markdownPriceOnlineDate: false,
            promoPriceOnlineDate: false
        };
    }
}

/**
 * Get list price for a given product
 * @param {dw.catalog.ProductSearchHit} hit - current product returned by Search API.
 * @param {dw.value.Money} hitPrice - Hit price value
 * @param {function} getSearchHit - function to find a product using Search API.
 *
 * @returns {Object} - price for a product
 */
base.getListPrices = function (hit, hitPrice, getSearchHit) {
    var PriceBookMgr = require("dw/catalog/PriceBookMgr");
    var priceModel = hit.firstRepresentedProduct.getPriceModel();

    if (!priceModel.priceInfo) {
        return {};
    }

    var rootPriceBook = base.getRootPriceBook(priceModel.priceInfo.priceBook);

    if (rootPriceBook.ID === priceModel.priceInfo.priceBook.ID) {
        return { minPrice: hitPrice.minPrice, maxPrice: hitPrice.maxPrice };
    }

    var searchHit;
    var currentApplicablePriceBooks = PriceBookMgr.getApplicablePriceBooks();

    try {
        PriceBookMgr.setApplicablePriceBooks(rootPriceBook);
        searchHit = getSearchHit(hit.product);
    } catch (e) {
        searchHit = hit;
    } finally {
        // Clears price book ID's stored to the session.
        // When switching locales, there is nothing that clears the price book ids stored in the
        // session, so subsequent searches will continue to use the ids from the originally set
        // price books which have the wrong currency.
        if (currentApplicablePriceBooks && currentApplicablePriceBooks.length) {
            PriceBookMgr.setApplicablePriceBooks(currentApplicablePriceBooks.toArray());
        } else {
            PriceBookMgr.setApplicablePriceBooks();
        }
    }

    if (searchHit) {
        if (searchHit.minPrice.available && searchHit.maxPrice.available) {
            return {
                minPrice: searchHit.minPrice,
                maxPrice: searchHit.maxPrice
            };
        }

        return {
            minPrice: hit.minPrice,
            maxPrice: hit.maxPrice
        };
    }

    return {};
};


// Check if the price definition matches of the markdown Pricebook
base.fromMarkdownPricebook = function (hit) {
    var markdownPrice = hit.getPriceBookPrice(Resource.msgf("markdown.price.book.gap", "common", null)).value == 0 ?
        hit.getPriceBookPrice(Resource.msgf("markdown.price.book.br", "common", null)) : hit.getPriceBookPrice(Resource.msgf("markdown.price.book.gap", "common", null));
    var promoPricebookPrice = hit.getPriceBookPrice(Resource.msgf("promotion.price.book.gap", "common", null)).value == 0 ?
        hit.getPriceBookPrice(Resource.msgf("promotion.price.book.br", "common", null)) : hit.getPriceBookPrice(Resource.msgf("promotion.price.book.gap", "common", null));
    if (promoPricebookPrice.value == markdownPrice.value) {
        let priceBookOnlineDate = getPriceBookOnlineDate(hit);   
        if (!priceBookOnlineDate.markdownPriceOnlineDate) {
            return false;
        }
    }
    return markdownPrice && markdownPrice.value == hit.minPrice.value ? true : false;
};

// Check if the price definition matches of the promotion Pricebook
base.fromPromotionPricebook = function (hit) {
    var promoPricebookPrice = hit.getPriceBookPrice(Resource.msgf("promotion.price.book.gap", "common", null)).value == 0 ?
        hit.getPriceBookPrice(Resource.msgf("promotion.price.book.br", "common", null)) : hit.getPriceBookPrice(Resource.msgf("promotion.price.book.gap", "common", null));
    var markdownPrice = hit.getPriceBookPrice(Resource.msgf("markdown.price.book.gap", "common", null)).value == 0 ?
        hit.getPriceBookPrice(Resource.msgf("markdown.price.book.br", "common", null)) : hit.getPriceBookPrice(Resource.msgf("markdown.price.book.gap", "common", null));     
    if (promoPricebookPrice.value == markdownPrice.value) {
        let priceBookOnlineDate = getPriceBookOnlineDate(hit); 
        if (!priceBookOnlineDate.promoPriceOnlineDate) {
            return false;
        }
    }

    return promoPricebookPrice && promoPricebookPrice.value == hit.minPrice.value ? true : false;

};

module.exports = base;
