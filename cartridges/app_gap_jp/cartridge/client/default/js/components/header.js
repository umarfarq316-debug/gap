"use strict";

module.exports = function () {
    $(window).on("scroll", function () {
        var position = $(window).scrollTop();
        if (position > $(".header-banner").height()) {
            $("header").addClass("fixed");
        } else {
            $("header").removeClass("fixed");
        }
    });
};
