"use strict";

require("slick-carousel/slick/slick");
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
    var isCartPage = $(".cart-page").length > 0;
    $(".glide-slides").each(function () {
        var slideContainer = $(this).closest(".product-carousel");
        $(this).not(".slick-initialized").slick({
            infinite: false,
            mobileFirst: true,
            variableWidth: isCartPage,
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

// slick slider events for PDP images
function addPdpSliderEvents($slider) {
    var $progressBar = $(".progress");
    $slider.off("beforeChange").on("beforeChange", function (event, slick, currentSlide, nextSlide) {
        var calc = ((nextSlide + 1) / (slick.slideCount)) * 100;
        $progressBar.css("background-size", calc + "% 100%").attr("aria-valuenow", calc);
    });
    $slider.off("init").on("init", function (event, slick) {
        var calc = ((slick.currentSlide + 1) / (slick.slideCount)) * 100;
        $progressBar.css("background-size", calc + "% 100%").attr("aria-valuenow", calc);
    });

    //Thumbnails
    $(".pdp-carousels .carousel-indicators").on("init reInit", function () {
        $(this).find(".slick-slide:first-child").addClass("slick-highlight");
    });

    $("body").on("click", ".thumbnails .slick-slide", function () {
        $(".thumbnails .slick-slide").removeClass("slick-highlight");
        var index = $(this).data("slick-index");
        $(this).addClass("slick-highlight");
        $(".pdp-main-carousel").slick("slickGoTo", index);
    });

    $(".pdp-main-carousel").on("afterChange", function (event, slick, currentSlide) {
        $(".carousel-indicators .slick-slide[data-slick-index='" + currentSlide +"']").trigger("click");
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
        var mainCarouselSlideConfig = {
            infinite: false,
            slidesToShow: 1
        };

        var gallerySliderConfig = {
            infinite: false,
            slidesToShow: 5.65,
            dots: false,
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
        };

        var brImageGalleryConfig = {
            infinite: false,
            mobileFirst: true,
            slidesToShow: 1,
            responsive: [
                {
                    breakpoint: breakpointUtil.breakpoints.lg,
                    settings: "unslick"
                }
            ]
        };

        // Initializes the slider for PDP image modal
        $(".product-detail").on("slide:afterSliderModalOpen", function () {
            var $brslider = $("#pdp-carousel-modal .pdp-images");
            var $slider = $("#pdp-carousel-modal .carousel-indicators");
            var $mainSlider = $("#pdp-carousel-modal .pdp-main-carousel");

            // slider modal events
            addPdpSliderEvents($brslider);

            // Slider number position captions
            [$brslider, $slider].forEach(function ($el) {
                $el.on("afterChange init", function (event, slick, currentSlide) {
                    var $sliderCount = $("#pdp-carousel-modal .slider-count");
                    if (!$sliderCount.length) {
                        $sliderCount = "<span class=\"slider-count w-100\"></div>";
                        $("#pdp-carousel-modal .close").before($sliderCount);
                    }
                    $(".slider-count").text((currentSlide ? currentSlide + 1 : 1) +  " / " + slick.$slides.length);
                });
            });

            // initialize slick
            $mainSlider.slick(mainCarouselSlideConfig);
            $slider.slick(gallerySliderConfig);
            $brslider.slick(brImageGalleryConfig);
        })

            // Remove the slick slider before opens the modal slider content
            .on("slide:beforeSliderModalOpen", function () {
                var $slider = $(".pdp-carousels .carousel-indicators");
                var $mainSlider = $(".pdp-main-carousel");
                var $brslider = $(".pdp-images");

                if ($slider.hasClass("slick-initialized") || $brslider.hasClass("slick-initialized")) {
                    $mainSlider.slick("destroy");
                    $slider.slick("destroy");
                    $brslider.slick("destroy");
                }
            })

            // Initializes the slick for PDP image's on page load or Re-initializes the slider after mobile slider modal closes
            .on("slide:sliderModalClose", function () {
                var $slider = $("#pdp-carousel-modal .carousel-indicators");
                var $mainSlider = $("#pdp-carousel-modal .pdp-main-carousel");

                if ($slider.length && $slider.hasClass("slick-initialized")) {
                    $mainSlider.slick("destroy");
                    $slider.slick("destroy");
                }

                $(".pdp-main-carousel").slick(mainCarouselSlideConfig);
                $(".pdp-carousels .carousel-indicators").slick(gallerySliderConfig);

                var $brslider = $(".pdp-images");

                var $brSliderModal = $("#pdp-carousel-modal .pdp-images");

                if ($brSliderModal.length && $brSliderModal.hasClass("slick-initialized")) {
                    $brSliderModal.slick("destroy");
                }

                addPdpSliderEvents($brslider);
                $brslider.slick(brImageGalleryConfig);
            });

        $(".product-detail").trigger("slide:sliderModalClose");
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
