"use strict";

/**
 * @module int_gap_jp/cartridge/scripts/util/priceBookUtil
 * @description This module contains helper functions for price book related operations
 */

var PriceBookMgr = require("dw/catalog/PriceBookMgr");

/**
 * @function getApplicablePriceBooks
 * @description Returns the applicable pricebooks for the current session or the default pricebooks if no applicable pricebooks are found
 * @param {string} brand - The brand code
 * @returns {Object} - The applicable pricebooks
 */
function getApplicablePriceBooks(brand) {
    var applicablePriceBooks = PriceBookMgr.getApplicablePriceBooks();
    var salePricebook = {}, listPricebook = {};

    if (applicablePriceBooks.size() > 0) {
        salePricebook = applicablePriceBooks.toArray().filter(function (pb) {
            return pb.getID().toLowerCase().indexOf("sale") !== -1;
        })[0];

        // Gets the list pricebook from the pricebook list
        listPricebook = salePricebook.getParentPriceBook();
    } else {
        var preferences = require("*/cartridge/scripts/helpers/preference");
        var JSONHelper = require("*/cartridge/scripts/helpers/json");
        var Enums = require("*/cartridge/scripts/helpers/enum");

        var brandID = brand || Enums.Brand.BRAND_CODE_DEFAULT;

        var salePriceBookID = preferences.getValue("salePriceDefault");
        var listPriceBookID = preferences.getValue("listPriceDefault");

        var salePricebookMap = JSONHelper.parse(salePriceBookID);
        var listPricebookMap = JSONHelper.parse(listPriceBookID);

        salePricebook = PriceBookMgr.getPriceBook(salePricebookMap[brandID]);
        listPricebook = PriceBookMgr.getPriceBook(listPricebookMap[brandID]);
    }

    return {
        salePricebook: salePricebook,
        listPricebook: listPricebook
    };
}


module.exports = {
    getApplicablePriceBooks: getApplicablePriceBooks
};
