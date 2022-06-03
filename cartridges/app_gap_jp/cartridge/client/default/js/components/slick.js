"use strict";

require("slick-carousel/slick/slick");

module.exports = function () {
    $(".slick-carousel").each(function () {
        var config = $(this).data("slick");
        config.appendDots = $(this).find(".dot-controls");
        config.appendArrows = $(this).find(".arrow-controls");
        $(this).find(".carousel-inner").slick(config);
    });
};
