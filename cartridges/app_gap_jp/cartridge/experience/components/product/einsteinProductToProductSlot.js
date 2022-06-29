"use strict";

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");
var PageRenderHelper = require("*/cartridge/experience/utilities/PageRenderHelper.js");

/**
 * Render logic for the product.einsteinProductToProductSlot component.
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commerce Cloud Platform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    /* This is einstient product recommendation component where you have to choose the anchor object - product which is then used to get the product recommendation.
       We pass this product object to isml where we use this as context object for the einstient recommendation slot.
     */
    var model = modelIn || new HashMap();
    var content = context.content;
    var ProductMgr = require("dw/catalog/ProductMgr");
    model.carouselSizeMobile = content.get("carouselSizeMobile");
    model.carouselSizeDesktop =content.get("carouselSizeDesktop");
    model.title = content.get("title");
    model.ctaText = content.get("ctaText");
    model.ctaLink = content.get("ctaLink");
    model.ctaAppearance = content.get("ctaAppearance");
    model.id = "product-carousel-" + PageRenderHelper.safeCSSClass(context.component.getID());
    model.product = ProductMgr.getProduct(content.productID);

    return new Template("experience/components/product/einsteinProductToProduct").render(model).text;
};
