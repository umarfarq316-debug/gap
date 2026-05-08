"use strict";

module.exports = function (object, product) {
    Object.defineProperty(object, "gapIncSellingDivName", {
        enumerable: true,
        writable: true,
        value: product.custom && product.custom.gapIncSellingDivName ? String(product.custom.gapIncSellingDivName) : null
    });
};
