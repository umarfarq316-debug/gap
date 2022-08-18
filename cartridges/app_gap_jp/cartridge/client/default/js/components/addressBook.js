"use strict";

var url;

module.exports = {
    getDefaultAddress: function () {
        $(".btn-get-default-address").on("click", function () {
            url = $(".btn-get-default-address").data("action");

            $.ajax({
                url: url,
                type: "get",
                success: function (data) {
                    $(".default-address").html(data);
                }
            });
            return false;
        });
    },

    setDefaultAddress: function () {
        $(".btn-set-default-address").on("click", function () {
            url = $(this).data("action");
            var $errorEl = $(this).siblings(".set-default-error");

            $.ajax({
                url: url,
                type: "post",
                success: function (data) {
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
