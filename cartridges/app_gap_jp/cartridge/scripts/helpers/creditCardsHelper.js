"use strict";

var URLUtils = require("dw/web/URLUtils");

/**
 * Add images to Credit cards list based on type
 * @param {Object} creditCardsList - An Object containing credit cards
 * @returns {Object} Modified credit cards list with images
 */
function addImagesToCreditCards(creditCardsList) {
    // Add card type images
    if (creditCardsList && creditCardsList.length > 0) {
        Object.keys(creditCardsList).forEach(function (key) {
            creditCardsList[key].cardTypeImage =  {
                src: URLUtils.staticURL("/images/icons/" +
                    creditCardsList[key].creditCardType.toLowerCase().replace(/\s/g, "") +
                    ".svg"),
                alt: creditCardsList[key].creditCardType
            };
        });
    }

    return creditCardsList;
}

module.exports = {
    addImagesToCreditCards: addImagesToCreditCards
};
