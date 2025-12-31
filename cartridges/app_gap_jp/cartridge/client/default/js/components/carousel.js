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
function watchEinsteinRecommendations($slides) {
    $slides.each(function () {
        if ($(this).data("observed")) {
            return;
        }

        var $item = $(this).find(".glide-slides");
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
    $(".glide-slides, .recommendation-grid").each(function () {
        $(this).find("script").remove();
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

// Returns slick slider config for PDP thumbnails
function getThumbnailSliderConfig() {
    var isLargeDevice = $(window).width() > breakpointUtil.breakpoints.lg;

    return {
        infinite: false,
        slidesToShow: 5.65,
        dots: false,
        vertical: isLargeDevice,
        focusOnSelect: true,
        responsive: [
            {
                breakpoint: 1024,
                settings: {
                    slidesToShow: 8
                }
            }
        ]
    };
}

// Returns Slider config for BR PDP page
function getBrSliderConfig(isModal) {
    return {
        arrows: true,
        infinite: false,
        mobileFirst: isModal || false,
        slidesToShow: 1,
        responsive : [
            {
                breakpoint: 1024,
                settings: {
                    dots: true
                }
            }
        ]
    };
}

// Returns main PDP image slider config
function getMainSliderConfig() {
    return {
        infinite: false,
        slidesToShow: 1
    };
}

// slick slider events for PDP images
function addImageSliderEvents($slider) {

    if ($slider.length) {
        var $progressBar = $(".progress");

        $slider.off("beforeChange").on("beforeChange", function (event, slick, currentSlide, nextSlide) {
            var calc = ((nextSlide + 1) / (slick.slideCount)) * 100;
            $progressBar.css("background-size", calc + "% 100%").attr("aria-valuenow", calc);
        });

        $slider.off("init").on("init", function (event, slick) {
            var calc = ((slick.currentSlide + 1) / (slick.slideCount)) * 100;
            $progressBar.css("background-size", calc + "% 100%").attr("aria-valuenow", calc);
        });
    }

    // Thumbnails
    $(".pdp-carousels .carousel-indicators").on("init reInit", function () {
        $(this).find(".slick-slide:first-child").addClass("slick-highlight");
    });

    $("body").on("click", ".thumbnails .slick-slide", function () {
        $(".thumbnails .slick-slide").removeClass("slick-highlight");
        var index = $(this).data("slick-index");
        $(this).addClass("slick-highlight");
        $(".product-wrapper .pdp-main-carousel").slick("slickGoTo", index);
    });

    $(".product-wrapper .pdp-main-carousel").on("afterChange", function (event, slick, currentSlide) {
        $(".product-wrapper  .carousel-indicators .slick-slide[data-slick-index='" + currentSlide +"']").trigger("click");
    });
}

// Unslick the initialized PDP image slick sliders
function destroySliders() {
    var $slider = $(".product-wrapper .product-details-section .pdp-carousels .carousel-indicators");
    var $sliderModal = $("#pdp-carousel-modal .carousel-indicators");
    var $mainSlider = $(".product-wrapper .product-details-section .pdp-main-carousel");
    var $mainSliderModal = $("#pdp-carousel-modal .pdp-main-carousel");
    var $brSlider = $(".product-details-section .pdp-images");
    var $brSliderModal = $("#pdp-carousel-modal .pdp-images");
    var $brCarousels = $(".br-carousel");

    if ($slider.hasClass("slick-initialized")) {
        $slider.off("init reInit");
        $slider.slick("unslick");
    }

    if ($sliderModal.hasClass("slick-initialized")) {
        $sliderModal.off("afterChange init");
        $sliderModal.slick("unslick");
    }

    if ($mainSlider.hasClass("slick-initialized")) {
        $mainSlider.off("afterChange");
        $mainSlider.slick("unslick");
    }

    if ($mainSliderModal.hasClass("slick-initialized")) {
        $mainSliderModal.off("afterChange");
        $mainSliderModal.slick("unslick");
    }

    if ($brSlider.hasClass("slick-initialized")) {
        $brSlider.slick("unslick");
    }

    if ($brSliderModal.hasClass("slick-initialized")) {
        $brSliderModal.off("afterChange init");
        $brSliderModal.slick("unslick");
    }

    if ($brCarousels.hasClass("slick-initialized")) {
        $brCarousels.slick("unslick");
    }

    if ($brCarousels.prev('.product-image-tile') && $brCarousels.prev('.product-image-tile').hasClass("slick-initialized")) {
        $brCarousels.prev('.product-image-tile').slick("unslick");
    }
}

// Initializes the PDP image slick slider
function initBRProductImageSliders(isModal) {

    var $main = $('.slick-slider-main');
    var $thumbs = $('.slick-slider-thumbnails');
    var isDesktop = $(window).width() >= 991;

    if (!$main.length || !$thumbs.length || isDesktop) {
        return;
    }

    if (!$main.children().length || !$thumbs.children().length) {
        return;
    }

    if(isModal){
        $main = $('.pdp-carousel-modal .product-image-tile');
    }

    if (!$main.hasClass('slick-initialized')) {
        $main.slick({
            slidesToShow: 1,
            slidesToScroll: 1,
            arrows: false,
            dots: false,
            asNavFor: isModal ? '' : '.slick-slider-thumbnails',
            adaptiveHeight: true,
            infinite: false
        });
    }

    if (!$thumbs.hasClass('slick-initialized')) {
        $thumbs.slick({
            slidesToShow: 7,
            slidesToScroll: 1,
            arrows: true,
            infinite: false,
            dots: false,
            asNavFor: '.slick-slider-main',
            focusOnSelect: true,
        });
    }

    // var filtered = false;

    // $('.js-filter')
    //     .off('click.slickFilter')
    //     .on('click.slickFilter', function () {
    //         var $both = $main.add($thumbs);

    //         if (!filtered) {
    //             $both.slick('slickFilter', '.filter');
    //             filtered = true;
    //         } else {
    //             $both.slick('slickUnfilter');
    //             filtered = false;
    //         }
    //     });
}

function initProductImageSliders(isModal) {
    var isMobileDevice = $(window).width() < breakpointUtil.breakpoints.lg;

    var $brSlider, $slider, $mainSlider;

    if (isModal) {
        $brSlider = $("#pdp-carousel-modal .pdp-images");
        $slider = $("#pdp-carousel-modal .carousel-indicators");
        $mainSlider = $("#pdp-carousel-modal .pdp-main-carousel");

        // Slider number position captions
        [$brSlider, $mainSlider].forEach(function ($el) {
            $el.on("afterChange init", function (event, slick, currentSlide) {
                var $sliderCount = $("#pdp-carousel-modal .slider-count");
                if (!$sliderCount.length) {
                    $sliderCount = "<span class=\"slider-count w-100\"></div>";
                    $("#pdp-carousel-modal .close").before($sliderCount);
                }
                $(".slider-count").text((currentSlide ? currentSlide + 1 : 1) +  " / " + slick.$slides.length);
            });
        });
    } else {
        $brSlider = $(".product-details-section .pdp-images");
        $slider = $(".product-details-section .pdp-carousels .carousel-indicators");
        $mainSlider = $(".product-wrapper .product-details-section .pdp-main-carousel");
    }

    // slider events
    addImageSliderEvents($brSlider);

    // initialize slick
    if ($mainSlider.children().length > 1) {
        $mainSlider.slick(getMainSliderConfig());
    }

    if ($slider.children().length > 1) {
        $slider.slick(getThumbnailSliderConfig());
    }

    if (isMobileDevice && $brSlider.length && $brSlider.find(".product-image").length > 1) {
        $brSlider.slick(getBrSliderConfig(isModal));
    }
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

        // Attach unslick event on initialized sliders
        $(".product-detail").on("slick:ClearPDPImageSlides", function () {
            destroySliders();
        });

        // Initializes the slider for PDP image modal
        $(".product-detail").on("slick:InitPDPImageSlides", function (e, data) {
            if ($('.product-detail').find('.br-carousel').length > 0) {
                initBRProductImageSliders(data.isModal);
            } else {
                initProductImageSliders(data.isModal);
            }
        });

        $(".product-detail").trigger("slick:ClearPDPImageSlides");
        $(".product-detail").trigger("slick:InitPDPImageSlides", {isModal: false});
    }

    $("[id^=cq_recomm_slot-]").each(function () {
        watchEinsteinRecommendations($(this));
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

    glideSlider();
    $(window).on('load', function() {
        $('body').on('carousel:setup', function () {
            var $carouselInner = $(".experience-einstein-carousel .carousel-inner");
            $carouselInner.find("script").remove();

            var slideContainer = $carouselInner.closest(".einstein-carousel");
            $carouselInner.not(".slick-initialized").slick({
                infinite: false,
                mobileFirst: true,
                dots: slideContainer.data("dots") != undefined,
                arrows: true,
                slidesToShow: slideContainer.data("xs") ? slideContainer.data("xs") : 2.5,
                responsive: [
                    {
                        breakpoint: breakpointUtil.breakpoints.lg,
                        settings: {
                            slidesToShow: slideContainer.data("md") ? slideContainer.data("md") : 5.1,
                        }
                    },
                    {
                        breakpoint: breakpointUtil.breakpoints.sm,
                        settings: {
                            slidesToShow: slideContainer.data("sm") ? slideContainer.data("sm") : 3.1,
                        }
                    }
                ]
            });

            slideContainer.removeClass("d-none");
            $("[class^=carousel-control-]").remove();
        });
    });
};
