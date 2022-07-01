"use strict";

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");

/**
 * Render logic for the Full width banner video component
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commerce Cloud Platform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context) {
    var model = new HashMap();
    var content = context.content;

    model.isLocalUpload = content.isLocalUpload || null;
    model.uploadedVideo = content.videoUpload || null;
    model.CTAText1 = content.CTAText1 || null;
    model.CTALink1 = content.CTALink1 || null;
    model.CTAText2 = content.CTAText2 || null;
    model.CTALink2 = content.CTALink2 || null;
    model.CTATextColor = content.CTATextColor || null;
    model.CTABackgroundColor = content.CTABackgroundColor || null;
    model.overlayText = content.overlayText || null;
    model.overlayAlignment = content.overlayAlignment || null;
    model.textDescriptionSize = content.textDescriptionSize || null;
    model.textAlignment = content.textAlignment || null;
    model.textColor = content.textColor || null;
    model.thirdPartySelector = content.thirdPartySelector || null;
    model.videoId = content.videoId || null;

    return new Template("experience/components/commerce_assets/bannerVideo").render(model).text;
};
