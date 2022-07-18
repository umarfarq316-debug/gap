"use strict";

var base = module.superModule;

/**
 * @constructor
 * @private
 * @classdesc Abstract attribute refinement value model
 *
 * @param {dw.catalog.ProductSearchModel} productSearch - ProductSearchModel instance
 * @param {dw.catalog.ProductSearchRefinementDefinition} refinementDefinition - Refinement
 *     definition
 * @param {dw.catalog.ProductSearchRefinementValue} refinementValue - Raw DW refinement value
 */
function BaseAttributeValue(productSearch, refinementDefinition, refinementValue) {
    base.call(this, productSearch, refinementDefinition, refinementValue);
}

BaseAttributeValue.prototype = Object.create(base.prototype);

BaseAttributeValue.prototype.getInputId = function (attributeId, value) {
    return attributeId + "_" + value;
};

BaseAttributeValue.prototype.getInputName = function (value) {
    return value.toLowerCase().replace(/\s/g, "-");
};

module.exports = BaseAttributeValue;
