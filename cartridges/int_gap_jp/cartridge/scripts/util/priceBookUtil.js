"use strict";

/**
 * @module int_gap_jp/cartridge/scripts/util/priceBookUtil
 * @description This module contains helper functions for price book related operations
 */

var PriceBookMgr = require("dw/catalog/PriceBookMgr");

/**
 * @function getApplicablePriceBooks
 * @description Returns the applicable pricebooks for the current session or the default pricebooks if no applicable pricebooks are found
 * @param {Object} product - The product for which the pricebooks need to be fetched. This is used to check the availability of the pricebooks based on the product.
 * @returns {Object} - The applicable pricebooks
 */
function getApplicablePriceBooks(product) {
    var applicablePriceBooks = PriceBookMgr.getApplicablePriceBooks();
    var salePricebook = null, listPricebook = null;

    if (applicablePriceBooks.size() > 0) {
        salePricebook = applicablePriceBooks.toArray().filter(function (pb) {
            return pb.getID().toLowerCase().indexOf("sale") !== -1;
        })[0];

        // Gets the list pricebook from the pricebook list
        listPricebook = salePricebook.getParentPriceBook();
    } else {
        var preferences = require("*/cartridge/scripts/helpers/preference");
        var JSONHelper = require("*/cartridge/scripts/helpers/json");
    
        var brandID = product.brand;

        var salePriceBookID = preferences.getValue("salePriceDefault");
        var listPriceBookID = preferences.getValue("listPriceDefault");

        var salePricebookMap = JSONHelper.parse(salePriceBookID);
        var listPricebookMap = JSONHelper.parse(listPriceBookID);

        salePricebook = PriceBookMgr.getPriceBook(salePricebookMap[brandID]);
        listPricebook = PriceBookMgr.getPriceBook(listPricebookMap[brandID]);

        // If pricebooks are not found based on the brand, get the default pricebooks
        if (!salePricebook && product) {
            if (product.priceModel.getPriceBookPrice(salePricebookMap.gap).available) {
                salePricebook = PriceBookMgr.getPriceBook(salePricebookMap.gap);
            } else if (product.priceModel.getPriceBookPrice(salePricebookMap.br).available) {
                salePricebook = PriceBookMgr.getPriceBook(salePricebookMap.br);
            }   
        }
        if (!listPricebook && product) {
            if (product.priceModel.getPriceBookPrice(listPricebookMap.gap).available) {
                listPricebook = PriceBookMgr.getPriceBook(listPricebookMap.gap);
            } else if (product.priceModel.getPriceBookPrice(listPricebookMap.br).available) {
                listPricebook = PriceBookMgr.getPriceBook(listPricebookMap.br);
            }
        }
    }

    return {
        salePricebook: salePricebook,
        listPricebook: listPricebook
    };
}


module.exports = {
    getApplicablePriceBooks: getApplicablePriceBooks
};
