"use strict";

var forms = require("./forms");
var scrollAnimate = require("base/components/scrollAnimate");

module.exports = function () {
    $(".back-to-top").click(function () {
        scrollAnimate();
    });

    $(window).on("scroll", function () {
        if ($(window).scrollTop() > 0) {
            $(".back-to-top").addClass("show");
            $(".back-to-top").removeClass("d-none");
        } else {
            $(".back-to-top").removeClass("show");
        }
    });

    $(window).on("load", function () {
        if ($(".helpButton").length > 0 && $(".helpButton").is(":visible")) {
            $(".back-to-top").addClass("show-top");
        }
    });

    $("form.newsletter-form").submit(function (e) {
        e.preventDefault();
        var form = $(this);
        var url =  form.attr("action");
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
