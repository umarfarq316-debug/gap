"use strict";

var preferences = require("*/cartridge/config/preferences");
var maxSuggestions = preferences.maxSuggestions ? preferences.maxSuggestions : 5;
var preferenceHelper = require("*/cartridge/scripts/helpers/preference");

/**
* Generates the refine url for apply filter button in mobile specific only.
* @param {Object} querystring - query string parameters
* @return {String} - apply filter refine URL
*/
function createApplyFilterUrl(querystring) {
    var URLUtils = require("dw/web/URLUtils");
    var applyFilterUrl = URLUtils.url("Search-ShowAjax");
    var allowedParams = ["q", "cgid", "pmin", "pmax", "srule", "pmid"];

    Object.keys(querystring).forEach(function (element) {
        if (allowedParams.indexOf(element) > -1) {
            applyFilterUrl.append(element, querystring[element]);
        }

        if (element === "preferences") {
            var i = 1;
            Object.keys(querystring[element]).forEach(function (preference) {
                applyFilterUrl.append("prefn" + i, preference);
                applyFilterUrl.append("prefv" + i, querystring[element][preference]);
                i++;
            });
        }
    });
    return applyFilterUrl.toString();
}


/**
* Retrieves popular storefront search list provided by commerce cloud einstein.
*/
function getEinsteinPopularSearchTerms() {
    var SuggestModel = require("dw/suggest/SuggestModel");
    var SearchPhraseSuggestions = require("*/cartridge/models/search/suggestions/searchPhrase");
    var suggestions = new SuggestModel();
    var popularSuggestions = new SearchPhraseSuggestions(suggestions.popularSearchPhrases, maxSuggestions);

    return popularSuggestions;

}

/**
* Retrieves popular storefront search terms define in site preference defaultPopularSearchTerms
*/
function getDefaultPopularSearchTerms() {
    var System = require("dw/system/System");
    var BrandHelper = require("*/cartridge/scripts/helpers/brand");
    var phrases = [];

    if (System.getInstanceType() != System.PRODUCTION_SYSTEM) {
        var URLUtils = require("dw/web/URLUtils");
        var ACTION_ENDPOINT = "Search-Show";
        var defaultPhrases = preferenceHelper.getValue("defaultPopularSearchTerms") || "";
        for (var i = 0; i < defaultPhrases.length; i++) {
            var phrase = defaultPhrases[i];
            phrases.push({
                value: phrase,
                url: URLUtils.url(ACTION_ENDPOINT, "q", phrase, "brand", BrandHelper.getActiveBrandId()).toString()
            });
        }
    }
    return {
        available: phrases.length != 0,
        phrases: phrases
    };
}

/**
* Retrieves popular search terms available on the site
*
*/
function getPopularSearchTerms() {
    return preferenceHelper.isPopularSearchTermsEnabled() ? getEinsteinPopularSearchTerms() : getDefaultPopularSearchTerms();
}

module.exports = {
    getPopularSearchTerms: getPopularSearchTerms,
    createApplyFilterUrl: createApplyFilterUrl
};
