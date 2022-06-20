"use strict";

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");
var carouselBuilder = require("*/cartridge/scripts/experience/utilities/carouselBuilder.js");
var breakpointUtil = require("*/cartridge/client/default/js/util/breakpoints");

/**
 * Render logic for storefront.carousel layout.
 * @param {dw.experience.ComponentScriptContext} context The component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commerce Cloud Platform.
 *
 * @returns {string} The markup to be displayed
 */

module.exports.render = function (context, modelIn) {
    var model = modelIn || new HashMap();
    model = carouselBuilder.init(model, context);
    model.isAutoplay = context.content.isAutoplay || null ;
    model.mdCarouselControls = context.content.mdCarouselControls || null ;

    model.carouselConfig = {
        infinite: true,
        mobileFirst: true,
        slidesToShow: context.content.xsCarouselSlidesToDisplay,
        dots: context.content.xsCarouselIndicators,
        arrows: context.content.xsCarouselControls,
        autoplaySpeed: 4000,
        autoplay: context.content.isAutoplay,
        responsive: [
            {
                breakpoint: breakpointUtil.breakpoints.md,
                settings: {
                    slidesToShow: context.content.smCarouselSlidesToDisplay,
                    dots: context.content.smCarouselIndicators,
                    arrows: context.content.smCarouselControls
                }
            },
            {
                breakpoint: breakpointUtil.breakpoints.lg,
                settings: {
                    slidesToShow: context.content.mdCarouselSlidesToDisplay,
                    dots: context.content.mdCarouselIndicators,
                    arrows: context.content.mdCarouselControls
                }
            }
        ]
    };

    return new Template("experience/components/commerce_layouts/heroBannerCarousel").render(model).text;
};
