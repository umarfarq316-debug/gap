"use strict";

var utils = require("../utils");

/**
 * Display the returned message.
 * @param {string} data - data returned from the server's ajax call
 * @param {Object} button - button that was clicked for contact us sign-up
 */
function displayMessage(data, button) {

    $.spinner().stop();
    var status = data.success ? "alert-success" : "alert-danger";

    if ($(".contact-us-signup-message").length === 0) {
        $("body").append(
            "<div class='contact-us-signup-message'></div>"
        );
    }

    if (data && data.msg) {
        $(".contact-us-signup-message")
            .append("<div class='contact-us-signup-alert text-center " + status + "' role='alert'>" + data.msg + "</div>");
    }

    setTimeout(function () {
        $(".contact-us-signup-message").remove();
        button.removeAttr("disabled");
    }, 3000);
}

function checkJapaneseCharacters(event) {
    var value = String.fromCharCode(event.which);
    var pattern = "/[\u3000-\u303F]|[\u3040-\u309F]|[\u30A0-\u30FF]|[\uFF00-\uFFEF]|[\u4E00-\u9FAF]|[\u2605-\u2606]|[\u2190-\u2195]|\u203B/";
    var regex = new RegExp(pattern);

    return regex.test(value);
}

module.exports = {

    /**
     * Submit Contact Us form.
     */
    subscribeContact: function () {
        $("form.contact-us").submit(function (e) {
            e.preventDefault();

            var form = $(this);
            var button = $(".subscribe-contact-us");
            var url = form.attr("action");

            $.spinner().start();
            $.ajax({
                url: url,
                type: "post",
                dataType: "json",
                data: form.serialize(),
                success: function (data) {
                    displayMessage(data, button);

                    if (data.success) {
                        $(".contact-us").trigger("reset");
                        url = utils.appendParamsToUrl(window.location.href, {
                            submitted: "success"
                        });
                        window.location.href = url;
                    }
                },
                error: function (err) {
                    displayMessage(err, button);
                }
            });
        });
    },

    enableSubmitButton:function () {
        $("#contact-comment").on("click", function () {
            var button = $(".subscribe-contact-us");

            if ($("input[name='brand-radio']:checked").val()) {
                button.attr("disabled", false);
            } else {
                button.attr("disabled", true);
            }
        });
    },

    checkJapaneseCharacters:function () {
        $("#contact-first-name-kana").bind("keypress", checkJapaneseCharacters);
    },

    enableTopicDropdown:function () {
        $("input[name=brand-radio]").change(function () {
            if ($("input[name='brand-radio']:checked").val()) {
                var button = $("#contact-topic");
                button.attr("disabled", false);
            }
        });
    },
};
