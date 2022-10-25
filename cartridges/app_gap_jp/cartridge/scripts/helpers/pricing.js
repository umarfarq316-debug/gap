"use strict";

var base = module.superModule;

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

module.exports = base;
