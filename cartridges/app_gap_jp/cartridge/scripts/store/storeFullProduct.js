"use strict";

var decorators = require("*/cartridge/models/product/decorators/index");

/**
 * Decorate product with full product information
 * @param {Object} product - Product Model to be decorated
 * @param {dw.catalog.Product} apiProduct - Product information returned by the script API
 * @param {Object} options - Options passed in from the factory
 * @property {dw.catalog.ProductVarationModel} options.variationModel - Variation model returned by the API
 * @property {Object} options.options - Options provided on the query string
 * @property {dw.catalog.ProductOptionModel} options.optionModel - Options model returned by the API
 * @property {dw.util.Collection} options.promotions - Active promotions for a given product
 * @property {number} options.quantity - Current selected quantity
 * @property {Object} options.variables - Variables passed in on the query string
 *
 * @returns {Object} - Decorated product model
 */
module.exports = function fullProduct(product, apiProduct, options) {
    decorators.base(product, apiProduct, options.productType);

    if (options.variationModel) {
        decorators.images(product, options.variationModel, { types: ["hi-res"], quantity: "single" });
    } else {
        decorators.images(product, apiProduct, { types: ["hi-res"], quantity: "single" });
    }

    decorators.storeVariationAttributes(product, options.variationModel, {
        attributes: "*",
        endPoint: "Variation"
    });
    decorators.attributes(product, apiProduct.attributeModel);
    decorators.availability(product, options.quantity, apiProduct.minOrderQuantity.value, apiProduct.availabilityModel);
    decorators.online(product, apiProduct);
    decorators.sellingDivision(product, apiProduct);

    return product;
};
