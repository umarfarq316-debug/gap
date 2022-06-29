"use strict";

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");
var PageRenderHelper = require("*/cartridge/experience/utilities/PageRenderHelper.js");


/**
 * Render logic for the product.einsteinGlobalProductRecommendation.
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commerce Cloud Platform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    var model = modelIn || new HashMap();
    var content = context.content;
    model.carouselSizeMobile = content.get("carouselSizeMobile");
    model.carouselSizeDesktop =content.get("carouselSizeDesktop");
    model.title = content.get("title");
    model.ctaText = content.get("ctaText");
    model.ctaLink = content.get("ctaLink");
    model.ctaAppearance = content.get("ctaAppearance");
    model.id = "product-carousel-" + PageRenderHelper.safeCSSClass(context.component.getID());

    var template = "";
    /* This is global recommendation component. Where you don't have to choose the anchor object like product or category.
       In this component you either select Recently Viewed or Product In All Category in the component.
       Based on the selection we render the respective isml which inturn contains the respective content slot for einstient recommendation.
     */

    switch (content.get("recommendationType")) {
        case "Recently Viewed":
            template = "experience/components/product/einsteinRecentlyViewed";
            break;
        case "Product In All Category":
            template = "experience/components/product/einsteinProductInAllCategory";
            break;
        default:
            template = "experience/components/product/einsteinRecentlyViewed";
            break;
    }

    return new Template(template).render(model).text;
};
