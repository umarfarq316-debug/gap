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
    var brandId = BrandHelper.getActiveBrandId();
    var model = new HashMap();
    var content = context.content;

    model.imageMobile = "";
    model.imageDesktop = "";
    model.title = content.title || null;
    model.description = content.description || null;
    model.CTAlink = content.CTAlink || null;
    model.CTAtext = content.CTAtext || null;
    model.alt = content.alt || null;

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

    model.id = "news-content-tile" + brandId + context.component.getID();

    return new Template("experience/components/commerce_assets/newsContentTile").render(model).text;
};
