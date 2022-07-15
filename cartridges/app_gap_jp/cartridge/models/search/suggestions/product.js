"use strict";

var URLUtils = require("dw/web/URLUtils");
var preferences = require("*/cartridge/config/preferences");
var ACTION_ENDPOINT = preferences.suggestionsActionEnpoint ? preferences.suggestionsActionEnpoint : "Product-Show";

module.exports = function (suggestions, maxItems) {
    module.superModule.call(this, suggestions, maxItems);
    var thisProducts = this.products;
    var productSuggestions = suggestions.productSuggestions;

    if (productSuggestions) {
        // retrieve product suggestion from search phrase
        var productSuggestion = productSuggestions.suggestedProducts;
        while (productSuggestion.hasNext()) {
            var product = productSuggestion.next().productSearchHit.product;
            var currentMatch = thisProducts.filter(function (prod) {
                return prod.url.toString() == URLUtils.url(ACTION_ENDPOINT, "pid", product.ID).toString();
            });
            currentMatch[0].id = product.ID;
        }
    }

    var thisPhrases = this.phrases;
    // retrieve non exact match phrases from product phrases
    var matchingItemsAvailable = thisPhrases.filter(function (phrase) {
        return !phrase.exactMatch;
    });

    // true if there are non exact match pharses to display
    this.phrases.available = matchingItemsAvailable.length;
    // Show view all CTA if products are more than 6 and 4 for mobile
    var pLength = this.products.length;
    this.showCTA = "d-none";
    if (pLength > preferences.maxProductSuggestionsForDesktop && pLength > preferences.maxProductSuggestionsForMobile) {
        this.showCTA = "d-block";
    } else if (!pLength > preferences.maxProductSuggestionsForDesktop && pLength > preferences.maxProductSuggestionsForMobile) {
        this.showCTA = "d-block d-lg-none";
    }
};
