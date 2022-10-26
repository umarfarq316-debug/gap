"use strict";
/* global response */

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");
var ImageTransformation = require("*/cartridge/experience/utilities/ImageTransformation.js");
var Json = require("*/cartridge/scripts/helpers/json");


/**
 * Render logic for the storefront.wayFinderBlock4 component.
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commerce Cloud Platform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    var model = modelIn || new HashMap();
    var content = context.content;

    model.firstImage = ImageTransformation.getScaledImage(content.firstImage);
    model.secondImage = ImageTransformation.getScaledImage(content.secondImage);
    model.thirdImage = ImageTransformation.getScaledImage(content.thirdImage);
    model.firstTextContent = content.firstCtaContent ? content.firstCtaContent : null;
    model.secondTextContent = content.secondCtaContent ? content.secondCtaContent : null;
    model.thirdTextContent = content.thirdCtaContent ? content.thirdCtaContent : null;
    model.firstCtaFontColor = content.firstCtaFontColor ? content.firstCtaFontColor : null;
    model.secondCtaFontColor = content.secondCtaFontColor ? content.secondCtaFontColor : null;
    model.thirdCtaFontColor = content.thirdCtaFontColor ? content.thirdCtaFontColor : null;
    model.firstCtaBgColor = content.firstCtaBgColor ? content.firstCtaBgColor : null;
    model.secondCtaBgColor = content.secondCtaBgColor ? content.secondCtaBgColor : null;
    model.thirdCtaBgColor = content.thirdCtaBgColor ? content.thirdCtaBgColor : null;
    model.firstCtaFontColorOnHover = content.firstCtaFontColorOnHover ? content.firstCtaFontColorOnHover : null;
    model.secondCtaFontColorOnHover = content.secondCtaFontColorOnHover ? content.secondCtaFontColorOnHover : null;
    model.thirdCtaFontColorOnHover = content.thirdCtaFontColorOnHover ? content.thirdCtaFontColorOnHover : null;
    model.firstCtaBgColorOnHover = content.firstCtaBgColorOnHover ? content.firstCtaBgColorOnHover : null;
    model.secondCtaBgColorOnHover = content.secondCtaBgColorOnHover ? content.secondCtaBgColorOnHover : null;
    model.thirdCtaBgColorOnHover = content.thirdCtaBgColorOnHover ? content.thirdCtaBgColorOnHover : null;
    model.firstLinkUrls = Json.parse(content.firstCtaLinkUrls).links || [];
    model.secondLinkUrls = Json.parse(content.secondCtaLinkUrls).links || [];
    model.thirdLinkUrls = Json.parse(content.thirdCtaLinkUrls).links || [];

    // instruct 24 hours relative pagecache
    var expires = new Date();
    expires.setDate(expires.getDate() + 1); // this handles overflow automatically
    response.setExpires(expires);

    return new Template("experience/components/wayfinder/wayfinderBlock4").render(model).text;
};
