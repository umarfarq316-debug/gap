"use strict";

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");
var ImageTransformation = require("*/cartridge/experience/utilities/ImageTransformation.js");

/**
 * Render logic for Image Component.
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @returns {string} The template to be displayed
 */
module.exports.render = function (context) {
    var model = new HashMap();
    var content = context.content;

    model.imageBackgroundDesktop = content.imageBackgroundDesktop ? ImageTransformation.getScaledImage(content.imageBackgroundDesktop) : null;
    model.imageBackgroundMobile = content.imageBackgroundMobile ? ImageTransformation.getScaledImage(content.imageBackgroundMobile) : null;
    model.svgImageDesktop = content.svgImageDesktop ? content.svgImageDesktop.getFile().getURL() : null;
    model.svgImageMobile = content.svgImageMobile ? content.svgImageMobile.getFile().getURL() : null;
    model.imgLink = content.imgLink || "#";
    model.imgLinkOverlay = content.imgLinkOverlay || "#";
    model.alt = content.alt || "image";
    model.altOverlay = content.altOverlay || "overlay image";
    model.overlayText = content.overlayText || null;

    if (!model.imageBackgroundMobile) {
        if (model.imageBackgroundDesktop) {
            model.imageBackgroundMobile = model.imageBackgroundDesktop;
        }
    }

    if (!model.svgImageMobile) {
        if (model.svgImageDesktop) {
            model.svgImageMobile = model.svgImageDesktop;
        }
    }

    model.id = "image-component" + context.component.getID();

    return new Template("experience/components/commerce_assets/imageComponent").render(model).text;
};
