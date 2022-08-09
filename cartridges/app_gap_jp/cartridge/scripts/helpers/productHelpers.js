"use strict";

var base = module.superModule;

// Read custom attribute from the product
base.getCustomAttribute = function (product, attr) {
    if (!empty(product.custom) && product.custom.hasOwnProperty(attr)) { //eslint-disable-line
        return product.custom[attr];
    }
    return null;
};

module.exports = base;
