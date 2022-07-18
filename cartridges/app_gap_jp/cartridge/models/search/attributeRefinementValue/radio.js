"use strict";

var BaseAttributeValue = require("*/cartridge/models/search/attributeRefinementValue/base");

/**
 * @constructor
 * @classdesc Radio attribute refinement value model
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - ProductSearchModel instance
 * @param {dw.catalog.ProductSearchRefinementDefinition} refinementDefinition - Refinement
 *     definition
 * @param {dw.catalog.ProductSearchRefinementValue} refinementValue - Raw DW refinement value
 */
function RadioAttributeValue(productSearch, refinementDefinition, refinementValue) {
    this.productSearch = productSearch;
    this.refinementDefinition = refinementDefinition;
    this.refinementValue = refinementValue;

    this.initialize();
}

RadioAttributeValue.prototype = Object.create(BaseAttributeValue.prototype);

RadioAttributeValue.prototype.initialize = function () {
    BaseAttributeValue.prototype.initialize.call(this);

    this.type = "radio";
    this.displayValue = this.refinementValue.displayValue;

    this.selected = this.isSelected(
        this.productSearch,
        this.refinementDefinition.attributeID,
        this.refinementValue.value
    );
    this.url = this.getUrl(
        this.productSearch,
        this.actionEndpoint,
        this.id,
        this.value,
        this.selected,
        this.selectable
    );
    this.title = this.getTitle(
        this.selected,
        this.selectable,
        this.refinementDefinition.displayName,
        this.displayValue
    );
    // values of attribute name and id for radio input
    this.inputName = this.getInputName(this.displayValue);
    this.inputId = this.getInputId(this.id, this.inputName);
};


/**
 * Forms URL for this radio refinement value
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - ProductSearchModel instance
 * @param {string} actionEndpoint - Resource URL for Search
 * @param {String} id - Refinement attribute ID
 * @param {String} value - Refinement value
 * @param {Boolean} selected - Indicates whether this value has been selected
 * @param {Boolean} selectable - Indicates whether this value is selectable
 * @return {string} - URL to select/deselect a radio refinement value
 */
RadioAttributeValue.prototype.getUrl = function (productSearch, actionEndpoint, id, value, selected, selectable) {
    var url = "";

    if (selected) {
        // constructs an URL without the specified refinement value for a given refinement attribute
        url = productSearch.urlRelaxAttribute(actionEndpoint, id)
            .relative().toString();
    } else if (!selectable) {
        url = "#";
    } else {
        // constructs an URL without an additional refinement value for a given refinement attribute
        url = productSearch.urlRefineAttribute(actionEndpoint, id, value)
            .relative().toString();
    }

    return url;
};

/**
 * @constructor
 * @classdesc Radio attribute refinement value model
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - ProductSearchModel instance
 * @param {dw.catalog.ProductSearchRefinementDefinition} refinementDefinition - Refinement
 *     definition
 * @param {dw.catalog.ProductSearchRefinementValue} refinementValue - Raw DW refinement value
 */
function RadioRefinementValueWrapper(productSearch, refinementDefinition, refinementValue) {
    var value = new RadioAttributeValue(
        productSearch,
        refinementDefinition,
        refinementValue
    );
    var items = [
        "id",
        "type",
        "displayValue",
        "selected",
        "selectable",
        "title",
        "url",
        "inputName",
        "inputId"
    ];
    items.forEach(function (item) {
        this[item] = value[item];
    }, this);
}

module.exports = RadioRefinementValueWrapper;
