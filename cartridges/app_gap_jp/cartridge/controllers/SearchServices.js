"use strict";

/**
 * @namespace SearchServices
 */

var server = require("server");
var cache = require("*/cartridge/scripts/middleware/cache");
var preferences = require("*/cartridge/config/preferences.js");

server.extend(module.superModule);

/**
 * SearchServices-GetSuggestions : The SearchServices-GetSuggestions endpoint is responsible for searching as you type and displaying the suggestions from that search
 * @name Base/SearchServices-GetSuggestions
 * @function
 * @memberof SearchServices
 * @param {middleware} - cache.applyDefaultCache
 * @param {querystringparameter} - q - the query string a shopper is searching for
 * @param {category} - non-sensitive
 * @param {returns} - json
 * @param {serverfunction} - get
 */
server.replace("GetSuggestions", cache.applyDefaultCache, function (req, res, next) {
    var URLUtils = require("dw/web/URLUtils");
    var SuggestModel = require("dw/suggest/SuggestModel");
    var BrandHelper = require("*/cartridge/scripts/helpers/brand");
    var ProductSuggestions = require("*/cartridge/models/search/suggestions/product");
    var CategorySuggestions = require("*/cartridge/models/search/suggestions/category");
    var SearchPhraseSuggestions = require('*/cartridge/models/search/suggestions/searchPhrase');
    var productSuggestions;
    var categorySuggestions;
    var searchTerms = req.querystring.q;
    var suggestions;
    var popularSuggestions;

    var activeBrand = BrandHelper.getActiveBrandId();
    var minChars = preferences.minTermLength;
    var maxSuggestions = preferences.maxProductSuggestions;

    if (searchTerms && searchTerms.length >= minChars) {
        suggestions = new SuggestModel();
        suggestions.setFilteredByFolder(false);
        suggestions.setSearchPhrase(searchTerms);
        suggestions.setCategoryID(activeBrand);
        suggestions.setMaxSuggestions(maxSuggestions);
        productSuggestions = new ProductSuggestions(suggestions, maxSuggestions);
        categorySuggestions = new CategorySuggestions(suggestions, 3);
        popularSuggestions = new SearchPhraseSuggestions(suggestions.popularSearchPhrases, maxSuggestions);
        var maxProductsToShow = req.querystring.mobile == "true" ? preferences.maxProductSuggestionsForMobile : preferences.maxProductSuggestionsForDesktop;

        if (productSuggestions.available || categorySuggestions.available || popularSuggestions.available) {

            const regex = new RegExp(`(${searchTerms.toLowerCase()})`, 'gi');
            categorySuggestions.categories.forEach(category => {
                // Wrap the unmatched parts with <b> tags
                let parts = category.name.split(regex);
                category.name = parts.map(part => {
                    // If the part matches the search terms, leave it unbolded
                    if (part.match(regex)) {
                        return part;
                    }
                    // Otherwise, wrap it in <b> tags
                    return `<b>${part}</b>`;
                }).join('');
            });
    
            var filteredPopularSuggestions = [];

            popularSuggestions.phrases = popularSuggestions.phrases.filter(
                item => item.value.toLowerCase() !== searchTerms.toLowerCase()
            );
            
            filteredPopularSuggestions.available = true;
            for (var i = 0; i < popularSuggestions.phrases.length; i++) {
                var p_suggestion = popularSuggestions.phrases[i];
                let parts = p_suggestion.value.split(regex);
                parts.map(part => {
                    if (part.match(regex)) {
                        filteredPopularSuggestions.push(p_suggestion);
                    }
                });
            }
    
            filteredPopularSuggestions.forEach(popular => {
                // Wrap the unmatched parts with <b> tags
                let parts = popular.value.split(regex);
                popular.value = parts.map(part => {
                    // If the part matches the search terms, leave it unbolded
                    if (part.match(regex)) {
                        return part;
                    }
                    // Otherwise, wrap it in <b> tags
                    return `<b>${part}</b>`;
                }).join('');
            });
            
            res.render("search/suggestions", {
                suggestions: {
                    product: productSuggestions,
                    category: categorySuggestions,
                    popular: filteredPopularSuggestions,
                    searchTermsUrl: URLUtils.url("Search-Show", "q", searchTerms).toString(),
                    maxProductsToShow: maxProductsToShow - 1
                },
                activeBrand: activeBrand,
                searchTerms: searchTerms
            });
        } else {
            res.json({});
        }
    } else {
        // Return an empty object that can be checked on the client.  By default, rendered
        // templates automatically get a diagnostic string injected into it, making it difficult
        // to check for a null or empty response on the client.
        res.json({});
    }

    next();
});
/**
 * SearchServices-GetRecentSearchPhrases : The SearchServices-GetRecentSearchPhrases endpoint is Retrieves recent search suggestions from the cookie using SearchHelpers module.
 * @name SearchServices-GetRecentSearchPhrases
 * @function
 * @memberof SearchServices
 * @param {querystringparameter} - q - the query string a shopper is searching for
 * @param {returns} - Sends a JSON object containing recent search suggestions or an error flag.
 * @param {serverfunction} - get
 */
server.get('GetRecentSearchPhrases', function (req, res, next) {
    var searchHelper = require('*/cartridge/scripts/helpers/searchHelpers');
    try {
        var recentSuggestions = searchHelper.getRecentSearchSuggestions(preferences.maxSuggestions);
        res.json({
            recent: recentSuggestions
        });
    } catch (e) {
        res.json({
            error: true
        });
    }
    next();
});

/**
 * SearchServices-DeleteRecentSearchPhrase : The SearchServices-GetRecentSearchPhrases endpoint is responsible for delete recent search suggestion cookie with search query string from request
 * @name SearchServices-DeleteRecentSearchPhrase
 * @function
 * @memberof SearchServices
 * @param {querystringparameter} - q - the query string a shopper is searching for
 * @param {returns} - Sends a JSON object containing recent search suggestions or an error flag.
 * @param {serverfunction} - get
 */
server.post('DeleteRecentSearchPhrase', function (req, res, next) {
    var searchHelper = require('*/cartridge/scripts/helpers/searchHelpers');
    try {
        var result = searchHelper.deleteRecentSearchSuggestion(req);
        res.json({
            result: result
        });
    } catch (e) {
        res.json({
            error: true
        });
    }
    next();
});

module.exports = server.exports();
