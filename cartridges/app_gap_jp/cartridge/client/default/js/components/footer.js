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

    var lastScrollTop = 0;

    $(window).on("scroll", function () {
        var currentScrollTop = $(this).scrollTop();
        var scrollPosition = $(window).scrollTop() + $(window).height();
        var documentHeight = $(document).height();
        var windowWidth = $(window).width();
        var isDesktop = windowWidth > 768; // Adjust this value based on your responsive design breakpoint

        if (currentScrollTop > 300) {
            if ((isDesktop && documentHeight - scrollPosition <= 684) || (!isDesktop && documentHeight - scrollPosition <= 1186)) {
                // Within 684px of the bottom on desktop or within 1186px of the bottom on mobile
                $(".back-to-top").addClass("show");
                $(".helpButton").addClass("bottom-space");
                $(".back-to-top").removeClass("d-none");
            } else if (currentScrollTop > lastScrollTop) {
                // Scrolling down
                $(".back-to-top").removeClass("show");
                $(".helpButton").removeClass("bottom-space");
            } else {
                // Scrolling up
                $(".back-to-top").addClass("show");
                $(".helpButton").addClass("bottom-space");
                $(".back-to-top").removeClass("d-none");
            }
        } else {
            $(".back-to-top").removeClass("show");
            $(".helpButton").removeClass("bottom-space");
        }

        lastScrollTop = currentScrollTop;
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
        $('.search-mobile .header-search-input').focus();
    });

    $(".plp-sticky-search .site-search, .search-result-section .site-search ").on("click", function () { 
        $('.search-mobile .header-search-input').focus();
        $('.search-mobile .header-search-input').select();
    });
};