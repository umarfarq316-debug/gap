"use strict";

var VariationAttributesModel = require("*/cartridge/models/product/productAttributes");

function getSizeWithLength(variationModel) {
    var sizeVariationAttribute = variationModel.getProductVariationAttribute("size");
    var sizeVariationAttributeLength = variationModel.getProductVariationAttribute("size2");
    var selectedSize = sizeVariationAttribute ? variationModel.getSelectedValue(sizeVariationAttribute) : null;
    var selectedSizeLength = sizeVariationAttributeLength ? variationModel.getSelectedValue(sizeVariationAttributeLength) : null;

    //Concatenating values of Waist and Length to display inline
    if (selectedSizeLength !== null && selectedSize !== null) {
        return selectedSize.displayValue + " " + selectedSizeLength.displayValue;
    }

    return selectedSize ? selectedSize.displayValue : null;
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
