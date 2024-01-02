"use strict";
/* global response */

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");
var PageRenderHelper = require("*/cartridge/experience/utilities/PageRenderHelper.js");
var carouselBuilder = require("*/cartridge/scripts/experience/utilities/carouselBuilder.js");
var URLUtils = require("dw/web/URLUtils");
var Resource = require("dw/web/Resource");

var ImageTransformation = require("*/cartridge/experience/utilities/ImageTransformation.js");

/**
 * Render logic for the storefront.einsteinCarouselCategory.
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commerce Cloud Platform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    var model = modelIn || new HashMap();
    var content = context.content;

    model = carouselBuilder.init(model, context);
    model.textHeadline = content.textHeadline ? content.textHeadline : null;
    model.textFontSize = content.textFontSize ? content.textFontSize : null;
    model.textFontColor = content.textFontColor ? content.textFontColor : null;
    model.textFontWeight = content.textFontWeight ? content.textFontWeight : null;
    model.textAlign = content.textAlign ? content.textAlign : null;
    model.textBackGroundColor = content.textBackGroundColor ? content.textBackGroundColor : null;
    model.displayRatings = context.content.displayRatings;
    model.swatches = true;

    model.regions = PageRenderHelper.getRegionModelRegistry(context.component);

    var category = context.content.category;
    var backgroundColor = context.content.backgroundColor;
    var backgroundImage = context.content.backgroundImage;
    var backgroundImageMobile = context.content.backgroundImageMobile;
    var textBackgroundImage = context.content.textBackgroundImage;
    var textBackgroundImageMobile = context.content.textBackgroundImageMobile;

    if (category) {
        model.categoryId = category.ID;
    }

    model.bgColor = backgroundColor ? backgroundColor : null;
    model.bgImage = backgroundImage ? ImageTransformation.getScaledImage(backgroundImage) : null;
    model.bgImageMobile = backgroundImageMobile ? ImageTransformation.getScaledImage(backgroundImageMobile) : 
                        (backgroundImage ? ImageTransformation.getScaledImage(backgroundImage) : null);
    model.bgTextImage = textBackgroundImage ? ImageTransformation.getScaledImage(textBackgroundImage) : null;
    model.bgTextImageMobile = textBackgroundImageMobile ? ImageTransformation.getScaledImage(textBackgroundImageMobile) : 
                        (textBackgroundImage ? ImageTransformation.getScaledImage(textBackgroundImage) : null);

    var recommender = content.recommender;
    model.limit = parseInt(content.count, 10) || 1;

    if (recommender) {
        model.recommender = recommender.value;
    } else {
        throw new Error(Resource.msg("pd.no.prods.error", "error", null));
    }

    model.productLoadUrl = URLUtils.abs("EinsteinCarousel-Load");
    model.brand = require('*/cartridge/scripts/helpers/brand').getActiveBrandId() ;
    model.id = "carousel-" + PageRenderHelper.safeCSSClass(context.component.getID());

    // instruct 24 hours relative pagecache
    var expires = new Date();
    expires.setDate(expires.getDate() + 1); // this handles overflow automatically
    response.setExpires(expires);

    return new Template("experience/components/einstein/einsteinCarousel").render(model).text;
};
