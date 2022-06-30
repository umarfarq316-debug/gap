"use strict";
/* global response */

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");
var ImageTransformation = require("*/cartridge/experience/utilities/ImageTransformation.js");

/**
 * Render logic for the storefront.wayFinderBlock2 component.
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commerce Cloud Platform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    var model = modelIn || new HashMap();
    var content = context.content;

    model.imageLarge = ImageTransformation.getScaledImage(content.imageDesktop);
    model.imageMedium = content.imageMobile ? ImageTransformation.getScaledImage(content.imageMobile) : null;
    model.svgImage = content.svgImage ? content.svgImage.getFile().getURL() : null;
    model.heading = content.ctaHeader;
    model.headingStyleDesktop = content.desktopCtaHeaderStyle;
    model.headingStyleMobile = content.mobileCtaHeaderStyle;
    model.headingFontColorDesktop = content.desktopCtaHeaderFontColor;
    model.headingFontColorMobile = content.mobileCtaHeaderFontColor;
    model.textContent = content.ctaText;
    model.ctaTextFontColorDesktop = content.desktopCtaTextFontColor;
    model.ctaTextFontColorMobile = content.mobileCtaTextFontColor;
    model.ctaTextFontSizeDesktop = content.desktopCtaTextFontSize;
    model.ctaTextFontSizeMobile = content.mobileCtaTextFontSize;
    model.buttonText = content.ctaButtonText;
    model.buttonLink = content.ctaButtonLink;
    model.buttonFontColorDesktop = content.desktopCtaButtonFontColor;
    model.buttonFontColorMobile = content.mobileCtaButtonFontColor;
    model.buttonHoverColorDesktop = content.desktopCtaButtonHoverColor;
    model.buttonHoverColorMobile = content.mobileCtaButtonHoverColor;
    model.buttonFontColorMobile = content.mobileCtaButtonFontColor;
    model.buttonFontSizeDesktop = content.desktopCtaButtonFontSize;
    model.buttonFontSizeMobile = content.mobileCtaButtonFontSize;
    model.backGroundColor = content.backGroundColor;
    model.transparencyLevel = content.backGroundTransparency;
    model.alignmentDesktop = content.alignContent;
    model.alignmentMobile = content.alignContentMobile;

    // instruct 24 hours relative pagecache
    var expires = new Date();
    expires.setDate(expires.getDate() + 1); // this handles overflow automatically
    response.setExpires(expires);

    return new Template("experience/components/wayfinder/wayfinderBlock2").render(model).text;
};
