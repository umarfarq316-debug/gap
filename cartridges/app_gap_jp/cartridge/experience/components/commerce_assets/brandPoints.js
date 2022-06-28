"use strict";

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");
var ImageTransformation = require("*/cartridge/experience/utilities/ImageTransformation.js");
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

    model.imageMobile = "";
    model.imageDesktop = "";
    model.alt = content.alt || null;
    model.brandPointImageLink = content.brandPointImageLink || null;
    if (content.imageMobile) {
        model.imageMobile = ImageTransformation.getScaledImage(content.imageMobile);
    }
    if (content.imageDesktop) {
        model.imageDesktop = ImageTransformation.getScaledImage(content.imageDesktop);
    }
    if (!model.imageMobile) {
        if (model.imageDesktop) {
            model.imageMobile = model.imageDesktop;
        }
    }
    model.id = "brand-Points" + brandId + context.component.getID();

    return new Template("experience/components/commerce_assets/brandPoints").render(model).text;
};
