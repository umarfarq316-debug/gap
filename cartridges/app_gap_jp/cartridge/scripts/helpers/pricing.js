"use strict";

var base = module.superModule;

var Resource = require("dw/web/Resource");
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

    return markdownPrice && markdownPrice.value == hit.minPrice.value ? true : false;
};

// Check if the price definition matches of the promotion Pricebook
base.fromPromotionPricebook = function (hit) {
    var promoPricebookPrice = hit.getPriceBookPrice(Resource.msgf("promotion.price.book.gap", "common", null)).value == 0 ?
        hit.getPriceBookPrice(Resource.msgf("promotion.price.book.br", "common", null)) : hit.getPriceBookPrice(Resource.msgf("promotion.price.book.gap", "common", null));
    var markdownPrice = hit.getPriceBookPrice(Resource.msgf("markdown.price.book.gap", "common", null)).value == 0 ?
        hit.getPriceBookPrice(Resource.msgf("markdown.price.book.br", "common", null)) : hit.getPriceBookPrice(Resource.msgf("markdown.price.book.gap", "common", null));
    if (promoPricebookPrice.value == markdownPrice.value) {
        return false;
    }

    return promoPricebookPrice && promoPricebookPrice.value == hit.minPrice.value ? true : false;

};

module.exports = base;
