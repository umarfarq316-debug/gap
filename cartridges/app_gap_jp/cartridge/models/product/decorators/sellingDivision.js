"use strict";

module.exports = function (object, product) {
    Object.defineProperty(object, "sellingDivision", {
        enumerable: true,
        writable: true,
        value: product.custom && product.custom.sellingDivision ? String(product.custom.sellingDivision) : null
    });
};
