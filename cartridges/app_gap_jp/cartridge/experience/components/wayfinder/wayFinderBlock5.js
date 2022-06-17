"use strict";
/* global response */

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");
var ImageTransformation = require("*/cartridge/experience/utilities/ImageTransformation.js");
var Json = require("*/cartridge/scripts/helpers/json");

/**
 * Render logic for the storefront.wayFinderBlock5 component.
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commerce Cloud Platform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    var model = modelIn || new HashMap();
    var content = context.content;

    model.primaryImage = ImageTransformation.getScaledImage(content.primaryImage);
    model.sliderImage1 = ImageTransformation.getScaledImage(content.sliderImage1);
    model.sliderImage2 = ImageTransformation.getScaledImage(content.sliderImage2);
    model.sliderImage3 = ImageTransformation.getScaledImage(content.sliderImage3);
    model.primaryImageTitle = content.primaryCtaTitle;
    model.primaryCtaTitleColor = content.primaryCtaTitleColor;
    model.primaryCtaContentColor = content.primaryCtaContentColor;
    model.primaryContentHoverColor = content.primaryContentColorOnHover;
    model.primaryCtaBgColor = content.primaryCtaBgColor;
    model.primaryCtaHoverBgColor = content.primaryCtaBgColorOnHover;
    model.sliderImageTitle = content.sliderCtaTitle;
    model.sliderCtaTitleColor = content.sliderCtaTitleColor;
    model.sliderCtaContentColor = content.sliderCtaContentColor;
    model.sliderContentHoverColor = content.sliderContentColorOnHover;
    model.sliderCtaBgColor = content.sliderCtaBgColor;
    model.sliderCtaHoverBgColor = content.sliderCtaBgColorOnHover;
    model.primaryCalloutText = content.primaryCtaContent;
    model.sliderCalloutText = content.sliderCtaContent;
    model.primaryLinkUrl = content.primaryCtaLinkUrl;
    model.sliderLinkUrls = Json.parse(content.sliderCtaLinkUrls).links || [];

    // instruct 24 hours relative pagecache
    var expires = new Date();
    expires.setDate(expires.getDate() + 1); // this handles overflow automatically
    response.setExpires(expires);

    return new Template("experience/components/wayfinder/wayfinderBlock5").render(model).text;
};
