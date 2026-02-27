"use strict";
var base = module.superModule;

base.calculateTaxes = function (basket) {
    var hooksHelper = require("*/cartridge/scripts/helpers/hooks");
    var SFCCTaxes = require("*/cartridge/scripts/hooks/taxes").calculateTaxes;

    // Check if Vertex Tax Calculation criteria is met
    if (!empty(basket.defaultShipment)
      && !empty(basket.defaultShipment.shippingAddress) && !empty(basket.defaultShipment.shippingAddress.postalCode)
      && basket.productLineItems.length > 0
      && require("*/cartridge/scripts/helpers/preference").getValue("enableVertexTax")) {
        // Update basket with Vertex Tax values
        var result = require("~/cartridge/scripts/helpers/VertexTaxHelper.js").calculateTaxes(basket);

        // Fallback to SFCC Tax Tables if Vertex Service Fails
        return result.success ? result : hooksHelper("app.basket.taxes", "calculateTaxes", basket, SFCCTaxes);
    } else { // Use SFCC Tax Tables if Vertex is disabled
        return hooksHelper("app.basket.taxes", "calculateTaxes", basket, SFCCTaxes);
    }
};
module.exports = base;
