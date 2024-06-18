"use strict";

var forms = require("./forms");
var scrollAnimate = require("base/components/scrollAnimate");

module.exports = function () {
    $(".back-to-top").click(function () {
        scrollAnimate();
    });

    $(window).on("scroll", function () {
        function isMobileDevice() {
            return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        }

        if (isMobileDevice() && $('.page').data('action') === 'Search-Show') {
            var $productListSection = $('.product-list-section');
    
            // Function to check if the div is at the start or end of the viewport
            function checkScrollPosition() {
                var windowTop = $(window).scrollTop();
                var windowBottom = windowTop + $(window).height();
                var divTop = $productListSection.offset().top;
                var divBottom = divTop + $productListSection.outerHeight();
    
                // Show the button when scrolled outside the div
                if (windowBottom < divTop || windowTop > (divBottom - 90)) {
                    $('.back-to-top').show();
                } else {
                    // Hide the button when scrolled within the div
                    $('.back-to-top').hide();
                }
            }
    
            // Attach the scroll event to the window
            $(window).on('scroll', function() {
                checkScrollPosition();
            });
    
            // Initial check in case the div is in view on page load
            checkScrollPosition();
        }

        if ($(window).scrollTop() > 0) {
            $(".back-to-top").addClass("show");
            $(".helpButton").addClass("bottom-space");
            $(".back-to-top").removeClass("d-none");
        } else {
            $(".back-to-top").removeClass("show");
            $(".helpButton").removeClass("bottom-space");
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
};
