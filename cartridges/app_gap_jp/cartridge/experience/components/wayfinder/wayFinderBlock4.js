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
    model.firstTextContent = content.firstCtaContent;
    model.secondTextContent = content.secondCtaContent;
    model.thirdTextContent = content.thirdCtaContent;
    model.firstCtaFontColor = content.firstCtaFontColor;
    model.secondCtaFontColor = content.secondCtaFontColor;
    model.thirdCtaFontColor = content.thirdCtaFontColor;
    model.firstCtaBgColor = content.firstCtaBgColor;
    model.secondCtaBgColor = content.secondCtaBgColor;
    model.thirdCtaBgColor = content.thirdCtaBgColor;
    model.firstCtaFontColorOnHover = content.firstCtaFontColorOnHover;
    model.secondCtaFontColorOnHover = content.secondCtaFontColorOnHover;
    model.thirdCtaFontColorOnHover = content.thirdCtaFontColorOnHover;
    model.firstCtaBgColorOnHover = content.firstCtaBgColorOnHover;
    model.secondCtaBgColorOnHover = content.secondCtaBgColorOnHover;
    model.thirdCtaBgColorOnHover = content.thirdCtaBgColorOnHover;
    model.firstLinkUrls = Json.parse(content.firstCtaLinkUrls).links || [];
    model.secondLinkUrls = Json.parse(content.secondCtaLinkUrls).links || [];
    model.thirdLinkUrls = Json.parse(content.thirdCtaLinkUrls).links || [];

    // instruct 24 hours relative pagecache
    var expires = new Date();
    expires.setDate(expires.getDate() + 1); // this handles overflow automatically
    response.setExpires(expires);

    return new Template("experience/components/wayfinder/wayfinderBlock4").render(model).text;
};
