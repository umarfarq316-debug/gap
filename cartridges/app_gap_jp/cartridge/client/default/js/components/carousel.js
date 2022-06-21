"use strict";

require("slick-carousel/slick/slick");
var breakpointUtil = require("../util/breakpoints");

module.exports = function () {
    $(".slick-carousel").each(function () {
        var config = $(this).data("slick");
        config.appendDots = $(this).find(".dot-controls");
        config.appendArrows = $(this).find(".arrow-controls");
        $(this).find(".carousel-inner").slick(config);
    });

    $(".glide__slides").each(function () {
        $(this).slick({
            infinite: false,
            mobileFirst: true,
            dots: false,
            arrows: true,
            slidesToShow: 2.75,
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

    $(".product-carousel [id^=cq_recomm_slot-]").each(function () {
        $(this).slick({
            infinite: false,
            mobileFirst: true,
            dots: false,
            arrows: true,
            slidesToShow: 2.75,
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
};
