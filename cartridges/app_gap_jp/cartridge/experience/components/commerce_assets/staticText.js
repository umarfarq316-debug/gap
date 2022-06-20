"use strict";

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");
var BrandHelper = require("*/cartridge/scripts/helpers/brand");

/**
 * Render logic for Article Layout.
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @returns {string} The template to be displayed
 */
module.exports.render = function (context) {
    var model = new HashMap();
    var content = context.content;
    var brandId = BrandHelper.getActiveBrandId();

    model.title = content.title || null;
    model.bodyText = content.bodyText || null;
    model.titleColor = content.titleColor || null;
    model.textColor = content.textColor || null;
    model.backgroundColor = content.backgroundColor || null;
    model.bodyTextSize = content.bodyTextSize || null;
    model.titleTextSize = content.titleTextSize || null;
    model.titleAlign = content.titleAlign || null;
    model.textAlignment = content.textAlignment || null;

    model.id = "static-text" + brandId + context.component.getID();

    return new Template("experience/components/commerce_assets/staticText").render(model).text;
};
