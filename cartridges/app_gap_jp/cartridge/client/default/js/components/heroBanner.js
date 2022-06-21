"use strict";

require("slick-carousel/slick/slick");

module.exports = function () {
    $(".autoplay-play").click(function () {
        $(".carousel-inner").not(".slick-initialized").slick();
        $(".carousel-inner").slick("slickPlay");
        $(".autoplay-play").addClass("d-none");
        $(".autoplay-pause").removeClass("d-none");
    });

    $(".autoplay-pause").click(function () {
        $(".carousel-inner").not(".slick-initialized").slick();
        $(".carousel-inner").slick("slickPause");
        $(".autoplay-pause").addClass("d-none");
        $(".autoplay-play").removeClass("d-none");
    });
};
