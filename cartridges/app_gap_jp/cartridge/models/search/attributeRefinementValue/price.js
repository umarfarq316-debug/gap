"use strict";

var BaseAttributeValue = require("*/cartridge/models/search/attributeRefinementValue/base");

/**
 * @constructor
 * @classdesc Color attribute refinement value model
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - ProductSearchModel instance
 * @param {dw.catalog.ProductSearchRefinementDefinition} refinementDefinition - Refinement
 *     definition
 * @param {dw.catalog.ProductSearchRefinementValue} refinementValue - Raw DW refinement value
 */
function PriceAttributeValue(productSearch, refinementDefinition, refinementValue) {
    this.productSearch = productSearch;
    this.refinementDefinition = refinementDefinition;
    this.refinementValue = refinementValue;

    this.initialize();
}

PriceAttributeValue.prototype = Object.create(BaseAttributeValue.prototype);

PriceAttributeValue.prototype.initialize = function () {
    BaseAttributeValue.prototype.initialize.call(this);

    this.type = "price";
    this.valueFrom = this.refinementValue.valueFrom;
    this.valueTo = this.refinementValue.valueTo;
    // if there is any priceMin or priceMax otherwise get valueFrom and valueTo
    var priceMin = this.productSearch.getPriceMin() != null ? this.productSearch.getPriceMin() : this.valueFrom;
    var priceMax = this.productSearch.getPriceMax() != null ? this.productSearch.getPriceMax() : this.valueTo;
    this.priceMin = this.getPrice(priceMin);
    this.priceMax = this.getPrice(priceMax);
    this.displayValue = this.getDisplayValue(this.priceMin.displayValue, this.priceMax.displayValue);
    this.selected = this.isSelected(this.productSearch, this.priceMin.value, this.priceMax.value);

    this.url = this.getUrl(
        this.productSearch,
        this.actionEndpoint,
        this.selected,
        this.priceMin.value,
        this.priceMax.value
    );

    this.title = this.getTitle(
        this.selected,
        this.selectable,
        this.refinementDefinition.displayName,
        this.displayValue
    );
    this.currencySymbol = session.currency.symbol;
};

/**
 * Forms URL for this price refinement value
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - ProductSearchModel instance
 * @param {string} actionEndpoint - Resource URL for Search
 * @param {boolean} selected - Indicates whether this value has been selected
 * @param {number} valueFrom - Start of price refinement range
 * @param {number} valueTo - End of price refinement range
 * @return {string} - URL to select/deselect a price bucket refinement value
 */
PriceAttributeValue.prototype.getUrl = function (
    productSearch,
    actionEndpoint,
    selected,
    valueFrom,
    valueTo
) {
    return selected
        ? productSearch.urlRelaxPrice(actionEndpoint).relative().toString()
        : productSearch.urlRefinePrice(actionEndpoint, valueFrom, valueTo).relative().toString();
};

/**
 * Generates price object with value and displayValue
 *
 * @param {number} rangeValue - price refinement range
 * @return {Object} - Return price object with its value and displayValue
 */
PriceAttributeValue.prototype.getPrice = function (rangeValue) {
    var Money = require("dw/value/Money");
    var StringUtils = require("dw/util/StringUtils");
    rangeValue = rangeValue ? rangeValue : 0;
    var price = new Money(rangeValue, session.currency.currencyCode);

    return {
        value: rangeValue,
        displayValue: StringUtils.formatMoney(price).replace(" ", "")
    };
};

/**
 * Generates the display message for selected price filter of valueFrom to valueTo
 * @param {number} valueFrom - Start of price refinement range
 * @param {number} valueTo - End of price refinement range
 * @return {string} - a display name can be used to present this value on storefront
 */
PriceAttributeValue.prototype.getDisplayValue = function (valueFrom, valueTo) {
    var Resource = require("dw/web/Resource");

    return Resource.msgf("label.refinement.selected.price.filter", "search", null, valueFrom, valueTo);
};

/**
 * Determines whether this price refinement value has been selected
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - ProductSearchModel instance
 * @param {number} valueFrom - Start of price refinement range
 * @param {number} valueTo - End of price refinement range
 * @return {boolean} - Indicates whether this price refinement value is selected
 */
PriceAttributeValue.prototype.isSelected = function (productSearch, valueFrom, valueTo) {
    return productSearch.isRefinedByPriceRange(valueFrom, valueTo);
};

/**
 * @constructor
 * @classdesc Price refinement value class
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - ProductSearchModel instance
 * @param {dw.catalog.ProductSearchRefinementDefinition} refinementDefinition - Refinement
 *     definition
 * @param {dw.catalog.ProductSearchRefinementValue} refinementValue - Raw DW refinement value
 */
function PriceRefinementValueWrapper(productSearch, refinementDefinition, refinementValue) {
    var value = new PriceAttributeValue(
        productSearch,
        refinementDefinition,
        refinementValue
    );
    var items = [
        "displayValue",
        "selected",
        "title",
        "url",
        "valueFrom",
        "valueTo",
        "priceMin",
        "priceMax",
        "currencySymbol"
    ];

    items.forEach(function (item) {
        this[item] = value[item];
    }, this);
}

module.exports = PriceRefinementValueWrapper;
