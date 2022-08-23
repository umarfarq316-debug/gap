"use strict";

require("base/components/spinner");

var url;

module.exports = {
    getDefaultAddress: function () {
        $(".btn-get-default-address").one("click", function () {
            url = $(".btn-get-default-address").data("action");

            $.spinner().start();
            $.ajax({
                url: url,
                type: "get",
                success: function (data) {
                    $.spinner().stop();
                    $(".default-address").html(data).removeClass("collapse");
                }
            });
            return false;
        });
    },

    setDefaultAddress: function () {
        $(".btn-set-default-address").on("click", function () {
            url = $(this).data("action");
            var $errorEl = $(this).siblings(".set-default-error");

            $.spinner().start();
            $.ajax({
                url: url,
                type: "post",
                success: function (data) {
                    $.spinner().stop();
                    if (data.redirectUrl) {
                        window.location.href = data.redirectUrl;
                    } else if (data.error) {
                        $errorEl.html(data.serviceErrorMessage);
                    }
                }
            });
            return false;
        });
    }
};
