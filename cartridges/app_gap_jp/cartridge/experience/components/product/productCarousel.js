"use strict";

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");
var PageRenderHelper = require("*/cartridge/experience/utilities/PageRenderHelper.js");
var ImageTransformation = require("*/cartridge/experience/utilities/ImageTransformation.js");

/**
 * Render logic for the product.productCarousel.
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commerce Cloud Platform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    var model = modelIn || new HashMap();
    var content = context.content;
    var component = context.component;

    // product tiles are manaully added to the productCarousel component which are then rendered on the storefront if they are in stock

    // automatically register configured regions
    model.imageDesktop = "";
    model.imageDesktop = "";
    model.alt = content.alt || null;
    model.regions = PageRenderHelper.getRegionModelRegistry(component);
    model.regions.productsCarousel.setClassName("glide-slides");
    model.regions.productsCarousel.setComponentClassName("glide-slide");
    model.carouselSizeMobile = content.get("carouselSizeMobile");
    model.carouselSizeDesktop =content.get("carouselSizeDesktop");

    if (content.imageMobile) {
        model.imageMobile = ImageTransformation.getScaledImage(content.imageMobile);
    }
    if (content.imageDesktop) {
        model.imageDesktop = ImageTransformation.getScaledImage(content.imageDesktop);
    }
    if (!model.imageMobile) {
        if (model.imageDesktop) {
            model.imageMobile = model.imageDesktop;
        }
    }

    model.title = content.get("title");
    model.ctaText = content.get("ctaText");
    model.ctaLink = content.get("ctaLink");
    model.ctaAppearance = content.get("ctaAppearance");
    model.id = "product-carousel-" + PageRenderHelper.safeCSSClass(context.component.getID());

    return new Template("experience/components/product/productCarousel").render(model).text;
};
