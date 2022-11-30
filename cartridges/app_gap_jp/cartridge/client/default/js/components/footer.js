"use strict";

var forms = require("./forms");
var scrollAnimate = require("base/components/scrollAnimate");

// Initializes observer for Chat conatainer and sets the back to top button position
// when the chat container is visible
function setBackToTopPosition() {
    var dom_observer = new MutationObserver(function (mutations) {
        for (var i = 0; i < mutations.length; i++) {
            if ($(".helpButton").length && $(".helpButton").is(":visible")) {
                $(".back-to-top").addClass("show-top");

                dom_observer.disconnect();
            }
        }
    });

    var container = document.documentElement || document.body;
    dom_observer.observe(container, {
        attributes: true,
        childList: true,
        characterData: true
    });
}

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
        // checks if chat conatiner available on page load, then initializes the back to top position
        // otherwise triggers the mutation observer to set the postion when the conatiner injected into DOM
        if ($(".helpButton").length > 0 && $(".helpButton").is(":visible")) {
            $(".back-to-top").addClass("show-top");
        } else {
            setBackToTopPosition();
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
