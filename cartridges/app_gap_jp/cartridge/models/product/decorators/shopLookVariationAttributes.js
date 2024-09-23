"use strict";

var VariationAttributesModel = require("*/cartridge/models/product/shopLookProductAttributes");

function getSizeWithLength(variationModel) {
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var JSONHelper = require("*/cartridge/scripts/helpers/json");
    var sizeVariationAttribute = variationModel.getProductVariationAttribute("size");
    var sizeVariationAttributeLength = variationModel.getProductVariationAttribute("size2");
    var selectedSize = sizeVariationAttribute ? variationModel.getSelectedValue(sizeVariationAttribute) : null;
    var selectedSizeLength = sizeVariationAttributeLength ? variationModel.getSelectedValue(sizeVariationAttributeLength) : null;
    var sizeFilteredValue = selectedSize ? (selectedSize.displayValue).replace(/ /g, "").toLowerCase() : null;
    var lengthFilteredValue = selectedSizeLength ? (selectedSizeLength.displayValue).replace(/ /g, "").toLowerCase() : null;
    var defaultVariationPref = preferences.getValue("defaultVariationValues");
    var defaultVariationValues = JSONHelper.parse(defaultVariationPref);
    var sizeCheck = sizeFilteredValue ? (sizeFilteredValue.match(defaultVariationValues["size"].toString().replace(/ /g, "").toLowerCase()) ? null : selectedSize.displayValue) : null;
    var lengthCheck = lengthFilteredValue ? (lengthFilteredValue.match(defaultVariationValues["size2"].toString().replace(/ /g, "").toLowerCase()) ? null : selectedSizeLength.displayValue) : null;
    selectedSize = sizeCheck;
    selectedSizeLength = lengthCheck;

    //Concatenating values of Waist and Length to display inline
    if (selectedSizeLength !== null && selectedSize !== null) {
        return selectedSize + " " + selectedSizeLength;
    }

    //Returning only size2 if size is not applicable
    if (selectedSize == null && selectedSizeLength != null) {
        return selectedSizeLength;
    }

    //Returning only size if size2 is not applicable
    if (selectedSize != null && selectedSizeLength == null) {
        return selectedSize;
    }

    //Returns default value or null is nothing is applicable
    return selectedSize ? selectedSize : null;
}

module.exports = function (object, variationModel, config) {
    Object.defineProperty(object, "variationAttributes", {
        enumerable: true,
        value: variationModel
            ? (new VariationAttributesModel(
                variationModel,
                config,
                config.selectedOptionsQueryParams,
                object.selectedQuantity)).slice(0)
            : null
    });
    Object.defineProperty(object, "sizeWithLengthAttribute", {
        enumerable: true,
        value: variationModel ? getSizeWithLength(variationModel) : null
    });
};
