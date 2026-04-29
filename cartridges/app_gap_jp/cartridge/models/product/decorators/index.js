"use strict";

/**
 * @module decorators/index.js
 * @description This module contains all the decorators used by the product model.
 *
 * @see module:models/product/decorators/flags.js
 */

module.exports = Object.assign(module.superModule, {
    flags: require("*/cartridge/models/product/decorators/flags"),
    plpflags: require("*/cartridge/models/product/decorators/plpflags"),
    pdpUrl: require("*/cartridge/models/product/decorators/pdpUrl"),
    sizeGuide: require("*/cartridge/models/product/decorators/sizeGuide"),
    shopLookQuantitySelector: require('*/cartridge/models/product/decorators/shopLookQuantitySelector'),
    shopLookImages: require('*/cartridge/models/product/decorators/shopLookImages'),
    shopLookVariationAttributes: require('*/cartridge/models/product/decorators/shopLookVariationAttributes'),
    sellingDivision: require('*/cartridge/models/product/decorators/sellingDivision'),
    storeVariationAttributes: require("*/cartridge/scripts/store/storeVariationAttributes")
});
