"use strict";

if (!window.jQuery || !window.$) {
    window.jQuery = window.$ = require("jquery");
}

require("base/components/spinner");

$(document).ready(function () {
    $("form.checkout-registration").on("submit", function (e) {
        var form = $(this);
        e.preventDefault();
        var url = form.attr("action");
        $.spinner().start();
        $.ajax({
            url: url,
            type: "post",
            dataType: "json",
            data: form.serialize(),
            success: function (data) {
                $.spinner().stop();
                location.href = data.redirectUrl;
            },
            error: function (err) {
                if (err.responseJSON.redirectUrl) {
                    window.location.href = err.responseJSON.redirectUrl;
                }
                $.spinner().stop();
            }
        });
        return false;
    });
});
