"use strict";

module.exports = function (productSearch, refinementDefinition, refinementValue) {
    module.superModule.call(this, productSearch, refinementDefinition, refinementValue);
    this.swatchId = "swatch-circle-" + (this.presentationId ? this.presentationId : refinementValue.value.toLowerCase().replace(/ /g, "-"));
};
