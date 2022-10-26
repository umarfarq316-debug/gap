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
    model.heading = content.ctaHeader ? content.ctaHeader : null;
    model.headingStyleDesktop = content.desktopCtaHeaderStyle ? content.desktopCtaHeaderStyle : null;
    model.headingStyleMobile = content.mobileCtaHeaderStyle ? content.mobileCtaHeaderStyle : null;
    model.headingFontColorDesktop = content.desktopCtaHeaderFontColor ? content.desktopCtaHeaderFontColor : null;
    model.headingFontColorMobile = content.mobileCtaHeaderFontColor ? content.mobileCtaHeaderFontColor : null;
    model.textContent = content.ctaText ? content.ctaText : null;
    model.ctaTextFontColorDesktop = content.desktopCtaTextFontColor ? content.desktopCtaTextFontColor : null;
    model.ctaTextFontColorMobile = content.mobileCtaTextFontColor ? content.mobileCtaTextFontColor : null;
    model.ctaTextFontSizeDesktop = content.desktopCtaTextFontSize ? content.desktopCtaTextFontSize : null;
    model.ctaTextFontSizeMobile = content.mobileCtaTextFontSize ? content.mobileCtaTextFontSize : null;
    model.buttonText = content.ctaButtonText ? content.ctaButtonText : null;
    model.buttonLink = content.ctaButtonLink ? content.ctaButtonLink : null;
    model.buttonFontColorDesktop = content.desktopCtaButtonFontColor ? content.desktopCtaButtonFontColor : null;
    model.buttonFontColorMobile = content.mobileCtaButtonFontColor ? content.mobileCtaButtonFontColor : null;
    model.buttonHoverColorDesktop = content.desktopCtaButtonHoverColor ? content.desktopCtaButtonHoverColor : null;
    model.buttonHoverColorMobile = content.mobileCtaButtonHoverColor ? content.mobileCtaButtonHoverColor : null;
    model.buttonFontColorMobile = content.mobileCtaButtonFontColor ? content.mobileCtaButtonFontColor : null;
    model.buttonFontSizeDesktop = content.desktopCtaButtonFontSize ? content.desktopCtaButtonFontSize : null;
    model.buttonFontSizeMobile = content.mobileCtaButtonFontSize ? content.mobileCtaButtonFontSize : null;
    model.backGroundColor = content.backGroundColor ? content.backGroundColor : null;
    model.transparencyLevel = content.backGroundTransparency ? content.backGroundTransparency : null;
    model.alignmentDesktop = content.alignContent ? content.alignContent : null;
    model.alignmentMobile = content.alignContentMobile ? content.alignContentMobile : null;

    // instruct 24 hours relative pagecache
    var expires = new Date();
    expires.setDate(expires.getDate() + 1); // this handles overflow automatically
    response.setExpires(expires);

    return new Template("experience/components/wayfinder/wayfinderBlock2").render(model).text;
};
