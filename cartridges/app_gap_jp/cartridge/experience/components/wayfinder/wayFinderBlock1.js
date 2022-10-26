"use strict";
/* global response */

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");
var ImageTransformation = require("*/cartridge/experience/utilities/ImageTransformation.js");

/**
 * Render logic for the storefront.wayFinderBlock1 component.
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commerce Cloud Platform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    var model = modelIn || new HashMap();
    var content = context.content;

    model.image = ImageTransformation.getScaledImage(content.image);
    model.text = content.text ? content.text : null;
    model.fontColor = content.fontColor ? content.fontColor : null;
    model.hoverFontColor = content.fontColorOnHover ? content.fontColorOnHover : null;
    model.backGroundColor = content.backGroundColor ? content.backGroundColor : null;
    model.hoverBackGroundColor = content.backGroundColorOnHover ? content.backGroundColorOnHover : null;
    model.linkUrl = content.link ? content.link : null;

    // instruct 24 hours relative pagecache
    var expires = new Date();
    expires.setDate(expires.getDate() + 1); // this handles overflow automatically
    response.setExpires(expires);

    return new Template("experience/components/wayfinder/wayfinderBlock1").render(model).text;
};
