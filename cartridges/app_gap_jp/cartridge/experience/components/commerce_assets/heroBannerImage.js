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
    model.CTALink1 = content.CTALink1 || null;
    model.CTALink2 = content.CTALink2 || null;
    model.CTAText1 = content.CTAText1 || null;
    model.CTAText2 = content.CTAText2 || null;
    model.overlayTextDescription = content.overlayTextDescription || null;
    model.overlayTextTitle = content.overlayTextTitle || null;
    model.overlayAlignment = content.overlayAlignment || null;
    model.textDescriptionSize = content.textDescriptionSize || null;
    model.textAlignment = content.textAlignment || null;
    model.textColor = content.textColor || null;
    model.CTATextSize = content.CTATextSize || null;
    model.CTATextColor = content.CTATextColor || null;
    model.CTABackgroundColor = content.CTABackgroundColor || null;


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
    model.id = "Hero-Banner" + brandId + context.component.getID();

    return new Template("experience/components/commerce_assets/heroBannerImage").render(model).text;
};
