"use strict";

var scrollAnimate = require("base/components/scrollAnimate");

/**
 * appends params to a url
 * @param {string} data - data returned from the server's ajax call
 * @param {Object} button - button that was clicked for email sign-up
 */
function displayMessage(data, button) {
    $.spinner().stop();

    var $newsletterForm = $(".newsletter-form");
    var $feedbackDiv = $newsletterForm.find("div.signup-feedback");

    $feedbackDiv.append(data.msg);
    $newsletterForm.addClass("error-state");

    if (data.success) {
        $newsletterForm.addClass("success-state");
        $newsletterForm.removeClass("error-state");
        button.removeAttr("disabled");
    } else {
        $newsletterForm.removeClass("success-state");
        $newsletterForm.addClass("error-state");
    }

    setTimeout(function () {
        $feedbackDiv.html("");
        if ($newsletterForm.hasClass("success-state")) {
            $newsletterForm.removeClass("success-state");
        } else if ($newsletterForm.hasClass("error-state")) {
            $newsletterForm.removeClass("error-state");
        }
        button.removeAttr("disabled");
    }, 2000);
}

module.exports = function () {
    $(".back-to-top").click(function () {
        scrollAnimate();
    });

    $(window).on("scroll", function () {
        if ($(window).scrollTop() > 0) {
            $(".back-to-top").addClass("show");
        } else {
            $(".back-to-top").removeClass("show");
        }
    });

    $(".subscribe-email-button").on("click", function (e) {
        e.preventDefault();
        var url = $(this).data("href");
        var button = $(this);
        var emailId = $("input[name=hpEmailSignUp]").val();
        $.spinner().start();
        $(this).attr("disabled", true);
        $.ajax({
            url: url,
            type: "post",
            dataType: "json",
            data: {
                csrf_token: $("input[name=csrf_token]").val(),
                emailId: emailId
            },
            success: function (data) {
                displayMessage(data, button);
            },
            error: function (err) {
                displayMessage(err, button);
            }
        });
    });

    $(".svg-icon-toggle").on("click", function () {
        $(this).closest("li").toggleClass("show");
    });

    $(".customer-service-links").on("click", "li, a", function (e) {
        e.preventDefault();
        e.stopPropagation();
        var $href = $(this).attr("href");
        var $link = $href ? $href : $(this).data("href");
        if ($link) {
            window.location.href = $link;
        }
    });
};
