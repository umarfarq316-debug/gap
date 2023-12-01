"use strict";

var collections = require("*/cartridge/scripts/util/collections");
var searchRefinementsFactory = require("*/cartridge/scripts/factories/searchRefinements");
var URLUtils = require("dw/web/URLUtils");
var preferences = require("*/cartridge/config/preferences");
var ProductSortOptions = require("*/cartridge/models/search/productSortOptions");
var urlHelper = require("*/cartridge/scripts/helpers/urlHelpers");
var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
var Site = require("dw/system/Site");

var ACTION_ENDPOINT = "Search-Show";
var ACTION_ENDPOINT_AJAX = "Search-ShowAjax";
var DEFAULT_PAGE_SIZE = preferences.defaultPageSize ? preferences.defaultPageSize : 12;
var nextStart = 0;

/**
 * Generates URL that removes refinements, essentially resetting search criteria
 *
 * @param {dw.catalog.ProductSearchModel} search - Product search object
 * @param {Object} httpParams - Query params
 * @param {string} [httpParams.q] - Search keywords
 * @param {string} [httpParams.cgid] - Category ID
 * @return {string} - URL to reset query to original search
 */
function getResetLink(search, httpParams) {
    return search.categorySearch
        ? URLUtils.url(ACTION_ENDPOINT_AJAX, "cgid", httpParams.cgid)
        : URLUtils.url(ACTION_ENDPOINT_AJAX, "q", httpParams.q);
}

/**
 * Return boolean value for RefinedBy option (category, price and attributeID)
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - Product search object
 * @param {ArrayList.<dw.catalog.ProductSearchRefinementDefinition>} definition - List of
 *     product search refinement definitions
 * @return {refinedBy} -boolean value return
 */
function isRefinementApplied(productSearch, definition) {
    var refinedBy = false;

    if (definition.priceRefinement) {
        refinedBy = productSearch.isRefinedByPrice();
    } else if (definition.attributeID == preferences.gapTechSizeValuesAttrID) {
        // for refinements attribute - gapTechSizeValuesAttrID, check if gapTechSizeIDsAttrID is refined or not
        refinedBy = preferences.gapTechSizeIDsAttrID ? productSearch.isRefinedByAttribute(preferences.gapTechSizeIDsAttrID) : false;
    } else if (definition.attributeID) {
        refinedBy = productSearch.isRefinedByAttribute(definition.attributeID);
    }

    return refinedBy;
}

/**
 * Retrieves search refinements with sort order
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - Product search object
 * @param {dw.catalog.ProductSearchRefinements} refinements - Search refinements
 * @param {ArrayList.<dw.catalog.ProductSearchRefinementDefinition>} refinementDefinitions - List of
 *     product serach refinement definitions
 * @return {ArrayList.<dw.catalog.ProductSearchRefinementDefinition>} - List of parsed refinements
 */
function getRefinementsWithSortOrder(productSearch, refinements, refinementDefinitions) {
    var ArrayList = require("dw/util/ArrayList");
    var isCategorySearch = productSearch.categorySearch;
    var refinementSortOrder = isCategorySearch ? preferenceHelper.getBrandValueFromJson("plpRefinementSortOrder") : preferenceHelper.getBrandValueFromJson("searchRefinementSortOrder");

    if (refinementSortOrder !== null) {
        var sortedFilterList = new ArrayList();

        collections.forEach(refinementDefinitions, function (definition) {
            var position = refinementSortOrder.indexOf(definition.displayName);

            if (isCategorySearch && definition.attributeID != preferences.gapTechSizeIDsAttrID) {
                // refinements definitions for category or plp page
                sortedFilterList.add({
                    definition: definition,
                    // any refinement added at category level will be placed at the last position of refinements
                    position: position != -1 ? position : sortedFilterList.length + 100
                });
            } else {
                // refinements definitions for search result page
                if (position != -1) {
                    sortedFilterList.add({
                        definition: definition,
                        position: position
                    });
                }
            }
        });

        if (sortedFilterList.length > 0) {
            // sorts the refinements according to position and returns the sorted array
            sortedFilterList.sort(function (a, b) {
                return a.position - b.position;
            });
            refinementDefinitions = sortedFilterList;
        }
    }
    return refinementDefinitions;
}

/**
 * Retrieves search refinements
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - Product search object
 * @param {dw.catalog.ProductSearchRefinements} refinements - Search refinements
 * @param {ArrayList.<dw.catalog.ProductSearchRefinementDefinition>} refinementDefinitions - List of
 *     product serach refinement definitions
 * @return {ArrayList.<dw.catalog.ProductSearchRefinementDefinition>} - List of parsed refinements
 */
