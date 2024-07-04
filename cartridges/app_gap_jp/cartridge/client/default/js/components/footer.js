"use strict";

var forms = require("./forms");
var scrollAnimate = require("base/components/scrollAnimate");
var breakpointUtil = require("../util/breakpoints");
var breakpointSize = breakpointUtil.breakpoints.lg;
var windowWidth = $(window).width();


module.exports = function () {
    $(".back-to-top").click(function () {
        scrollAnimate();
    });

    $(window).on("scroll", function () {
        
        var scrollPosition = $(window).scrollTop();
        var windowHeight = $(window).height();
        var documentHeight = $(document).height();
        var triggerPosition = $("#footercontent").offset().top - 50;
        var  IsMobile = windowWidth < breakpointSize;
        if (IsMobile) {
            if (scrollPosition + windowHeight >= triggerPosition ) {
                $(".back-to-top").addClass("show");
                $(".helpButton").addClass("bottom-space");
                $(".back-to-top").removeClass("d-none");
            } else {
                $(".back-to-top").removeClass("show");
                $(".helpButton").removeClass("bottom-space");
            }
        } else {
            if ($(window).scrollTop() > 0) {
                $(".back-to-top").addClass("show");
                $(".helpButton").addClass("bottom-space");
                $(".back-to-top").removeClass("d-none");
            } else {
                $(".back-to-top").removeClass("show");
                $(".helpButton").removeClass("bottom-space");
            }
        }
    });

    $("form.newsletter-form").submit(function (e) {
        e.preventDefault();
        var form = $(this);
        var url = form.attr("action");
        var button = $(".subscribe-email-button");
        var emailId = $("#newsletter-signup-email").val();
        $.spinner().start();
        button.attr("disabled", true);
        $.ajax({
            url: url,
            type: "post",
            dataType: "json",
            data: {
                csrf_token: $("input[name=csrf_token]").val(),
                emailId: emailId
            },
            success: function (data) {
                forms.displayMessage(form, true, data.msg, button);
            },
            error: function (err) {
                forms.displayMessage(form, false, err.msg, button);
            }
        });
    });

    $(".svg-icon-toggle").on("click", function () {
        $(this).closest("li").toggleClass("show");
    });

    $(".plp-sticky-search").on("click", function () {
        if ((windowWidth < breakpointSize) && $('.page').data('action') === 'Search-Show') {
            $('.modal-backdrop.show').hide();
        }
    });

    $(".site-search").on("click", function () {
        $('.header-search-input').focus();
        $('.header-search-input').select();
    });
};
