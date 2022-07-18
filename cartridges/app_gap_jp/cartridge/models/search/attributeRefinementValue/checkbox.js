"use strict";

var BaseAttributeValue = require("*/cartridge/models/search/attributeRefinementValue/base");

/**
 * @constructor
 * @classdesc Checkbox attribute refinement value model
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - ProductSearchModel instance
 * @param {dw.catalog.ProductSearchRefinementDefinition} refinementDefinition - Refinement
 *     definition
 * @param {dw.catalog.ProductSearchRefinementValue} refinementValue - Raw DW refinement value
 */
function CheckboxAttributeValue(productSearch, refinementDefinition, refinementValue) {
    this.productSearch = productSearch;
    this.refinementDefinition = refinementDefinition;
    this.refinementValue = refinementValue;

    this.initialize();
}

CheckboxAttributeValue.prototype = Object.create(BaseAttributeValue.prototype);

CheckboxAttributeValue.prototype.initialize = function () {
    BaseAttributeValue.prototype.initialize.call(this);

    this.type = "checkbox";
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
 * @constructor
 * @classdesc Checkbox attribute refinement value model
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - ProductSearchModel instance
 * @param {dw.catalog.ProductSearchRefinementDefinition} refinementDefinition - Refinement
 *     definition
 * @param {dw.catalog.ProductSearchRefinementValue} refinementValue - Raw DW refinement value
 */
function CheckboxRefinementValueWrapper(productSearch, refinementDefinition, refinementValue) {
    var value = new CheckboxAttributeValue(
        productSearch,
        refinementDefinition,
        refinementValue
    );
    var items = [
        "id",
        "type",
        "value",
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

module.exports = CheckboxRefinementValueWrapper;
