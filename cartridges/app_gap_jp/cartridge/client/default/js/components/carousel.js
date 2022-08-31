"use strict";

require("slick-carousel/slick/slick");
require("../thirdParty/moo-zoom");
var breakpointUtil = require("../util/breakpoints");

const observerConfig = {
    attributes: false,
    childList: true,
    subtree: true
};

/**
 * Setup Mutation Observers for Recommendations Slots
 * When recommendations markup is loaded, fire off Mutation Observer callback
 * - Init glideSlider on Recommendation Product Tiles
 */
function watchEinsteinRecommendations() {
    $(".glide-slides").each(function () {
        if ($(this).data("observed")) {
            return;
        }

        var $item = $(this);
        // Create an observer instance
        var observer = new MutationObserver(function () {
            if ($item.hasClass(".slick-initialized")) {
                return;
            }
            glideSlider();
            observer.disconnect();
        });

        $(this).data("observed", true);
        observer.observe(this, observerConfig);
    });
}

function glideSlider() {
    $(".glide-slides").each(function () {
        var slideContainer = $(this).closest(".product-carousel");
        $(this).not(".slick-initialized").slick({
            infinite: false,
            mobileFirst: true,
            dots: slideContainer.data("dots") != undefined,
            arrows: true,
            slidesToShow: slideContainer.data("sm-slides") ? slideContainer.data("sm-slides") : 2.5,
            responsive: [
                {
                    breakpoint: breakpointUtil.breakpoints.lg,
                    settings: {
                        slidesToShow: slideContainer.data("lg-slides") ? slideContainer.data("lg-slides") : 5.1,
                    }
                }
            ]
        });
        slideContainer.removeClass("d-none");
    });
}

module.exports = function () {
    $(".slick-carousel").each(function () {
        var config = $(this).data("slick");
        config.appendDots = $(this).find(".dot-controls");
        config.appendArrows = $(this).find(".arrow-controls");
        config.autoplaySpeed = 4000;
        config.pauseOnFocus = false;
        config.pauseOnHover = false;
        $(this).find(".carousel-inner").slick(config);

        $(this).on("beforeChange", function (event, slick, currentSlide) {
            var slide = $(slick.$slides.get(currentSlide));
            if (slide && slide.find(".video-tile").length) {
                slide.find(".video-tile").find(".pause-video").triggerHandler("click");
            }
        });

        $(this).on("afterChange", function (event, slick, currentSlide) {
            var slide = $(slick.$slides.get(currentSlide));
            if (slide && slide.find(".video-tile").length) {
                slide.find(".video-tile").find(".play-video").triggerHandler("click");
            }
        });
    });

    if ($(".pdp-carousels").length) {
        $(".pdp-main-carousel").on("init", function () {
            var options = {
                zoom: {
                    width: 235,
                    height: 340,
                    zIndex: 0
                },
                overlay: {
                    opacity: 0.65,
                    zIndex: 0,
                    backgroundColor: "transparent",
                    fade: true
                },
                detail: {
                    zIndex: 600,
                    margin: {
                        top: 0,
                        left: 10
                    },
                    fade: true
                }
            };
            $(".pdp-main-carousel .carousel-item img").mooZoom(options);
        });

        $(".pdp-main-carousel").slick({
            infinite: false,
            asNavFor: ".carousel-indicators"
        });

        $(".pdp-carousels .carousel-indicators").slick({
            infinite: false,
            slidesToShow: 5.2,
            dots: false,
            asNavFor: ".pdp-main-carousel",
            vertical: true,
            focusOnSelect: true,
            responsive: [
                {
                    breakpoint: 1024,
                    settings: {
                        slidesToShow: 6.5,
                        vertical: false
                    }
                }
            ]
        });

        var $slider = $(".pdp-images");
        var $progressBar = $(".progress");
        $slider.on("beforeChange", function (event, slick, currentSlide, nextSlide) {
            var calc = ((nextSlide + 1) / (slick.slideCount)) * 100;
            $progressBar.css("background-size", calc + "% 100%").attr("aria-valuenow", calc);
        });
        $slider.on("init", function (event, slick) {
            var calc = ((slick.currentSlide + 1) / (slick.slideCount)) * 100;
            $progressBar.css("background-size", calc + "% 100%").attr("aria-valuenow", calc);
        });
        $slider.slick({
            infinite: false,
            mobileFirst: true,
            slidesToShow: 1,
            responsive: [
                {
                    breakpoint: breakpointUtil.breakpoints.lg,
                    settings: "unslick"
                }
            ]
        });
    }

    $(".product-carousel [id^=cq_recomm_slot-]").each(function () {
        $(this).slick({
            infinite: false,
            mobileFirst: true,
            dots: false,
            arrows: true,
            slidesToShow: 2.5,
            responsive: [
                {
                    breakpoint: breakpointUtil.breakpoints.lg,
                    settings: {
                        slidesToShow: 5.1
                    }
                }
            ]
        });
    });

    if ($(".wayfinder-carousel").length) {
        $(".wayfinder-carousel").slick({
            arrows: false,
            autoplay: true,
            fade: true,
            cssEase: "linear",
            autoplaySpeed: 2000
        });

        $(".wayfinder-carousel").closest(".wayfinder-slide").find(".svg-icon-play").hide();

        $(".slick-play-control").on("click", function () {
            var paused = $(this).attr("data-mode") == "pause";
            var action = paused ? "slickPlay" : "slickPause";
            var icon = paused ? "pause" : "play";
            $(this).attr("data-mode", paused ? "play" : "pause");
            $(this).closest(".wayfinder-slide").find(".wayfinder-carousel").slick(action);
            $(this).find(".svg-icon").hide();
            $(this).find(".svg-icon-"+icon).show();
        });
    }

    watchEinsteinRecommendations();
};
