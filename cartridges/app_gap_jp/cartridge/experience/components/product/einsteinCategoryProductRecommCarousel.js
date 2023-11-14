"use strict";

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");
var PageRenderHelper = require("*/cartridge/experience/utilities/PageRenderHelper.js");

var ImageTransformation = require("*/cartridge/experience/utilities/ImageTransformation.js");


/**
 * Render logic for the product.productCarouselByCategory.
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commerce Cloud Platform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    /* This is einstient product recommendation by category where you have to choose the anchor object - category which is then used to get the product recommendation.
       We pass this category object to isml where we use this as a context object for the einstient recommendation slot.
     */
    var model = modelIn || new HashMap();
    var content = context.content;
    model.carouselSizeMobile = content.get("carouselSizeMobile");
    model.carouselSizeDesktop =content.get("carouselSizeDesktop");
    model.title = content.get("title");
    model.ctaText = content.get("ctaText");
    model.ctaLink = content.get("ctaLink");
    model.ctaAppearance = content.get("ctaAppearance");
    model.id = "product-carousel-" + PageRenderHelper.safeCSSClass(context.component.getID());
    model.category = context.content.category;
    var backgroundColor = content.get("backgroundColor");
    var backgroundImage = content.get("backgroundImage");
    var backgroundImageMobile = content.get("backgroundImageMobile");

    model.bgColor = backgroundColor ? backgroundColor : null;
    model.bgImage = backgroundImage ? ImageTransformation.getScaledImage(backgroundImage) : null;
    model.bgImageMobile = backgroundImageMobile ? ImageTransformation.getScaledImage(backgroundImageMobile) : 
                        (backgroundImage ? ImageTransformation.getScaledImage(backgroundImage) : null);

    model.brand = require('*/cartridge/scripts/helpers/brand').getActiveBrandId();

    return new Template("experience/components/product/einsteinProductsInCategory").render(model).text;
};
