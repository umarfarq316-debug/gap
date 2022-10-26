"use strict";
/* global response */

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");
var ImageTransformation = require("*/cartridge/experience/utilities/ImageTransformation.js");
var Json = require("*/cartridge/scripts/helpers/json");

/**
 * Render logic for the storefront.wayFinderBlock3 component.
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commerce Cloud Platform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    var model = modelIn || new HashMap();
    var content = context.content;

    model.primaryImage = ImageTransformation.getScaledImage(content.primaryImage);
    model.secondaryImage = ImageTransformation.getScaledImage(content.secondaryImage);
    model.primaryText = content.primaryCtaText ? content.primaryCtaText : null;
    model.primaryTextColor = content.primaryCtaFontColor ? content.primaryCtaFontColor : null;
    model.primaryTextHoverColor = content.primaryCtaFontColorOnHover ? content.primaryCtaFontColorOnHover : null;
    model.primaryBgColor = content.primaryCtaBgColor ? content.primaryCtaBgColor : null;
    model.primaryBgHoverColor = content.primaryCtaBgColorOnHover ? content.primaryCtaBgColorOnHover : null;
    model.primaryLinkUrl = content.primaryCtaLinkUrl ? content.primaryCtaLinkUrl : null;
    model.secondaryText = content.secondaryCtaText ? content.secondaryCtaText : null;
    model.secondaryTextColor = content.secondaryCtaFontColor ? content.secondaryCtaFontColor : null;
    model.secondaryTextHoverColor = content.secondaryCtaFontColorOnHover ? content.secondaryCtaFontColorOnHover : null;
    model.secondaryBgColor = content.secondaryCtaBgColor ? content.secondaryCtaBgColor : null;
    model.secondaryBgHoverColor = content.secondaryCtaBgColorOnHover ? content.secondaryCtaBgColorOnHover : null;
    model.secondaryLinkUrls = Json.parse(content.secondaryCtaLinkUrls).links || [];
    model.backGroundColor = content.backGroundColor ? content.backGroundColor : null;

    // instruct 24 hours relative pagecache
    var expires = new Date();
    expires.setDate(expires.getDate() + 1); // this handles overflow automatically
    response.setExpires(expires);

    return new Template("experience/components/wayfinder/wayfinderBlock3").render(model).text;
};
