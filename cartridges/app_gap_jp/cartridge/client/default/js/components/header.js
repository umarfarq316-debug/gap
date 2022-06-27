"use strict";
var breakpointUtil = require("../util/breakpoints");

function collapseSubcateg() {
    var breakpointSize  = breakpointUtil.breakpoints.lg;
    var windowWidth = $(window).width();

    if (windowWidth < breakpointSize) {
        $(".dropdown-collapse").on("click", function (e) {
            e.preventDefault();

            $(this).parent().toggleClass("collapsed");
        });
    }
}

var modal = require("./modal");

module.exports = function () {
    require("./promoCountDown").initialize();
  
    var lastScrollTop = 0;
    $(window).on("scroll", function () {
        var position = $(window).scrollTop();
        $("header").css("height", $("header").height());
        var stickyPosition = $("header").height() - $(".navbar-header").outerHeight();
        if ($("header.br").length) {
            stickyPosition = $("header").height();
        }
        if (position < lastScrollTop && position > stickyPosition && (!$(".main-menu").hasClass("in"))) {
            $("header").addClass("fixed");
        } else {
            $("header").removeClass("fixed");
            $("header").css("height", "auto");
        }
        lastScrollTop = position;
    });

    $(document).on("click", ".overlay-dialog-trigger", function (event) {
        event.preventDefault();
        if ($("body").find("#announcement-overlay").length !== 0) {
            $("#announcement-overlay").modal("show");
        } else {
            var contentUrl = $(this).closest(".global-overlay-content").data("url");
            if (typeof (contentUrl) != "undefined") {
                modal.open({
                    id: "announcement-overlay",
                    url: contentUrl
                });
            }
        }
    });

    $(document).on("click", ".js-mobile-menu-link", function () {
        if ($(document).find("header").hasClass("fixed")) {
            $("header").removeClass("fixed");
        }

        $(".promo-drawer-slot, .back-to-top").addClass("d-none");
        $("body").addClass("no-scroll");
    });

    $(document).on("click", ".close-button button", function () {
        $(".promo-drawer-slot, .back-to-top").removeClass("d-none");
        $("body").removeClass("no-scroll");
    });

    $(document).on("click", ".js-button-close", function () {
        $(".close-button button").trigger("click");
    });

    $(document).on("click", ".js-mobile-back-btn", function () {
        $(".back button").trigger("click");
    });

    $(document).on("click", ".homepage-br .svg-icon-search", function () {
        $(".modal-backdrop").addClass("search-area");
    });

    collapseSubcateg();
};
