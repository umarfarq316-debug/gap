"use strict";

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");

/**
 * Render logic for the videoBlock component
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commerce Cloud Platform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context) {
    var model = new HashMap();
    var content = context.content;

    model.isLocalUpload = content.isLocalUpload;
    model.uploadedVideo = content.videoUpload;
    model.CTAText = content.CTAText;
    model.CTAUrl = content.CTAUrl;
    model.CTATextColor = content.CTATextColor;
    model.CTABackgroundColor = content.CTABackgroundColor;
    model.thirdPartySelector = content.thirdPartySelector;
    model.videoId = content.videoId;

    return new Template("experience/components/commerce_assets/videoBlock").render(model).text;
};
