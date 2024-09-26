"use strict";

var ImageModel = require("*/cartridge/models/product/shopLookPrdImages");

module.exports = function (object, product, config) {
    Object.defineProperty(object, "images", {
        enumerable: true,
        writable: true,
        value: new ImageModel(product, config)
    });
};
