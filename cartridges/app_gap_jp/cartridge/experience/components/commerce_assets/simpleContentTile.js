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
    model.imglink = content.imglink || null;
    model.alt = content.alt || null;
    model.overlayText = content.overlayText || null;
    model.CTAlink1 = content.CTAlink1 || null;
    model.CTAtext1 = content.CTAtext1 || null;
    model.CTAlink2 = content.CTAlink2 || null;
    model.CTAtext2 = content.CTAtext2 || null;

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

    model.id = "simple-content-tile" + brandId + context.component.getID();

    return new Template("experience/components/commerce_assets/simpleContentTile").render(model).text;
};
