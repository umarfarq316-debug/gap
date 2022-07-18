"use strict";

var BaseAttributeValue = require("*/cartridge/models/search/attributeRefinementValue/base");

/**
 * @constructor
 * @classdesc Category attribute refinement value model
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - ProductSearchModel instance
 * @param {dw.catalog.ProductSearchRefinementDefinition} refinementDefinition - Refinement
 *     definition
 * @param {dw.catalog.ProductSearchRefinementValue} refinementValue - Raw DW refinement value
 */
function CategoryAttributeValue(productSearch, refinementDefinition, refinementValue) {
    this.productSearch = productSearch;
    this.refinementDefinition = refinementDefinition;
    this.refinementValue = refinementValue;

    this.initialize();
}

CategoryAttributeValue.prototype = Object.create(BaseAttributeValue.prototype);

CategoryAttributeValue.prototype.initialize = function () {
    BaseAttributeValue.prototype.initialize.call(this);

    this.type = "checkbox";
    this.displayValue = this.getDisplayValue(this.refinementValue.value);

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
 * Generates the display message for selected refinement value of category id
 * @param {String} categoryId - refinement value
 * @return {string} - a display name can be used to present this value on storefront
 */
CategoryAttributeValue.prototype.getDisplayValue = function (categoryId) {
    var CatalogMgr = require("dw/catalog/CatalogMgr");
    var category = CatalogMgr.getCategory(categoryId);

    return category.getDisplayName() || categoryId;
};

/**
 * @constructor
 * @classdesc Category attribute refinement value model
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - ProductSearchModel instance
 * @param {dw.catalog.ProductSearchRefinementDefinition} refinementDefinition - Refinement
 *     definition
 * @param {dw.catalog.ProductSearchRefinementValue} refinementValue - Raw DW refinement value
 */
function CategoryRefinementValueWrapper(productSearch, refinementDefinition, refinementValue) {
    var value = new CategoryAttributeValue(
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

module.exports = CategoryRefinementValueWrapper;
