"use strict";

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");
var BrandHelper = require("*/cartridge/scripts/helpers/brand");
/**
 * Render logic for BRMainPromoBanner component
 * @returns {string} The template to be displayed
 */
module.exports.render = function () {
    var model = new HashMap();
    model.isGAPBrand = BrandHelper.isGAPBrand();

    return new Template("experience/components/commerce_assets/brHomeMainPromoBanner").render(model).text;
};
