"use strict";

module.exports = function () {
    $(window).on("scroll", function () {
        var position = $(window).scrollTop();
        $("header").css("height", $("header").height());
        if (position > $(".header-banner").height()) {
            $("header").addClass("fixed");
        } else {
            $("header").removeClass("fixed");
        }
    });
};