function getRefinements(productSearch, refinements, refinementDefinitions) {
    var sizeRefinementsFactory = require("*/cartridge/scripts/factories/sizeRefinements");
    var gapTechSizeValuesAttrID = preferences.gapTechSizeValuesAttrID;
    // get refinements in sort order according to site preference
    refinementDefinitions = getRefinementsWithSortOrder(productSearch, refinements, refinementDefinitions);

    return collections.map(refinementDefinitions, function (refinement) {
        // check if refinement is from refinementDefinitions or sortedFilterList, for sortedFilterList get refinement as refinement.definition
        var definition = "position" in refinement ? refinement["definition"] : refinement;
        var refinementValues = refinements.getAllRefinementValues(definition);

        // get refinements values
        var values = null;
        if (definition.attributeID == gapTechSizeValuesAttrID) {
            // get size refinement values object by parsing gapTechSizeValue (e.g 3b07aa86374dd9a3845e8e4fbf88d6e9|Bottoms|size|Regular|6/7|S)
            values = sizeRefinementsFactory.get(productSearch, definition, refinementValues);
        } else {
            values = searchRefinementsFactory.get(productSearch, definition, refinementValues);
        }

        return {
            displayName: definition.displayName,
            isCategoryRefinement: definition.categoryRefinement,
            isAttributeRefinement: definition.attributeRefinement,
            isPriceRefinement: definition.priceRefinement,
            isPromotionRefinement: definition.promotionRefinement,
            values: values,
            isApplied : isRefinementApplied(productSearch, definition),
            isSizeValueRefinement: definition.attributeID == gapTechSizeValuesAttrID
        };
    });
}

/**
 * Returns the refinement values that have been selected
 *
 * @param {Array.<CategoryRefinementValue|AttributeRefinementValue|PriceRefinementValue>}
 *     refinements - List of all relevant refinements for this search
 * @return {Object[]} - List of selected filters
 */
function getSelectedFilters(refinements) {
    var selectedFilters = [];
    var selectedValues = [];

    refinements.forEach(function (refinement) {
        selectedValues = refinement.values.filter(function (value) { return value.selected; });
        if (selectedValues.length) {
            selectedFilters.push.apply(selectedFilters, selectedValues);
        }
    });

    return selectedFilters;
}

/**
 * Configures and returns a PagingModel instance
 *
 * @param {dw.util.Iterator} productHits - Iterator for product search results
 * @param {number} count - Number of products in search results
 * @param {number} pageSize - Number of products to display
 * @param {number} startIndex - Beginning index value
 * @return {dw.web.PagingModel} - PagingModel instance
 */
function getPagingModel(productHits, count, pageSize, startIndex) {
    var PagingModel = require("dw/web/PagingModel");
    var paging = new PagingModel(productHits, count);

    paging.setStart(startIndex || 0);
    paging.setPageSize(pageSize || DEFAULT_PAGE_SIZE);

    return paging;
}

/**
 * Generates URL for [Show] More button
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - Product search object
 * @param {Object} httpParams - HTTP query parameters
 * @return {string} - More button URL
 */
function getShowMoreUrl(productSearch, httpParams) {
    var showMoreEndpoint = "Search-UpdateGrid";
    var currentStart = httpParams.start || 0;
    var pageSize = httpParams.sz || DEFAULT_PAGE_SIZE;
    var hitsCount = productSearch.count;

    var paging = getPagingModel(
        productSearch.productSearchHits,
        hitsCount,
        pageSize,
        currentStart
    );

    if (pageSize >= hitsCount) {
        nextStart = 0;
        return "";
    } else if (pageSize > DEFAULT_PAGE_SIZE) {
        nextStart = pageSize;
    } else {
        var endIdx = paging.getEnd();
        nextStart = endIdx + 1 < hitsCount ? endIdx + 1 : null;

        if (!nextStart) {
            return "";
        }
    }

    paging.setStart(nextStart);

    var baseUrl = productSearch.url(showMoreEndpoint);
    var finalUrl = paging.appendPaging(baseUrl);
    return finalUrl;
}

/**
 * Forms a URL that can be used as a permalink with filters, sort, and page size preserved
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - Product search object
 * @param {number} pageSize - 'sz' query param
 * @param {number} startIdx - 'start' query param
 * @return {string} - Permalink URL
 */
function getPermalink(productSearch, pageSize, startIdx) {
    var showMoreEndpoint = "Search-Show";
    var params = { start: "0", sz: pageSize + startIdx };
    var url = productSearch.url(showMoreEndpoint).toString();
    var appended = urlHelper.appendQueryParams(url, params).toString();
    return appended;
}

/**
 * Compile a list of relevant suggested phrases
 *
 * @param {dw.util.Iterator.<dw.suggest.SuggestedPhrase>} suggestedPhrases - Iterator to retrieve suggestedPhrases
 * @return {SuggestedPhrase[]} - Array of suggested phrases
 */
function getPhrases(suggestedPhrases) {
    var phrase = null;
    var phrases = [];

    while (suggestedPhrases.hasNext()) {
        phrase = suggestedPhrases.next();
        phrases.push({
            value: phrase.phrase,
            url: URLUtils.url(ACTION_ENDPOINT, "q", phrase.phrase)
        });
    }
    return phrases;
}


/**
 * @constructor
 * @classdesc ProductSearch class
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - Product search object
 * @param {Object} httpParams - HTTP query parameters
 * @param {string} sortingRule - Sorting option rule ID
 * @param {dw.util.ArrayList.<dw.catalog.SortingOption>} sortingOptions - Options to sort search
 *     results
 * @param {dw.catalog.Category} rootCategory - Search result's root category if applicable
 */
function ProductSearch(productSearch, httpParams, sortingRule, sortingOptions, rootCategory) {
    var Resource = require("dw/web/Resource");
    var searchHelper = require("*/cartridge/scripts/helpers/searchHelpers");
    // Different page size for PLP v1 and v2 and search result page 
    if (productSearch.categorySearch && !httpParams.q && !httpParams.preferences) {
        DEFAULT_PAGE_SIZE = productSearch.category && productSearch.category.custom.categoryGridSize ? productSearch.category.custom.categoryGridSize : (Site.getCurrent().getCustomPreferenceValue("plpGridSize") || DEFAULT_PAGE_SIZE) ;
    }

    this.pageSize = parseInt(httpParams.sz, 10) || DEFAULT_PAGE_SIZE;
    this.productSearch = productSearch;
    var startIdx = httpParams.start || 0;
    var paging = getPagingModel(
        productSearch.productSearchHits,
        productSearch.count,
        this.pageSize,
        startIdx
    );

    var searchSuggestions = productSearch.searchPhraseSuggestions;
    this.isSearchSuggestionsAvailable = searchSuggestions ? searchSuggestions.hasSuggestedPhrases() : false;

    if (this.isSearchSuggestionsAvailable) {
        this.suggestionPhrases = getPhrases(searchSuggestions.suggestedPhrases);
    }

    this.pageNumber = paging.currentPage;
    this.count = productSearch.count;
    this.isCategorySearch = productSearch.categorySearch;
    this.isRefinedCategorySearch = productSearch.refinedCategorySearch;
    this.searchKeywords = productSearch.searchPhrase;

    this.resetLink = getResetLink(productSearch, httpParams);
    this.bannerImageUrl = productSearch.category ? searchHelper.getBannerImageUrl(productSearch.category) : null;
    this.productIds = collections.map(paging.pageElements, function (item) {
        return {
            productID: item.productID,
            productSearchHit: item
        };
    });
    this.productSort = new ProductSortOptions(
        productSearch,
        sortingRule,
        sortingOptions,
        rootCategory,
        paging
    );
    this.showMoreUrl = getShowMoreUrl(productSearch, httpParams);
    this.permalink = getPermalink(
        productSearch,
        parseInt(this.pageSize, 10),
        parseInt(startIdx, 10)
    );

    if (productSearch.category) {
        this.category = {
            name: productSearch.category.displayName,
            id: productSearch.category.ID,
            pageTitle: productSearch.category.pageTitle,
            pageDescription: productSearch.category.pageDescription,
            pageKeywords: productSearch.category.pageKeywords
        };
    }
    this.pageMetaTags = productSearch.pageMetaTags;
    this.searchValue = this.searchKeywords != null ? this.searchKeywords : ""; // Search keyword for inline search field
    this.headerSearchValue = (!empty(httpParams) && empty(httpParams["inlineSearch"])) ? this.searchValue : ""; // Search keyword for header search field
    this.loadedResultsMsg = Resource.msgf("label.viewed.loaded.results.text", "search", null, nextStart, productSearch.count);
    this.nextProducts = nextStart ;
}

Object.defineProperty(ProductSearch.prototype, "refinements", {
    get: function () {
        if (!this.cachedRefinements) {
            this.cachedRefinements = getRefinements(
                this.productSearch,
                this.productSearch.refinements,
                this.productSearch.refinements.refinementDefinitions
            );
        }

        return this.cachedRefinements;
    }
});

Object.defineProperty(ProductSearch.prototype, "selectedFilters", {
    get: function () {
        return getSelectedFilters(this.refinements);
    }
});

module.exports = ProductSearch;
